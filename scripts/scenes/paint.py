"""Paints the continuous scenes for the site on the GPU.

usage: python paint.py <art folder> [scene id ...]      (art folder holds <place-id>.jpg, 4:5, and may
hold <place-id>-close-<k>.jpg, 6:5, one per sound layer; without it the close-up is cropped from the main picture)
Writes assets/scenes/<id>-<k>.webp, <id>-<k>-m.webp, art-<place>.webp, torn-*.webp and src/data/scenes.mjs.
Units: desktop scenes are 1440 units wide, phone scenes 720. Heights are the same in both.
"""
import json, pathlib, re, sys
import numpy as np, torch, torch.nn.functional as F
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT, MANIFEST = ROOT / "assets/scenes", ROOT / "src/data/scenes.mjs"
D, Q, SLICE = "cuda" if torch.cuda.is_available() else "cpu", 2, 1160
INK = (torch.tensor([5, 12, 12], device=D) / 255) ** 2.2      # --color-night, in the 2.2 gamma that save() undoes
LUM = torch.tensor([.2126, .7152, .0722], device=D)
smooth = lambda x: (lambda t: t * t * (3 - 2 * t))(x.clamp(0, 1))
px = lambda units: int(round(units * Q))


def noise(h, w, gen, scales=(400, 190, 80, 34, 14)):
    """fractal noise, unit variance. This is what tears the edges"""
    out, amp = torch.zeros(h, w, device=D), 1
    for s in scales:
        g = torch.randn(1, 1, h // px(s) + 4, w // px(s) + 4, generator=gen, device=D)
        z = F.interpolate(g, size=(h, w), mode="bicubic", align_corners=True)[0, 0]
        out += amp * z / z.std()
        amp *= .52
    return out / out.std()


class Painter:
    def __init__(self, art, height, phone):
        self.art, self.phone, self.width = art, phone, 720 if phone else 1440
        self.gen = torch.Generator(D).manual_seed(7)
        self.H, self.W = px(height), px(self.width)
        self.a = INK.expand(self.H, self.W, 3).clone()
        self.n = noise(self.H, self.W, self.gen)

    def crop(self, name, x0, y0, w, h, fx=.5, flip=False):
        """part of a picture (fractions x0, y0, width) filling 1440 x h units; phones keep the half around fx"""
        im = Image.open(self.art / f"{name}.jpg").convert("RGB")
        if flip: im = im.transpose(Image.FLIP_LEFT_RIGHT)
        iw, ih = im.size
        ch = w * iw * h / 1440
        assert y0 * ih + ch <= ih + 2, (name, (y0 * ih + ch) / ih)
        if self.phone: x0, w = x0 + w * min(max(fx - .25, 0), .5), w / 2
        box = (x0 * iw, y0 * ih, (x0 + w) * iw, min(ih, y0 * ih + ch))
        im = im.resize((self.W, px(h)), Image.LANCZOS, box=box)
        return (torch.from_numpy(np.asarray(im).copy()).to(D).float() / 255) ** 2.2

    def grade(self, a, exposure=1, sat=1, tint=(1, 1, 1), contrast=1):
        grey = (a @ LUM)[..., None]
        a = (grey + (a - grey) * sat) * torch.tensor(tint, device=D).float() * exposure
        return (.18 * (a.clamp(min=1e-5) / .18) ** contrast).clamp(0, 1.2)

    def put(self, im, y, top, bottom, rough=70):
        """lay a picture down with torn, soft edges. The bottom tears opposite to the top, so neighbours interlock"""
        y = px(y); im = im[: self.H - y]; h = len(im)
        r, n = torch.arange(h, device=D)[:, None].float(), self.n[y:y + h] * px(rough)
        m = torch.ones(h, self.W, device=D)
        # noise fades out inside each edge so a layer is fully opaque before its declared edge; stops under-layers bleeding through
        if top:
            fade = (1 - r / px(top)).clamp(min=0).square()
            m *= smooth((r + (n - px(rough) * .6) * fade) / px(top)) * smooth(r / (px(top) * .3))
        if bottom:
            fade = (1 - (h - r) / px(bottom)).clamp(min=0).square()
            m *= smooth((h - r + (n - px(rough) * .6) * fade) / px(bottom)) * smooth((h - r) / (px(bottom) * .3))
        self.a[y:y + h].lerp_(im, m[..., None])

    def pool(self, cx, cy, rx, ry, depth):
        """quiet dark area where words sit"""
        y = (torch.arange(self.H, device=D)[:, None] - px(cy)) / px(ry)
        x = (torch.arange(self.W, device=D)[None] - px(cx)) / px(rx)
        self.a *= (1 - depth * torch.exp(-(x ** 2 + y ** 2) * 1.6))[..., None]

    def end(self, y, length):
        m = smooth((torch.arange(self.H, device=D) - px(y)) / px(length))[:, None, None]
        self.a.lerp_(INK.expand_as(self.a), m)

    def save(self, name, vignette=.35):
        x = torch.linspace(-1, 1, self.W, device=D).abs() ** 3
        for k, y in enumerate(range(0, self.H, px(SLICE))):
            s = self.a[y:y + px(SLICE)] * (1 - (0 if self.phone else vignette) * x)[None, :, None]
            s = s.clamp(0, 1) ** (1 / 2.2) + torch.randn(len(s), self.W, 1, generator=self.gen, device=D) * .0035
            im = Image.fromarray((s.clamp(0, 1) * 255).round().byte().cpu().numpy())
            im.save(OUT / f"{name}-{k}{'-m' if self.phone else ''}.webp", quality=74, method=5)


# ---- places: hero, then one close-up per sound layer, in catalogue order: (x0, y0, width, exposure, phone focus)
STEP, HERO = 880, 1060
PLACES = {
    "corner-table-rain-outside": ("l", (.05, 1.15, .36), [(.36, .40, .50, 1.35, .45), (.02, .07, .52, 1.25, .5), (.52, .20, .48, 1.0, .5)]),
    "storm-on-the-roof": ("r", (.08, 1.3, .5), [(.20, .04, .60, 1.2, .5), (.36, .33, .50, 1.25, .5), (0, .49, .75, 1.35, .45)]),
    "apartment-after-midnight": ("l", (.14, 1.7, .72), [(.42, .14, .56, 2.0, .5), (0, .42, .60, 1.9, .3)]),
    "room-above-a-wet-street": ("r", (.22, 1.3, .5), [(.44, .20, .50, 1.35, .55), (0, .38, .55, 1.4, .4)]),
    "top-floor-in-the-rain": ("l", (.12, 1.3, .45), [(.14, .02, .52, 1.15, .5), (0, .42, .60, 1.6, .35)]),
    "fireside-rain-on-the-glass": ("r", (.26, 1.15, .3), [(.50, .10, .50, 1.3, .5), (0, .34, .46, 1.05, .35)]),
    "empty-office-rain-outside": ("l", (.20, 1.05, .5), [(0, .42, .60, 1.25, .5), (.28, .28, .50, 1.1, .5)]),
    "below-the-falls": ("l", (.18, .8, .55), [(.30, .20, .60, .7, .45), (.05, .53, .70, .95, .5)]),
    "streamside-fire-at-dusk": ("l", (.41, 1.1, .6), [(0, .46, .55, 1.15, .55), (.42, .58, .50, 1.05, .45), (0, .12, .80, .70, .35)]),
    "the-waters-edge": ("r", (.40, .78, .45), [(.25, .59, .60, .68, .5), (.28, .32, .70, .6, .5)]),
    "dunes-after-dark": ("l", (.14, 1.25, .56), [(.34, .36, .60, 1.4, .45), (0, .56, .65, 1.5, .5)]),
    "under-the-surface": ("l", (0, .60, .55), [(0, .49, .75, .85, .5)]),
}


def place(p, name):
    side, (y0, exp, fx), layers = PLACES[name]
    x = lambda s: (300 if p.phone else 330) if s == "l" else (420 if p.phone else 1110)
    p.put(p.grade(p.crop(name, 0, y0, 1, HERO, fx), exp), 0, 0, 160)
    for k, (x0, y, w, e, f) in enumerate(layers):
        close = f"{name}-close-{k}"
        box = (close, 0, 0, 1) if (p.art / f"{close}.jpg").exists() else (name, x0, y, w)
        p.put(p.grade(p.crop(*box, 1200, f), e), STEP * (k + 1) - 140, 260, 160 if k < len(layers) - 1 else 0)
    p.pool(x(side) if not p.phone else 300, 560 if p.phone else 690, 520, 260, .68)
    p.pool(p.width / 2, 40, p.width * .8, 80, .5)
    for k in range(len(layers)):
        s = side if k % 2 == 0 else ("r" if side == "l" else "l")
        p.pool(x(s) if not p.phone else 300, STEP * (k + 1) + 670, 500, 190, .58)
    p.end(STEP * len(layers) + 730, 320)


def home(p):
    c, g = p.crop, p.grade
    sky = g(c("the-waters-edge", .045, 0, .909, 1130, .5, True), .30, .25, (.62, .92, 1.18), 1.35)
    p.put(sky * torch.linspace(.42, .75, len(sky), device=D)[:, None, None], 0, 0, 420)
    for name, y0, h, y, top, bottom, look, fx in [
        ("storm-on-the-roof", 150, 1540, 760, 330, 160, (1.25, .9), .5),
        ("room-above-a-wet-street", 60, 1500, 2010, 330, 160, (1.2,), .5),
        ("corner-table-rain-outside", 0, 1640, 3330, 330, 160, (1.2,), .5),
        ("below-the-falls", 60, 1640, 4540, 330, 160, (.62, .8, (.85, 1, 1.08), 1.15), .5),
        ("streamside-fire-at-dusk", 40, 1660, 5760, 360, 160, (.95,), .55),
        ("the-waters-edge", 760, 880, 7060, 330, 60, (.42, .8, (.95, .9, 1.05), 1.2), .4),
    ]:
        p.put(g(c(name, 0, y0 / 1800, 1, h, fx), *look), y, top, bottom)
    p.put(g(c("under-the-surface", 0, 30 / 1800, 1, 1260), .55, .85, (.75, 1, 1.05), 1.1), 7640, 26, 700, 16)
    for q in ([(300, 420, 420, 260, .3), (300, 1960, 420, 210, .6), (300, 3190, 420, 190, .6), (300, 3760, 420, 150, .5), (300, 4190, 400, 130, .4), (300, 4480, 420, 200, .55), (300, 5160, 400, 200, .5), (300, 6290, 400, 190, .5), (300, 7440, 400, 150, .4), (300, 8010, 400, 180, .35)] if p.phone else
              [(1010, 1960, 520, 210, .62), (1010, 3190, 560, 190, .6), (330, 4470, 520, 230, .55), (340, 3760, 420, 130, .5), (250, 5140, 430, 260, .5), (1090, 6290, 430, 220, .45), (980, 7440, 430, 150, .4), (300, 8010, 430, 210, .35), (1325, 3500, 170, 130, .97)]):
        p.pool(*q)
    p.end(8050, 800)


def grain(p, height):
    """colour noise drawn as what it is: fine and pale to coarse and brown, left to right (white, pink, soft brown, deep brown)"""
    h = px(height); x = torch.linspace(0, 1, p.W, device=D)[None]
    raw = torch.randn(1, 1, h, p.W, generator=p.gen, device=D)
    im = torch.zeros(h, p.W, 3, device=D)
    for i, (size, col) in enumerate(zip((2, 3, 6, 13), [(.62, .66, .66), (.62, .42, .40), (.42, .24, .13), (.20, .105, .05)])):
        b = F.interpolate(raw[..., : h // size + 2, : p.W // size + 2], size=(h, p.W), mode="bicubic")[0, 0]
        im += (1 - (x * 3 - i).abs()).clamp(0, 1)[..., None] * torch.tensor(col, device=D) * (.16 + .05 * b / b.std()).clamp(min=0)[..., None]
    return im


def noise_lab(p):
    p.put(grain(p, 1300), 0, 0, 0)
    p.pool(p.width / 2, 20, p.width * .9, 150, .6); p.pool(p.width / 2, 760, p.width * .8, 330, .5)
    p.end(900, 380)


def sounds(p):
    c, g = p.crop, p.grade
    for name, box, look, y, top, bottom in [
        ("storm-on-the-roof", (.20, .11, .62, 1000, .5), (.95, .7, (.9, 1, 1.1)), 0, 0, 160),
        ("dunes-after-dark", (0, .07, 1, 1200, .25), (1.05,), 770, 300, 160),
        ("fireside-rain-on-the-glass", (0, .30, .55, 920, .32), (1.0,), 1640, 300, 160),
        ("empty-office-rain-outside", (0, .24, 1, 980, .4), (.95,), 2290, 260, 160),
        ("room-above-a-wet-street", (0, .30, 1, 940, .55), (1.25,), 2960, 260, 160),
        ("the-waters-edge", (0, .50, 1, 820, .3), (.42, .8, (.95, .9, 1.05), 1.2), 3630, 300, 60),
    ]:
        p.put(g(c(name, *box[:4], box[4]), *look), y, top, bottom)
    p.put(g(c("under-the-surface", 0, .02, 1, 1100), .5, .85, (.75, 1, 1.05), 1.1), 4270, 26, 420, 16)
    p.put(grain(p, 900), 4830, 340, 360)
    for q in ([(300, y, 400, r, d) for y, r, d in [(420, 330, .55), (1300, 220, .5), (2080, 150, .5), (2720, 220, .55), (3380, 210, .6), (3990, 230, .5), (4640, 110, .2), (5170, 200, .5)]] if p.phone else
              [(420, 480, 760, 300, .55), (1040, 1290, 560, 220, .5), (1100, 2080, 420, 150, .5), (430, 2700, 640, 220, .55), (1040, 3360, 560, 220, .62), (430, 3930, 620, 210, .5), (720, 5130, 760, 180, .5)]):
        p.pool(*q)
    p.end(5330, 300)


SCENES = {"home": (9280, home), "sounds": (5700, sounds), "noise": (1300, noise_lab)}
SCENES |= {name: (HERO + STEP * len(v[2]) + 120, lambda p, name=name: place(p, name)) for name, v in PLACES.items()}


def art_files(art):
    for name in PLACES:
        im = Image.open(art / f"{name}.jpg").convert("RGB")
        for w, tag, q in ((1600, "", 76), (800, "-sm", 72)):
            im.resize((w, w * 5 // 4), Image.LANCZOS).save(OUT / f"art-{name}{tag}.webp", quality=q, method=5)
    gen = torch.Generator(D).manual_seed(3)
    n = noise(500, 1000, gen, (60, 28, 12))
    ramp = lambda size: (lambda t: torch.minimum(t, 1 - t))(torch.linspace(0, 1, size, device=D))
    for tag, edge in (("x", ramp(1000)[None]), ("y", ramp(500)[:, None])):
        alpha = smooth((edge + n * .018 - .012) / .22) * smooth(edge / .03)
        a = (alpha.expand(500, 1000) * 255).byte().cpu().numpy()
        Image.merge("RGBA", [Image.new("L", (1000, 500))] * 3 + [Image.fromarray(a)]).save(OUT / f"torn-{tag}.webp", quality=80)


if __name__ == "__main__":
    folder, wanted = pathlib.Path(sys.argv[1]), sys.argv[2:]
    if not wanted or "art" in wanted: art_files(folder)
    for sid, (height, paint) in SCENES.items():
        if wanted and sid not in wanted: continue
        for phone in (False, True):
            p = Painter(folder, height, phone); paint(p); p.save(sid); del p; torch.cuda.empty_cache()
        print(sid, height, flush=True)
    rows = ",\n".join(f'  {json.dumps(s)}: {{ h: {h}, slice: {SLICE}, n: {-(-h // SLICE)} }}' for s, (h, _) in SCENES.items())
    text = MANIFEST.read_text(encoding="utf-8")
    MANIFEST.write_text(re.sub(r"export const SCENES = \{.*?\n\};", f"export const SCENES = {{\n{rows}\n}};", text, flags=re.S), encoding="utf-8", newline="\n")

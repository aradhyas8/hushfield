/* Follow the rain: the drop, rain, arrivals and depth.
   One shared scheduler; tasks run only while they have work. Scroll is never touched.
   Reduced motion or no JavaScript: the drop rests still at the start of its path, no trail. */
(() => {
  const doc = document;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const EYE = 0.56; // the drop hangs here on the screen
  const SLICE = 1160; // scene units per picture slice (src/data/scenes.mjs)
  const reduceMQ = matchMedia("(prefers-reduced-motion: reduce)");
  const phoneMQ = matchMedia("(max-width: 700px)");
  const dpr = () => Math.min(window.devicePixelRatio || 1, 2);

  // ---- one scheduler ----
  const tasks = new Set();
  let raf = 0;
  const flush = (t) => {
    raf = 0;
    for (const task of [...tasks]) {
      let more = false;
      try { more = task(t); } catch { more = false; }
      if (!more) tasks.delete(task);
    }
    if (tasks.size && !doc.hidden) raf = requestAnimationFrame(flush);
  };
  const schedule = (task) => {
    tasks.add(task);
    if (!raf && !doc.hidden) raf = requestAnimationFrame(flush);
  };
  doc.addEventListener("visibilitychange", () => {
    if (doc.hidden) {
      cancelAnimationFrame(raf);
      raf = 0;
    } else if (tasks.size && !raf) raf = requestAnimationFrame(flush);
  });

  // ---- Rain: three depths, time-based, capped DPR, only while on screen ----
  const RAIN = [
    { z: 0.38, n: 120, w: 0.8, speed: 560, len: 18, a: 0.24 },
    { z: 0.66, n: 95, w: 1.05, speed: 880, len: 30, a: 0.36 },
    { z: 1, n: 60, w: 1.4, speed: 1240, len: 44, a: 0.5 }
  ];
  function initRain(canvas) {
    const ctx = canvas.getContext("2d");
    let seed = 11;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const layers = RAIN.map((d) => ({ ...d, drops: Array.from({ length: d.n }, () => ({ x: rnd(), y: rnd() })) }));
    let w = 0, h = 0, visible = false;
    const fit = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      if (!w || !h) return false;
      const r = dpr();
      canvas.width = Math.round(w * r);
      canvas.height = Math.round(h * r);
      ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
      return true;
    };
    const frame = (t) => {
      if (!visible) return false;
      if (!w && !fit()) return false;
      ctx.clearRect(0, 0, w, h);
      const unit = h / 620; // the rain grows with the sky band
      for (const d of layers) {
        const len = d.len * unit * (0.55 + 0.45 * d.z);
        const slant = len * 0.075;
        ctx.lineWidth = d.w * (0.6 + 0.4 * d.z);
        ctx.lineCap = "round";
        const buckets = new Map();
        for (const p of d.drops) {
          const y = (p.y * h + t * 0.001 * d.speed * unit * d.z) % h;
          const f = y / h;
          const a = Math.round(d.a * Math.min(1, f / 0.16) * (1 - Math.max(0, (f - 0.72) / 0.28)) * 10) / 10;
          if (a < 0.06) continue;
          let path = buckets.get(a);
          if (!path) buckets.set(a, (path = new Path2D()));
          const x = p.x * (w + 40) - 20;
          path.moveTo(x + slant, y);
          path.lineTo(x, y + len);
        }
        for (const [a, path] of buckets) {
          ctx.strokeStyle = `rgba(226,238,242,${a})`;
          ctx.stroke(path);
        }
      }
      return visible;
    };
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) {
        if (!w) fit();
        schedule(frame);
      }
    }, { rootMargin: "30px 0px" }).observe(canvas);
    addEventListener("resize", () => { w = 0; }, { passive: true });
  }

  // ---- Arrival: blocks below the first view surface once, in reading order ----
  // Descend through plain wrappers only; leaves like links, labels and buttons stay whole.
  const LEAF = /^(A|BUTTON|LABEL|INPUT|SPAN|P|H1|H2|H3|UL|OL|IMG|SVG)$/;
  function blocksOf(spot) {
    const out = [];
    const walk = (el) => {
      const kids = [...el.children];
      const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (kids.length === 1 && !own && !LEAF.test(kids[0].tagName)) walk(kids[0]);
      else out.push(...kids);
    };
    walk(spot);
    return out;
  }
  function initArrival() {
    const vh = innerHeight;
    const done = new WeakSet();
    const finish = (el) => {
      el.removeAttribute("data-arrive");
      el.classList.remove("is-armed", "is-in");
      el.style.removeProperty("--i");
    };
    const arrive = (el) => {
      if (done.has(el)) return;
      done.add(el);
      el.classList.add("is-in");
      el.addEventListener("transitionend", (e) => {
        if (e.target === el && e.propertyName === "opacity") finish(el);
      });
    };
    const io = "IntersectionObserver" in window
      ? new IntersectionObserver((entries) => {
          for (const e of entries) if (e.isIntersecting) { arrive(e.target); io.unobserve(e.target); }
        }, { rootMargin: "0px 0px -16% 0px" })
      : null;
    for (const spot of doc.querySelectorAll(".scene .spot")) {
      blocksOf(spot).forEach((b, i) => {
        const r = b.getBoundingClientRect();
        if (r.bottom < 0 || r.top < vh * 0.84) return; // first view, or already passed
        b.dataset.arrive = "";
        b.style.setProperty("--i", Math.min(i, 5));
        io?.observe(b);
      });
      spot.addEventListener("focusin", () => {
        spot.querySelectorAll("[data-arrive]:not(.is-in)").forEach(arrive);
      });
    }
    // Arm transitions only after the hidden state has painted once.
    requestAnimationFrame(() => {
      for (const b of doc.querySelectorAll(".spot [data-arrive]")) b.classList.add("is-armed");
    });
  }

  // ---- Depth: words move a few units faster than the picture ----
  const depth = [];
  function measureDepth() {
    depth.length = 0;
    for (const scene of doc.querySelectorAll(".scene")) {
      const items = [...scene.querySelectorAll(".spot")].map((sp) => ({ sp, top: sp.offsetTop, h: sp.offsetHeight, y: 0 }));
      if (items.length) depth.push({ scene, items, top: 0, bottom: 0, on: false });
    }
  }
  function depthFrame() {
    const vh = innerHeight, eye = vh * EYE, span = vh * 0.5, amp = vh * 0.018;
    for (const g of depth) {
      const r = g.scene.getBoundingClientRect();
      const on = r.bottom > 0 && r.top < vh;
      for (const it of g.items) {
        const y = on ? clamp((r.top + it.top + it.h / 2 - eye) / span, -1, 1) * amp : 0;
        if (Math.abs(y - it.y) > 0.06 || (y === 0 && it.y !== 0)) {
          it.y = Math.abs(y) < 0.06 ? 0 : y;
          it.sp.style.transform = it.y ? `translate3d(0,${it.y.toFixed(2)}px,0)` : "";
        }
      }
      g.on = on;
    }
  }

  // ---- The drop: clear glass teardrop, wet trail of light, pool of light ----
  const CW = 340, CH = 530, OX = 170, OY = 350; // canvas design box; drop origin
  const R = 14; // bulb radius, design units (= scene units)
  const drops = [];

  function initDrop(scene) {
    const svgs = { d: scene.querySelector(".scene__line--d"), m: scene.querySelector(".scene__line--m") };
    if (!svgs.d?.querySelector(".scene__line-path")) return null;
    const H = parseFloat(scene.style.getPropertyValue("--h")) || 0;
    const canvas = doc.createElement("canvas");
    canvas.className = "scene__motion";
    canvas.setAttribute("aria-hidden", "true");
    canvas.hidden = true;
    scene.append(canvas);
    const ctx = canvas.getContext("2d");
    const pool = doc.createElement("canvas");
    const pctx = pool.getContext("2d");
    const slices = [...scene.querySelectorAll(".scene__slice img")];
    const lumCv = doc.createElement("canvas");
    const lctx = lumCv.getContext("2d", { willReadFrequently: true });
    const rows = Math.max(8, Math.round(H / 48));
    lumCv.width = 24;
    lumCv.height = rows;
    const ready = [];
    const drawBand = (k) => {
      const img = slices[k];
      if (!img || !img.complete || !img.naturalWidth || !H) return;
      const y0 = Math.round(((k * SLICE) / H) * rows);
      const y1 = Math.round((Math.min(H, (k + 1) * SLICE) / H) * rows);
      if (y1 <= y0) return;
      lctx.clearRect(0, y0, 24, y1 - y0);
      lctx.drawImage(img, 0, 0, img.naturalWidth, img.naturalHeight, 0, y0, 24, y1 - y0);
      ready[k] = true;
    };
    slices.forEach((img, k) => {
      drawBand(k);
      img.addEventListener("load", () => drawBand(k));
    });

    const s = {
      live: false, visible: false, landed: false, atEnd: false,
      svg: null, path: null, vbW: 1440, u: 1, k: 0, r: 0, sc: 0, ox: 0,
      xs: null, ys: null, ls: null, N: 0, len: 1, startY: 0, endY: 0,
      cur: 0, target: 0, prev: 0, vel: 0, last: 0,
      stretch: 0, trail: 210, fade: 1, px: 0, py: 0, lum: 0.5, tr: 224, tg: 236, tb: 246, fresh: true,
      drawnL: -1, drawnK: -1, drawnOnce: false
    };

    const build = () => {
      s.svg = phoneMQ.matches && svgs.m ? svgs.m : svgs.d;
      s.path = s.svg.querySelector(".scene__line-path");
      s.vbW = s.svg.viewBox.baseVal.width;
      let total = 0;
      try { total = s.path.getTotalLength(); } catch { total = 0; }
      if (!(total > 0)) return false;
      const N = (s.N = Math.min(640, Math.max(96, Math.round(total / 4))));
      s.xs = new Float32Array(N + 1);
      s.ys = new Float32Array(N + 1);
      s.ls = new Float32Array(N + 1);
      for (let i = 0; i <= N; i++) {
        const l = (total * i) / N;
        const q = s.path.getPointAtLength(l);
        s.xs[i] = q.x; s.ys[i] = q.y; s.ls[i] = l;
      }
      s.len = total;
      s.startY = s.ys[0];
      s.endY = s.ys[N];
      s.cur = s.target = s.prev = s.vel = 0;
      s.stretch = 0; s.trail = 210; s.fade = 1; s.last = 0;
      s.landed = false; s.atEnd = false; s.drawnL = -1; s.fresh = true;
      svgs.d?.classList.remove("is-landed");
      svgs.m?.classList.remove("is-landed");
      return true;
    };
    const lenAtY = (y) => {
      const { ys, ls, N } = s;
      if (y <= ys[0]) return 0;
      if (y >= ys[N]) return ls[N];
      let lo = 0, hi = N;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (ys[mid] <= y) lo = mid; else hi = mid;
      }
      return ls[lo] + ((ls[hi] - ls[lo]) * (y - ys[lo])) / (ys[hi] - ys[lo] || 1);
    };
    const pointAt = (l) => {
      const { ls, xs, ys, N } = s;
      if (l <= 0) return [xs[0], ys[0]];
      if (l >= ls[N]) return [xs[N], ys[N]];
      let lo = 0, hi = N;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (ls[mid] <= l) lo = mid; else hi = mid;
      }
      const f = (l - ls[lo]) / (ls[hi] - ls[lo] || 1);
      return [xs[lo] + (xs[hi] - xs[lo]) * f, ys[lo] + (ys[hi] - ys[lo]) * f];
    };
    const fitCanvas = () => {
      const r = dpr();
      const k = s.u * (phoneMQ.matches ? 1.06 : 1);
      if (s.k !== k || s.r !== r) {
        s.k = k;
        s.r = r;
        canvas.style.width = `${(CW * k).toFixed(1)}px`;
        canvas.style.height = `${(CH * k).toFixed(1)}px`;
        const pw = Math.max(2, Math.round(CW * k * r));
        const ph = Math.max(2, Math.round(CH * k * r));
        if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
        const ts = Math.max(2, Math.round(300 * k * r));
        if (pool.width !== ts) { pool.width = ts; pool.height = ts; }
      }
      s.sc = k * r;
      ctx.setTransform(s.sc, 0, 0, s.sc, s.sc * OX, s.sc * OY);
    };

    const measure = () => {
      const sr = scene.getBoundingClientRect();
      const vh = innerHeight;
      s.visible = sr.bottom > -90 && sr.top < vh + 90;
      if (!s.live || !s.svg) return;
      const lr = s.svg.getBoundingClientRect();
      s.ox = lr.left - sr.left;
      const u = (s.u = lr.width / s.vbW);
      if (!u) return;
      fitCanvas();
      if (s.landed) return;
      const eye = vh * EYE;
      let raw = (eye - sr.top) / u;
      // let go from the first point, then take the eye line
      const a = -sr.top / u;
      const gap = eye / u - s.startY;
      if (gap > 0 && a < gap) raw = s.startY + 2 * Math.max(0, a);
      raw = clamp(raw, s.startY, s.endY);
      s.target = lenAtY(raw);
      s.atEnd = raw >= s.endY - 0.01;
      // First sight (page opened or reloaded mid-way): rest where the drop belongs, do not fly there.
      if (s.fresh && s.visible) {
        s.fresh = false;
        s.cur = s.prev = s.target;
        s.vel = 0; s.stretch = 0; s.trail = 210;
      }
      if (s.visible && (Math.abs(s.target - s.cur) > 0.02 || Math.abs(s.vel) > 0.5 || !s.drawnOnce || s.drawnL !== s.cur || s.drawnK !== s.k)) schedule(tick);
    };
    const snap = () => {
      s.cur = s.target; s.prev = s.cur; s.vel = 0; s.stretch = 0; s.trail = 210; s.last = 0;
    };

    const sample = (px, py) => {
      const k = clamp(Math.floor(py / SLICE), 0, slices.length - 1);
      if (!ready[k]) return null;
      const col = clamp(Math.round((px / s.vbW) * 23), 0, 23);
      const row = clamp(Math.floor((py / H) * rows), 0, rows - 1);
      const d = lctx.getImageData(col, row, 1, 1).data;
      if (d[3] < 200) return null;
      const l = (0.2126 * d[0] + 0.7152 * d[1] + 0.0722 * d[2]) / 255;
      const m = Math.max(d[0], d[1], d[2], 1);
      const conf = Math.min(1, m / 90);
      const base = [224, 236, 246];
      return {
        l,
        tint: base.map((b, i) => b + (255 * (0.5 + 0.5 * d[i] / m) - b) * conf)
      };
    };
    const sliceInfo = (py) => {
      const k = clamp(Math.floor(py / SLICE), 0, slices.length - 1);
      const img = slices[k];
      if (!img || !img.complete || !img.naturalWidth) return null;
      const top = k * SLICE;
      const sh = Math.min(SLICE, H - top);
      return { img, top, sh, iu: img.naturalWidth / s.vbW, iv: img.naturalHeight / sh };
    };

    function draw(alpha) {
      const { px, py, stretch, trail } = s;
      const tint = `rgb(${s.tr | 0},${s.tg | 0},${s.tb | 0})`;
      const col = `${s.tr | 0},${s.tg | 0},${s.tb | 0}`;
      const lum = s.lum;
      const glow = clamp(1 - lum * 1.75, 0.18, 1);
      const shade = 0.28 + lum * 0.75;
      ctx.globalAlpha = alpha;
      ctx.clearRect(-OX, -OY, CW, CH);
      const info = sliceInfo(py);

      // 1. light and dark around the drop, and the picture brightened in the pool
      ctx.save();
      ctx.translate(0, -18);
      ctx.scale(1, 1.12);
      let g = ctx.createRadialGradient(0, 0, 0, 0, 0, 165);
      g.addColorStop(0, `rgba(3,9,10,${(shade * 0.5).toFixed(3)})`);
      g.addColorStop(0.55, `rgba(3,9,10,${(shade * 0.22).toFixed(3)})`);
      g.addColorStop(1, "rgba(3,9,10,0)");
      ctx.fillStyle = g;
      ctx.fillRect(-165, -165, 330, 330);
      ctx.restore();
      if (info) {
        const half = 150;
        const x0 = Math.max(0, px - half), x1 = Math.min(s.vbW, px + half);
        const y0 = Math.max(info.top, py + 10 - half), y1 = Math.min(info.top + info.sh, py + 10 + half);
        if (x1 - x0 > 2 && y1 - y0 > 2) {
          const ps = pool.width / 300;
          pctx.setTransform(ps, 0, 0, ps, 0, 0);
          pctx.clearRect(0, 0, 300, 300);
          pctx.filter = `brightness(${(1 + 0.9 * glow).toFixed(2)}) saturate(1.15)`;
          pctx.drawImage(info.img, x0 * info.iu, (y0 - info.top) * info.iv, (x1 - x0) * info.iu, (y1 - y0) * info.iv,
            x0 - px + 150, y0 - (py + 10) + 150, x1 - x0, y1 - y0);
          pctx.filter = "none";
          pctx.globalCompositeOperation = "destination-in";
          const mk = pctx.createRadialGradient(150, 140, 4, 150, 140, 142);
          mk.addColorStop(0, "rgba(0,0,0,.95)");
          mk.addColorStop(0.35, "rgba(0,0,0,.5)");
          mk.addColorStop(1, "rgba(0,0,0,0)");
          pctx.fillStyle = mk;
          pctx.fillRect(0, 0, 300, 300);
          pctx.globalCompositeOperation = "source-over";
          ctx.drawImage(pool, 0, 0, pool.width, pool.height, -150, -140, 300, 300);
        }
      }
      ctx.save();
      ctx.translate(0, 6);
      ctx.scale(1, 1.1);
      g = ctx.createRadialGradient(0, 0, 0, 0, 0, 120);
      g.addColorStop(0, `rgba(${col},${(0.46 * glow).toFixed(3)})`);
      g.addColorStop(0.22, `rgba(${col},${(0.18 * glow).toFixed(3)})`);
      g.addColorStop(0.55, `rgba(${col},${(0.05 * glow).toFixed(3)})`);
      g.addColorStop(1, `rgba(${col},0)`);
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = g;
      ctx.fillRect(-120, -120, 240, 240);
      ctx.restore();

      // 2. wet trail: dark body, tinted core, white thread; tapers and fades upward
      const tail = 10 + 24 * stretch;
      const HH = R + tail;
      const anchor = -HH + 4;
      const L = Math.max(12, trail);
      const wob = (d) => Math.sin(d / 95) * 2.6 * Math.min(1, d / 160) + Math.sin(d / 37 + 1) * 0.8 * Math.min(1, d / 90);
      const taper = (d) => {
        const f = Math.max(0, 1 - d / L);
        return (0.3 + 0.7 * Math.pow(f, 0.6)) * (d < 22 ? 1 + 0.8 * Math.pow(1 - d / 22, 2) : 1);
      };
      const ribbon = (w, c, dx, pw, a) => {
        if (a <= 0.004) return;
        const n = 12;
        ctx.beginPath();
        for (let i = 0; i <= n; i++) {
          const d = (L * i) / n;
          const x = dx + wob(d) - (w * taper(d)) / 2, y = anchor - d;
          i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        for (let i = n; i >= 0; i--) {
          const d = (L * i) / n;
          ctx.lineTo(dx + wob(d) + (w * taper(d)) / 2, anchor - d);
        }
        ctx.closePath();
        const gr = ctx.createLinearGradient(0, anchor, 0, anchor - L);
        for (let i = 0; i <= 6; i++) {
          const f = i / 6;
          gr.addColorStop(f, `rgba(${c},${(a * Math.pow(1 - f, pw)).toFixed(3)})`);
        }
        ctx.fillStyle = gr;
        ctx.fill();
      };
      ribbon(15, col, 0, 0.9, 0.07 * glow);
      ribbon(5.8, "2,8,9", 0, 1.25, 0.4 + lum * 0.32);
      ribbon(3.6, col, 0, 1, 0.36);
      ribbon(1.35, "255,253,246", -0.8, 0.75, 0.98);
      ribbon(0.7, "255,253,246", 1.1, 1.4, 0.55);
      if (L > 70) {
        const d0 = L * 0.52, span = Math.min(34, L * 0.3);
        ctx.save();
        ctx.lineWidth = 2.1;
        ctx.lineCap = "round";
        const gg = ctx.createLinearGradient(0, anchor - d0 - span / 2, 0, anchor - d0 + span / 2);
        gg.addColorStop(0, "rgba(255,253,246,0)");
        gg.addColorStop(0.62, `rgba(255,253,246,${(0.95 * (0.3 + 0.7 * stretch)).toFixed(3)})`);
        gg.addColorStop(1, "rgba(255,253,246,0)");
        ctx.strokeStyle = gg;
        ctx.beginPath();
        for (let i = 0; i <= 6; i++) {
          const d = d0 + (i / 6 - 0.5) * span;
          const x = wob(d), y = anchor - d;
          i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.stroke();
        ctx.restore();
      }

      // 3. the drop: a lens of clear water
      const shape = () => {
        ctx.beginPath();
        ctx.moveTo(0, -HH);
        ctx.bezierCurveTo(1.6, -HH * 0.62, R, -R * 1.05, R, 0);
        ctx.arc(0, 0, R, 0, Math.PI);
        ctx.bezierCurveTo(-R, -R * 1.05, -1.6, -HH * 0.62, 0, -HH);
        ctx.closePath();
      };
      ctx.save();
      ctx.translate(1, R * 0.7);
      ctx.scale(1, 0.62);
      g = ctx.createRadialGradient(0, 0, R * 0.3, 0, 0, R * 1.85);
      g.addColorStop(0, "rgba(0,0,0,.5)");
      g.addColorStop(0.6, "rgba(0,0,0,.2)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(-R * 2.2, -R * 2.2, R * 4.4, R * 4.4);
      ctx.restore();
      ctx.save();
      shape();
      ctx.clip();
      ctx.fillStyle = "rgba(10,20,22,.24)";
      ctx.fillRect(-R - 2, -HH - 2, 2 * R + 4, HH + R + 4);
      if (info) {
        const half = 130;
        const x0 = Math.max(0, px - half), x1 = Math.min(s.vbW, px + half);
        const y0 = Math.max(info.top, py - half), y1 = Math.min(info.top + info.sh, py + half);
        if (x1 - x0 > 2 && y1 - y0 > 2) {
          ctx.save();
          ctx.scale(-1, -1);
          ctx.filter = "brightness(1.9) contrast(1.12) saturate(1.25)";
          ctx.drawImage(info.img, x0 * info.iu, (y0 - info.top) * info.iv, (x1 - x0) * info.iu, (y1 - y0) * info.iv,
            px - x1, py - y1, x1 - x0, y1 - y0);
          ctx.restore();
          ctx.filter = "none";
        }
      }
      let f = ctx.createLinearGradient(0, -HH, 0, R);
      f.addColorStop(0, "rgba(255,253,246,.85)");
      f.addColorStop(0.3, "rgba(255,253,246,.2)");
      f.addColorStop(0.62, "rgba(4,12,14,.3)");
      f.addColorStop(0.8, "rgba(4,12,14,.02)");
      f.addColorStop(1, `rgba(${col},.75)`);
      ctx.fillStyle = f;
      ctx.fillRect(-R - 6, -HH - 4, 2 * R + 12, HH + R + 8);
      f = ctx.createRadialGradient(0, -1, R * 0.55, 0, -1, R * 1.04);
      f.addColorStop(0, "rgba(2,8,9,0)");
      f.addColorStop(0.72, "rgba(2,8,9,.38)");
      f.addColorStop(1, "rgba(2,8,9,.12)");
      ctx.fillStyle = f;
      ctx.fillRect(-R - 6, -R * 0.9, 2 * R + 12, R * 1.9);
      f = ctx.createRadialGradient(2, R * 0.5, 0, 2, R * 0.5, R * 0.95);
      f.addColorStop(0, "rgba(255,252,240,1)");
      f.addColorStop(0.35, `rgba(${col},.75)`);
      f.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = f;
      ctx.fillRect(-R, -2, 2 * R + 4, R + 8);
      ctx.restore();
      shape();
      ctx.lineWidth = 1.15;
      f = ctx.createLinearGradient(0, -HH, 0, R);
      f.addColorStop(0, "rgba(255,253,246,.95)");
      f.addColorStop(0.6, "rgba(255,253,246,.5)");
      f.addColorStop(1, "rgba(255,253,246,1)");
      ctx.strokeStyle = f;
      ctx.stroke();
      ctx.save();
      ctx.translate(-R * 0.42, -R * 0.42);
      ctx.rotate(0.32);
      ctx.fillStyle = "rgba(255,255,255,.98)";
      ctx.beginPath();
      ctx.ellipse(0, 0, 2.1, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = "rgba(255,255,255,.8)";
      ctx.beginPath();
      ctx.arc(-R * 0.5, R * 0.2, 1.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    function tick(t) {
      if (!s.live || !s.svg) return false;
      if (!s.visible || doc.hidden) {
        snap();
        return false;
      }
      const dt = s.last ? clamp(t - s.last, 4, 64) : 16;
      s.last = t;
      if (s.landed) {
        s.fade = Math.max(0, s.fade - dt / 460);
        if (s.fade <= 0) {
          ctx.clearRect(-OX, -OY, CW, CH);
          return false;
        }
        draw(s.fade);
        return true;
      }
      const diff = s.target - s.cur;
      if (Math.abs(diff) < 0.03) s.cur = s.target;
      else s.cur += diff * (1 - Math.exp(-dt / 115));
      const v = ((s.cur - s.prev) / dt) * 1000;
      s.prev = s.cur;
      s.vel += (v - s.vel) * (1 - Math.exp(-dt / 130));
      if (Math.abs(s.vel) < 2) s.vel = 0;
      const sp = Math.abs(s.vel);
      const kT = clamp(sp / 1500, 0, 1);
      const tT = 210 + 110 * clamp(sp / 1400, 0, 1);
      s.stretch += (kT - s.stretch) * (1 - Math.exp(-dt / 150));
      s.trail += (tT - s.trail) * (1 - Math.exp(-dt / 520));
      const [px, py] = pointAt(s.cur);
      s.px = px;
      s.py = py;
      const smp = sample(px, py);
      if (smp) {
        const a = 1 - Math.exp(-dt / 150), b = 1 - Math.exp(-dt / 260);
        s.lum += (smp.l - s.lum) * a;
        s.tr += (smp.tint[0] - s.tr) * b;
        s.tg += (smp.tint[1] - s.tg) * b;
        s.tb += (smp.tint[2] - s.tb) * b;
      }
      if (s.atEnd && s.target - s.cur < 0.8) {
        s.landed = true;
        s.atEnd = false;
        s.fade = 1;
        s.svg.classList.add("is-landed");
      }
      const x = s.ox + px * s.u - OX * s.k;
      const y = py * s.u - OY * s.k;
      canvas.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)`;
      draw(1);
      s.drawnL = s.cur;
      s.drawnK = s.k;
      s.drawnOnce = true;
      if (s.landed) return true;
      return Math.abs(s.target - s.cur) > 0.03 || Math.abs(s.vel) > 0.5 || Math.abs(kT - s.stretch) > 0.004 || Math.abs(tT - s.trail) > 1.2;
    }

    const setLive = () => {
      const on = !reduceMQ.matches && build();
      s.live = on;
      scene.classList.toggle("is-live", on);
      canvas.hidden = !on;
      if (on) {
        s.drawnOnce = false;
        measure();
      } else {
        ctx.clearRect(-OX, -OY, CW, CH);
      }
    };

    scene.addEventListener("hf:path", () => {
      if (!s.live) return;
      const y = s.ys ? pointAt(s.cur)[1] : null;
      build();
      if (y !== null) {
        s.cur = s.target = s.prev = lenAtY(clamp(y, s.startY, s.endY));
        s.fresh = false;
      }
      s.drawnOnce = false;
      measure();
    });
    phoneMQ.addEventListener("change", () => {
      if (!s.live) return;
      build();
      s.drawnOnce = false;
      measure();
    });
    reduceMQ.addEventListener("change", setLive);
    new IntersectionObserver(([e]) => { if (e.isIntersecting) measure(); }).observe(scene);

    setLive();
    return { measure };
  }

  // ---- wire up ----
  const hasScenes = doc.querySelector(".scene");
  const still = reduceMQ.matches;
  if (hasScenes && !still) {
    measureDepth();
    initArrival();
  }
  doc.querySelectorAll(".scene").forEach((scene) => {
    const d = initDrop(scene);
    if (d) drops.push(d);
    const rain = scene.querySelector("[data-rain]");
    if (rain && !still) initRain(rain);
  });
  let scrollQueued = false;
  const scrollTask = () => {
    scrollQueued = false;
    for (const d of drops) d.measure();
    depthFrame();
    return false;
  };
  const onScroll = () => {
    if (scrollQueued) return;
    scrollQueued = true;
    schedule(scrollTask);
  };
  if (drops.length || depth.length) {
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", () => { if (!still) measureDepth(); onScroll(); }, { passive: true });
    doc.fonts?.ready.then(() => { if (!still) measureDepth(); onScroll(); });
    onScroll();
  }
})();

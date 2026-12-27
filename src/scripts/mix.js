// Sound Mixer (/mix/ and /embed/): the sounds draw the room. The engine holds the mix,
// player-ui.js handles play, reset and copy link; this file draws the levels and pictures.
(() => {
  const H = window.Hush;
  const scene = document.querySelector("[data-mix-scene]");
  if (!H || !scene) return;

  const q = (s, root = document) => root.querySelector(s);
  const qa = (s, root = document) => [...root.querySelectorAll(s)];
  const track = (event, detail) => window.HushTrack?.(event, detail);
  const nameOf = (id) => H.getSoundMeta(id).name;
  const percent = (vol) => Math.round(vol * 100);
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const phone = matchMedia("(max-width: 700px)");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");

  const levelsEl = q("[data-levels]", scene);
  const levels = new Map(); // sound id -> { root, text, input, num, minWidth, travel }
  let touched = false; // the first change replaces the "Pull a drop closer" hint
  let drag = null;

  // ---- Pictures ----
  const ART = JSON.parse(q("#mix-art").textContent);
  const blends = q("[data-blends]", scene);
  const tileTemplate = q(".blend__item", blends).cloneNode(true);

  function pictures(mix) {
    const byArt = new Map();
    for (const { id, vol } of mix) {
      const [art, x, y, tone] = ART[id];
      const seen = byArt.get(art);
      if (!seen) byArt.set(art, { art, x, y, tone, vol, share: 0.25 + vol });
      else {
        seen.share += 0.25 + vol;
        if (vol > seen.vol) Object.assign(seen, { x, vol });
      }
    }
    const all = [...byArt.values()];
    [...all].sort((a, b) => a.vol - b.vol).forEach((pic, rank) => { pic.rank = rank; });
    return all;
  }

  // Phones stack quiet to loud, so there a new order is a new picture too.
  const blendKeyOf = (pics) => pics.map((p) => (phone.matches ? `${p.art}@${p.rank}` : p.art)).join();

  function sizeTiles(layer, pics) {
    [...layer.children].forEach((tile, i) => {
      tile.style.setProperty("--share", pics[i].share.toFixed(2));
      q("img", tile).style.objectPosition = `${pics[i].x}% ${pics[i].y}%`;
    });
  }

  function makeTile({ art, rank, tone }) {
    const tile = tileTemplate.cloneNode(true);
    tile.style.setProperty("--rank", rank);
    tile.style.setProperty("--tone", tone);
    q("source", tile).srcset = `/assets/scenes/art-${art}-sm.webp`;
    q("img", tile).src = `/assets/scenes/art-${art}.webp`;
    return tile;
  }

  let blendKey = blendKeyOf(pictures(H.state.place.layers.map(([id, vol]) => ({ id, vol }))));
  if (qa(".blend__item", blends).map((t) => t.dataset.art).join() !== blendKey.replace(/@\d/g, "")) blendKey = "";
  blends.lastElementChild.dataset.key = blendKey;

  // New pictures load first, then fade in over the old ones.
  async function updateBlend(mix) {
    const pics = pictures(mix);
    const key = blendKeyOf(pics);
    const shown = blends.lastElementChild;
    const waiting = key === blendKey;
    blendKey = key;
    if (shown.dataset.key === key) return sizeTiles(shown, pics);
    if (waiting) return;

    const next = document.createElement("div");
    next.className = "blend mix-blend";
    next.dataset.key = key;
    next.append(...pics.map(makeTile));
    await Promise.allSettled(qa("img", next).map((img) => img.decode()));
    if (key !== blendKey) return;
    sizeTiles(next, pictures(H.state.mix));
    blends.append(next);
    const dropOld = () => { while (next.previousElementSibling) next.previousElementSibling.remove(); };
    if (reduce.matches) dropOld();
    else next.addEventListener("animationend", dropOld, { once: true });
  }

  // ---- Levels ----
  function setVolume(id, value) {
    touched = true;
    H.setVolume(id, value / 100);
  }

  function makeLevel(id) {
    const root = q("#mix-level-tpl").content.firstElementChild.cloneNode(true);
    const level = {
      root,
      text: q(".level__text", root),
      input: q("[data-level-input]", root),
      num: q("[data-level-num]", root)
    };
    const name = nameOf(id);
    // levels.js binds [data-level] elements present at load; these are bound here instead.
    root.removeAttribute("data-level");
    root.dataset.mixLevel = id;
    level.text.firstChild.textContent = name;
    level.input.dataset.levelInput = id;
    level.input.setAttribute("aria-label", `Volume for ${name}`);
    level.input.addEventListener("input", () => setVolume(id, +level.input.value));
    level.input.addEventListener("change", () => track("mixer_customized", { action: "volume", sound_id: id }));
    const remove = q("[data-remove-level]", root);
    remove.dataset.removeLevel = id;
    remove.setAttribute("aria-label", `Remove ${name}`);
    remove.addEventListener("click", () => removeSound(id));
    for (const handle of [level.text, q(".level__thread", root)]) bindDrag(handle, id, level);
    return level;
  }

  // Down is closer and louder, and the drop stays under the pointer.
  // Touch also accepts the sideways drag every other page uses.
  function bindDrag(handle, id, level) {
    handle.addEventListener("pointerdown", (e) => {
      if (e.button > 0) return;
      drag = { x: e.clientX, y: e.clientY, from: +level.input.value, axis: e.pointerType === "mouse" ? "y" : "" };
      handle.setPointerCapture(e.pointerId);
    });
    handle.addEventListener("pointermove", (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 4) return;
      drag.moved = true;
      drag.axis ||= Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      const change = drag.axis === "x" ? dx * 0.35 : (dy * 100) / level.travel;
      setVolume(id, Math.round(clamp(drag.from + change, 0, 100)));
    });
    const end = () => {
      if (drag?.moved) track("mixer_customized", { action: "volume", sound_id: id });
      drag = null;
    };
    handle.addEventListener("pointerup", end);
    handle.addEventListener("pointercancel", end);
  }

  function syncLevels(mix) {
    const ids = mix.map((l) => l.id);
    if (ids.join() !== [...levels.keys()].join()) {
      const focused = [...levels.keys()].findIndex((id) => levels.get(id).root.contains(document.activeElement));
      const kept = new Map(levels);
      levels.clear();
      for (const id of ids) levels.set(id, kept.get(id) || makeLevel(id));
      levelsEl.replaceChildren(...[...levels.values()].map((l) => l.root));
      measureNames();
      if (focused >= 0) [...levels.values()][Math.min(focused, ids.length - 1)].input.focus();
    }
    for (const { id, vol } of mix) {
      const { root, input, num } = levels.get(id);
      const v = percent(vol);
      root.style.setProperty("--v", v);
      num.textContent = v;
      input.value = v;
      q("[data-remove-level]", root).disabled = mix.length === 1;
    }
  }

  // ---- Positions ----
  const SMALLEST = 17; // px, the smallest name
  const GAP = 24; // px between neighbours
  const SIDE_GAP = 12; // px between a thread and its name on phones (--space-sm)

  function setSize(level, size) {
    level.root.style.setProperty("--size", size);
    return level.text.offsetWidth;
  }

  function measureNames() {
    for (const level of levels.values()) {
      const shown = level.num.textContent;
      level.num.textContent = "100";
      level.minWidth = setSize(level, SMALLEST);
      level.num.textContent = shown;
    }
  }

  // The number beside the name keeps its size, so shrinking takes a few steps.
  function fit(level, size, room) {
    let width = setSize(level, size);
    for (let i = 0; i < 6 && width > room; i++) {
      size *= room / width - 0.005;
      width = setSize(level, size);
    }
    return width;
  }

  // Side by side in mix order. Loud names go first; a name may reach over a neighbour
  // that hangs higher, and slides left under its own drop when the right side is taken.
  function placeColumns(items, W, dropGap) {
    const start = W * (items.length === 1 ? 0.18 : 0.1);
    const span = W * 0.96 - start;
    const minTotal = items.reduce((sum, it) => sum + it.level.minWidth, 0);
    let x = start;
    for (const it of items) {
      it.x = x;
      x += span * (0.5 / items.length + (0.5 * it.level.minWidth) / minTotal);
    }
    for (const it of [...items].sort((a, b) => b.v - a.v)) {
      let left = W * 0.04;
      let right = W * 0.96;
      const top = it.y + dropGap;
      for (const other of items) {
        if (other === it || other.y + other.row <= top) continue;
        const beside = other.y + dropGap < it.y + it.row;
        if (other.x > it.x) right = Math.min(right, (beside && other.left !== undefined ? other.left : other.x) - GAP);
        else left = Math.max(left, (beside ? other.right ?? other.x + other.level.minWidth : other.x) + GAP);
      }
      const width = fit(it.level, it.size, right - left);
      it.left = clamp(right - width, left, it.x);
      it.right = it.left + width;
    }
  }

  // Phones: quiet at the top, loud at the bottom, spread over the whole room and alternating sides.
  function placeSpread(items, W, top, bottom, dropGap) {
    const margin = W * 0.06;
    const room = W - margin * 2 - SIDE_GAP * 2;
    const span = bottom - top;
    const rows = [...items].sort((a, b) => a.v - b.v);
    const n = rows.length;
    const tallest = span / n;
    const pad = span < 200 ? 4 : 12;
    for (const it of rows) {
      it.size = clamp((tallest - dropGap - pad) / 1.1, SMALLEST, it.size);
      it.row = dropGap + it.size * 1.1 + pad;
      it.y = top + (it.v / 100) * (span - it.row);
    }
    for (let i = 1; i < n; i++) rows[i].y = Math.max(rows[i].y, rows[i - 1].y + rows[i - 1].row);
    for (let i = n - 1, floor = bottom; i >= 0; i--) {
      rows[i].y = Math.min(rows[i].y, floor - rows[i].row);
      floor = rows[i].y;
    }
    if (n > 1) {
      const used = rows[n - 1].y + rows[n - 1].row - rows[0].y;
      const share = Math.max(0, span - used) / (n - 1);
      const shift = top - rows[0].y;
      rows.forEach((it, i) => { it.y += shift + i * share; });
    }
    rows.forEach((it, i) => {
      const right = i % 2 === 1;
      it.level.root.classList.toggle("mix-level--r", right);
      const width = fit(it.level, it.size, room);
      it.x = right ? W - margin - SIDE_GAP - width : margin;
      it.left = it.x;
    });
  }

  // One below the other, the loudest lowest and furthest left, so no thread crosses a name.
  function placeStairs(items, W, top, bottom, dropGap) {
    const tallest = (bottom - top) / items.length;
    for (const it of items) {
      it.size = clamp((tallest - dropGap - 12) / 1.1, SMALLEST, it.size);
      it.row = Math.min(it.row, tallest);
    }
    const margin = W * 0.06;
    const loudFirst = [...items].sort((a, b) => b.v - a.v);
    const widest = Math.max(...items.map((it) => it.level.minWidth));
    const step = Math.min(GAP, (W - margin * 2 - widest) / Math.max(1, items.length - 1));
    loudFirst.forEach((it, i) => {
      const room = W - margin - setSize(it.level, it.size);
      it.x = Math.max(margin + i * step, Math.min(room, margin + (1 - it.v / 100) * W * 0.45));
      if (i) it.x = Math.max(it.x, loudFirst[i - 1].x + step);
    });
    for (let i = loudFirst.length - 1, limit = Infinity; i >= 0; i--) {
      const it = loudFirst[i];
      it.x = Math.max(margin + i * step, Math.min(it.x, limit, W - margin - it.level.minWidth));
      limit = it.x - step;
      fit(it.level, it.size, W - margin - it.x);
      it.left = it.x;
    }
    const quietFirst = loudFirst.reverse();
    quietFirst.forEach((it, i) => {
      if (i) it.y = Math.max(it.y, quietFirst[i - 1].y + quietFirst[i - 1].row);
    });
    for (let i = quietFirst.length - 1, floor = bottom; i >= 0; i--) {
      quietFirst[i].y = Math.min(quietFirst[i].y, floor - quietFirst[i].row);
      floor = quietFirst[i].y;
    }
  }

  function layout() {
    const W = scene.clientWidth;
    if (!W) return;
    const sceneTop = scene.getBoundingClientRect().top;
    const edge = (sel, side) => q(sel, scene).getBoundingClientRect()[side] - sceneTop;
    const top = edge("[data-mix-top], .mix-bar", "bottom") + (q("[data-mix-top]", scene) ? 20 : 8); // clears the page label; the embed has no room to spare
    const bottom = edge("[data-mix-controls]", "top");
    const style = getComputedStyle(levels.values().next().value.root);
    const dropGap = parseFloat(style.paddingTop);
    const factor = parseFloat(style.getPropertyValue("--level-factor")) * Math.min(1, scene.clientHeight / 800);

    const items = H.state.mix.map(({ id, vol }) => {
      const level = levels.get(id);
      const v = percent(vol);
      const size = Math.max(SMALLEST, v * factor);
      const row = dropGap + size * 1.1 + 12;
      level.travel = Math.max(1, bottom - top - row);
      return { level, v, size, row, y: top + (v / 100) * level.travel };
    });

    const share = (it) => W * 0.86 * (0.5 / items.length + (0.5 * it.level.minWidth) / items.reduce((sum, o) => sum + o.level.minWidth, 0));
    const roomy = !phone.matches && items.every((it) => it.level.minWidth + GAP <= share(it));
    if (phone.matches) placeSpread(items, W, top, bottom, dropGap);
    else {
      for (const it of items) it.level.root.classList.remove("mix-level--r");
      if (roomy) placeColumns(items, W, dropGap);
      else placeStairs(items, W, top, bottom, dropGap);
    }

    for (const { level, x, y, left } of items) {
      level.root.style.setProperty("--x", `${x}px`);
      level.root.style.setProperty("--y", `${y}px`);
      level.root.style.setProperty("--slide", `${left - x}px`);
    }
  }

  // ---- Choices ----
  function removeSound(id) {
    if (H.state.mix.length === 1) return;
    touched = true;
    track("mixer_customized", { action: "remove", sound_id: id });
    H.removeLayer(id);
  }

  function addSound(id) {
    if (H.state.mix.length >= H.MAX_LAYERS) return;
    touched = true;
    track("mixer_customized", { action: "add", sound_id: id });
    H.addLayer(id, 0.4);
  }

  const inMix = (id) => H.state.mix.some((l) => l.id === id);
  const soundChoices = qa("[data-sound-choice]");
  const placeChoices = qa("[data-place-choice]");

  soundChoices.forEach((b) => b.addEventListener("click", () => {
    const id = b.dataset.soundChoice;
    if (inMix(id)) removeSound(id);
    else addSound(id);
  }));

  placeChoices.forEach((b) => b.addEventListener("click", (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const place = H.catalog.places.find((p) => p.id === b.dataset.placeChoice);
    touched = true;
    b.closest("dialog").close();
    H.play(place.id, place.layers.map(([id, vol]) => ({ id, vol })));
    track("tool_used", { tool: "custom_mix_preset", place_id: place.id });
  }));

  qa("[data-open-dialog]").forEach((b) =>
    b.addEventListener("click", () => document.getElementById(b.dataset.openDialog).showModal())
  );

  function isUntouchedPlace({ mix, place }) {
    return mix.length === place.layers.length &&
      place.layers.every(([id, vol]) => mix.some((l) => l.id === id && percent(l.vol) === percent(vol)));
  }

  function syncChoices(state) {
    const full = state.mix.length >= H.MAX_LAYERS;
    if (touched) q(".play__label-on", scene).textContent = isUntouchedPlace(state) ? state.place.name : "Your room";
    for (const b of soundChoices) {
      const on = inMix(b.dataset.soundChoice);
      b.setAttribute("aria-pressed", on);
      b.setAttribute("aria-disabled", on ? state.mix.length === 1 : full);
    }
    for (const b of placeChoices) {
      if (b.dataset.placeChoice === state.place.id) b.setAttribute("aria-current", "true");
      else b.removeAttribute("aria-current");
    }
    q("[data-full]").hidden = !full;
  }

  // ---- Share ----
  const embedCode = q("[data-embed-code]");
  function syncEmbedCode({ place }) {
    const url = H.exportMixUrl("https://hushfield.xyz/embed/");
    embedCode.value = `<iframe src="${url}" width="100%" height="240" style="border:0;overflow:hidden" loading="lazy" allow="autoplay" title="${place.name} - Hushfield"></iframe>`;
  }

  const copyEmbed = q("[data-copy-embed]");
  copyEmbed.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(embedCode.value);
      copyEmbed.textContent = "Embed copied";
      setTimeout(() => { copyEmbed.textContent = "Copy embed code"; }, 2000);
    } catch {
      embedCode.select();
    }
    track("mix_shared", { place_id: H.state.place.id, method: "embed_code" });
  });

  // ---- Room card: a square picture of the room ----
  const CARD = 1080;
  const TEAR = 420; // width the torn mask is drawn at; its left half is the soft edge
  const token = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

  function canvasOf(width) {
    const canvas = Object.assign(document.createElement("canvas"), { width, height: CARD });
    return [canvas, canvas.getContext("2d")];
  }

  async function loadImage(src) {
    const img = new Image();
    img.src = src;
    await img.decode();
    return img;
  }

  function tornPicture(img, mask, { x, y, tone }, width) {
    const [canvas, c] = canvasOf(width);
    const scale = Math.max(width / img.width, CARD / img.height);
    const w = img.width * scale;
    const h = img.height * scale;
    c.filter = `brightness(${tone}) saturate(${2 - tone})`;
    c.drawImage(img, ((width - w) * x) / 100, ((CARD - h) * y) / 100, w, h);
    const [edge, e] = canvasOf(width);
    e.drawImage(mask, 0, 0, mask.width / 2, mask.height, 0, 0, TEAR / 2, CARD);
    e.fillRect(TEAR / 2, 0, width, CARD);
    c.filter = "none";
    c.globalCompositeOperation = "destination-in";
    c.drawImage(edge, 0, 0);
    return canvas;
  }

  async function drawPictures(c, mix) {
    const pics = pictures(mix);
    const overlap = TEAR * 0.23;
    const total = pics.reduce((sum, p) => sum + p.share, 0);
    const mask = await loadImage("/assets/scenes/torn-x.webp");
    let left = 0;
    for (const pic of pics) {
      const width = (CARD * pic.share) / total;
      const img = await loadImage(`/assets/scenes/art-${pic.art}.webp`);
      c.drawImage(tornPicture(img, mask, pic, Math.ceil(width + overlap)), left - overlap, 0);
      left += width;
    }
    const shade = c.createLinearGradient(0, 0, 0, CARD);
    shade.addColorStop(0.25, "transparent");
    shade.addColorStop(1, token("--color-night"));
    c.fillStyle = shade;
    c.fillRect(0, 0, CARD, CARD);
  }

  function drawNames(c, mix) {
    const edge = 80;
    let y = CARD - 170;
    for (const { id, vol } of [...mix].sort((a, b) => b.vol - a.vol)) {
      let size = 40 + vol * 60;
      const setFont = () => { c.font = `300 ${size}px ${token("--font-display")}`; return c.measureText(nameOf(id)).width; };
      const room = CARD - edge * 2 - 70;
      const natural = setFont();
      if (natural > room) size *= room / natural;
      const width = setFont();
      c.fillStyle = token("--color-ink");
      c.fillText(nameOf(id), edge, y);
      c.fillStyle = token("--color-gold");
      c.font = `500 28px ${token("--font-body")}`;
      c.fillText(percent(vol), edge + width + 16, y - size * 0.45);
      y -= size + 34;
    }
  }

  q("[data-export-card]").addEventListener("click", async () => {
    const { mix, place } = H.state;
    const [canvas, c] = canvasOf(CARD);
    c.fillStyle = token("--color-night");
    c.fillRect(0, 0, CARD, CARD);
    await Promise.allSettled([drawPictures(c, mix), document.fonts.load("300 60px Newsreader"), document.fonts.load("500 28px Figtree")]);
    c.shadowColor = "rgb(0 0 0 / .7)";
    c.shadowBlur = 20;
    drawNames(c, mix);
    c.fillStyle = token("--color-ink-2");
    c.font = `500 28px ${token("--font-body")}`;
    c.fillText(place.name, 80, CARD - 80);
    c.textAlign = "right";
    c.fillText("hushfield.xyz", CARD - 80, CARD - 80);
    Object.assign(document.createElement("a"), { download: `hushfield-${place.id}.png`, href: canvas.toDataURL("image/png") }).click();
    track("mix_shared", { place_id: place.id, method: "room_card_png" });
  });

  // ---- Start ----
  function render(state) {
    syncLevels(state.mix);
    layout();
    updateBlend(state.mix);
    syncChoices(state);
    syncEmbedCode(state);
  }

  // The engine reads "id:0" in a shared link as 50 and lifts 1 to 4 up to 5; keep the shared level.
  for (const pair of (new URLSearchParams(location.search).get("m") || "").split(",")) {
    const [, id, level] = pair.match(/^(.+):(\d+)$/) || [];
    if (id) H.setVolume(id, level / 100);
  }

  document.addEventListener("hush:change", (e) => render(e.detail));
  render(H.state);

  new ResizeObserver(() => { layout(); updateBlend(H.state.mix); }).observe(scene);
  document.fonts.ready.then(() => { measureNames(); layout(); });
})();

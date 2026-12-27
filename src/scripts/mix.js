// Sound Mixer (/mix/ & /embed/): sounds draw the room. Dynamic levels are cloned
// from the renderLevel <template>; binding mirrors levels.js (see report: levels.js
// only binds elements present at load, so dynamic roots are bound here).
(() => {
  const H = window.Hush;
  const sceneEl = document.querySelector("[data-mix-scene]");
  if (!H || !sceneEl) return;
  const q = (s, root = document) => root.querySelector(s);
  const qa = (s, root = document) => [...root.querySelectorAll(s)];
  const clamp = (v) => Math.max(0, Math.min(100, Math.round(v)));
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const levelsEl = q("[data-levels]", sceneEl);
  const tpl = q("#mix-level-tpl");
  const blendLayers = qa("[data-blend-layer]", sceneEl);
  const controlsEl = q(".mix-controls", sceneEl);
  const isPhoneMQ = matchMedia("(max-width: 700px)");

  const ART_Y = { "corner-table-rain-outside": 10, "storm-on-the-roof": 16, "apartment-after-midnight": 28, "room-above-a-wet-street": 44, "top-floor-in-the-rain": 24, "fireside-rain-on-the-glass": 52, "empty-office-rain-outside": 75, "below-the-falls": 36, "streamside-fire-at-dusk": 82, "the-waters-edge": 80, "dunes-after-dark": 28, "under-the-surface": 0 };
  const SOUND_ART = {
    "rainy-window": ["apartment-after-midnight", 78], "heavy-rain": ["storm-on-the-roof", 60], "city-rain-night": ["corner-table-rain-outside", 12],
    "heavy-rain-on-roof": ["top-floor-in-the-rain", 38], "distant-thunder": ["storm-on-the-roof", 78], "city-traffic-rain": ["room-above-a-wet-street", 70],
    "city-rain": ["empty-office-rain-outside", 35], "forest-after-rain": ["below-the-falls", 8], "soft-rain": ["corner-table-rain-outside", 25],
    "soft-wind": ["dunes-after-dark", 60], "subtle-crickets": ["dunes-after-dark", 30], "forest-at-night": ["streamside-fire-at-dusk", 15], "wind-through-trees": ["streamside-fire-at-dusk", 80],
    "fireplace-crackle": ["fireside-rain-on-the-glass", 0],
    "coffee-shop-murmur": ["corner-table-rain-outside", 70], "quiet-library": ["room-above-a-wet-street", 0], "quiet-office-room": ["empty-office-rain-outside", 60], "crowd-murmur": ["corner-table-rain-outside", 90], "distant-night-city-hum": ["apartment-after-midnight", 62],
    "night-train": ["room-above-a-wet-street", 90], "box-fan": ["apartment-after-midnight", 5], "air-conditioner": ["room-above-a-wet-street", 12], "oscillating-fan": ["top-floor-in-the-rain", 15],
    "close-ocean-waves": ["the-waters-edge", 45], "forest-stream": ["streamside-fire-at-dusk", 40], "distant-ocean-surf": ["the-waters-edge", 88], "distant-waterfall": ["below-the-falls", 66], "underwater-ambience": ["under-the-surface", 50],
    "soft-synth-pad": ["under-the-surface", 25],
    "white-noise": ["below-the-falls", 72], "pink-noise": ["the-waters-edge", 70], "soft-brown-noise": ["storm-on-the-roof", 15], "deep-brown-noise": ["below-the-falls", 0],
    "synth:white": ["below-the-falls", 72], "synth:pink": ["the-waters-edge", 70], "synth:brown": ["storm-on-the-roof", 15]
  };
  const MASK_X = "/assets/scenes/torn-x.webp";
  const MASK_Y = "/assets/scenes/torn-y.webp";

  let builtKey = "";
  let blendKey = "";
  let customized = false;
  let draggingId = null;
  let phoneWas = isPhoneMQ.matches;
  let fadeTimer = null;

  const artFor = (id) => {
    if (SOUND_ART[id]) return SOUND_ART[id];
    const placeArtId = H.state.place.artId || H.state.place.id;
    return [ART_Y[placeArtId] !== undefined ? placeArtId : "corner-table-rain-outside", 50];
  };

  function blendItems(mix) {
    const byArt = new Map();
    for (const l of mix) {
      const [art, x] = artFor(l.id);
      const cur = byArt.get(art);
      if (!cur) byArt.set(art, { art, x, y: ART_Y[art] ?? 50, weight: 0.25 + l.vol, vol: l.vol });
      else {
        cur.weight += 0.25 + l.vol;
        if (l.vol > cur.vol) { cur.x = x; cur.vol = l.vol; }
      }
    }
    return [...byArt.values()];
  }

  function fillBlendLayer(el, items) {
    const small = isPhoneMQ.matches;
    el.classList.toggle("is-single", items.length < 2);
    el.innerHTML = items
      .map(
        (it, i) => `<figure class="blend__item mix-blend__item" style="--mask-x:url(${MASK_X});--mask-y:url(${MASK_Y});flex-grow:${it.weight.toFixed(3)}"><picture>${
          small ? "" : `<source media="(max-width: 700px)" srcset="/assets/scenes/art-${it.art}-sm.webp">`
        }<img src="/assets/scenes/art-${it.art}${small ? "-sm" : ""}.webp" alt="" loading="${i === 0 ? "eager" : "lazy"}" style="object-position:${it.x}% ${it.y}%"></picture></figure>`
      )
      .join("");
  }

  function updateBlend(mix) {
    if (blendLayers.length < 2) return;
    const items = blendItems(mix);
    const key = items.map((it) => `${it.art}:${it.x}`).join("|");
    const front = blendLayers.find((el) => el.classList.contains("is-front")) || blendLayers[0];
    if (key === blendKey) {
      qa(".mix-blend__item", front).forEach((el, i) => { if (items[i]) el.style.flexGrow = items[i].weight.toFixed(3); });
      return;
    }
    blendKey = key;
    const back = blendLayers.find((el) => el !== front) || blendLayers[1];
    fillBlendLayer(back, items);
    front.classList.remove("is-front");
    back.classList.add("is-front");
    clearTimeout(fadeTimer);
    fadeTimer = setTimeout(() => { front.innerHTML = ""; }, reduce ? 0 : 400);
  }

  function writeVol(id, percent) {
    if (H.state.mix.some((l) => l.id === id)) H.setVolume(id, percent / 100);
    else if (H.addLayer) H.addLayer(id, percent / 100);
  }

  function bindLevel(root) {
    const id = root.dataset.level;
    const input = root.querySelector("[data-level-input]");
    const num = root.querySelector("[data-level-num]");
    const text = root.querySelector(".level__text");
    let dragging = false;
    const sync = (percent) => {
      const v = clamp(percent);
      root.style.setProperty("--v", v);
      if (num) num.textContent = v;
      if (input && document.activeElement !== input && !dragging) input.value = v;
    };
    if (input) {
      input.addEventListener("input", () => {
        customized = true;
        sync(+input.value);
        writeVol(id, +input.value);
      });
    }
    if (text) {
      let startX = 0, startY = 0, startVol = 0, touch = false, moved = false;
      text.addEventListener("pointerdown", (e) => {
        if (e.target.closest("a")) return;
        dragging = true;
        draggingId = id;
        moved = false;
        touch = e.pointerType !== "mouse";
        startX = e.clientX; startY = e.clientY;
        startVol = +root.style.getPropertyValue("--v") || +(input?.value || 0);
        try { text.setPointerCapture(e.pointerId); } catch {}
      });
      text.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        if (Math.abs(e.clientX - startX) + Math.abs(e.clientY - startY) > 3) { moved = true; customized = true; }
        const d = touch ? e.clientX - startX : e.clientY - startY;
        const v = clamp(startVol + d * 0.35);
        sync(v);
        if (input) input.value = v;
        writeVol(id, v);
      });
      const end = () => { dragging = false; if (draggingId === id) draggingId = null; };
      text.addEventListener("pointerup", end);
      text.addEventListener("pointercancel", end);
    }
    root._mixSync = sync;
  }

  function buildLevels(state) {
    const active = document.activeElement;
    const focusHint = active && levelsEl.contains(active) ? active.dataset.removeLevel ?? null : null;
    levelsEl.innerHTML = "";
    for (const l of state.mix) {
      const meta = H.getSoundMeta(l.id);
      let root;
      if (tpl) {
        root = tpl.content.firstElementChild.cloneNode(true);
        root.classList.add("mix-level");
        root.dataset.level = l.id;
        const text = root.querySelector(".level__text");
        if (text && text.firstChild) text.firstChild.textContent = meta.name;
        const input = root.querySelector("[data-level-input]");
        if (input) { input.dataset.levelInput = l.id; input.setAttribute("aria-label", `Volume for ${meta.name}`); }
      } else {
        root = document.createElement("div");
      }
      const pct = Math.round(l.vol * 100);
      root.style.setProperty("--v", pct);
      const num = root.querySelector("[data-level-num]");
      if (num) num.textContent = pct;
      const input = root.querySelector("[data-level-input]");
      if (input) input.value = pct;
      const btn = document.createElement("button");
      btn.className = "mix-remove";
      btn.type = "button";
      btn.dataset.removeLevel = l.id;
      btn.setAttribute("aria-label", `Remove ${meta.name}`);
      btn.disabled = state.mix.length <= 1;
      btn.innerHTML = '<span aria-hidden="true">−</span>';
      root.appendChild(btn);
      levelsEl.appendChild(root);
      bindLevel(root);
    }
    if (focusHint) {
      const btns = qa("[data-remove-level]:not(:disabled)", levelsEl);
      (btns[0] || levelsEl.querySelector("input"))?.focus();
    }
  }

  // Position levels: disjoint columns on desktop, stacked quiet-to-loud on phones.
  // Font factor shrinks to fit its column so names never overlap or leave the screen.
  function relayout() {
    if (!levelsEl || !sceneEl) return;
    const W = sceneEl.clientWidth;
    const Hh = sceneEl.clientHeight;
    if (!W || !Hh) return;
    const state = H.state;
    const roots = qa("[data-level]", levelsEl).filter((r) => state.mix.some((l) => l.id === r.dataset.level));
    if (!roots.length) return;
    const phone = isPhoneMQ.matches;
    const margin = Math.round(W * (phone ? 0.055 : 0.06));
    const controlsH = controlsEl ? controlsEl.getBoundingClientRect().height : 0;
    const reserve = 52; // remove control + gap
    const gap = 20;
    const n = roots.length;

    const items = roots.map((root, i) => {
      const layer = state.mix.find((l) => l.id === root.dataset.level);
      const v = Math.round(layer.vol * 100);
      let colStart, colEnd, leftAlign = true;
      if (phone) {
        colStart = margin + Math.round(((100 - v) / 100) * W * 0.32);
        colEnd = W - margin;
      } else if (n === 1) {
        colStart = Math.round(W * 0.18);
        colEnd = Math.round(W * 0.82);
      } else {
        const colW = (W - margin * 2) / n;
        colStart = Math.round(margin + i * colW);
        colEnd = Math.round(margin + (i + 1) * colW);
        if (i === n - 1) leftAlign = false;
      }
      const avail = Math.max(60, colEnd - colStart - gap - reserve);
      const text = root.querySelector(".level__text");
      root.style.setProperty("--mx-factor", 1);
      const measured = text ? text.getBoundingClientRect().width : avail;
      const scale = measured > avail ? avail / measured : 1;
      root.style.setProperty("--mx-factor", scale.toFixed(3));
      const actual = text ? text.getBoundingClientRect().width : avail;
      const x = leftAlign ? colStart : Math.max(colStart, colEnd - gap - reserve - actual);
      const top = phone
        ? Math.max(Math.round(Hh * 0.18), Math.round(Hh * (0.18 + (v / 100) * 0.5)))
        : Math.round(Hh * (0.16 + (v / 100) * 0.52));
      return { root, v, x, top, h: root.getBoundingClientRect().height || 40 };
    });

    if (phone) {
      const sorted = [...items].sort((a, b) => a.top - b.top);
      const minTop = Math.round(Hh * 0.18);
      const maxTop = Math.max(minTop, Hh - controlsH - 16);
      for (let i = 1; i < sorted.length; i++) {
        const min = sorted[i - 1].top + sorted[i - 1].h + 12;
        if (sorted[i].top < min) sorted[i].top = min;
      }
      const last = sorted[sorted.length - 1];
      if (last.top + last.h > maxTop) {
        const shift = last.top + last.h - maxTop;
        sorted.forEach((it) => { it.top = Math.max(minTop, it.top - shift); });
        for (let i = 1; i < sorted.length; i++) {
          const min = sorted[i - 1].top + sorted[i - 1].h + 12;
          if (sorted[i].top < min) sorted[i].top = min;
        }
      }
    }

    for (const it of items) {
      it.root.style.left = `${it.x}px`;
      it.root.style.top = `${it.top}px`;
      it.root.style.setProperty("--thread-len", `${it.top}px`);
    }
  }

  function matchesPlace(state) {
    return state.mix.length === state.place.layers.length &&
      state.mix.every((l, i) => l.id === state.place.layers[i][0] && Math.abs(l.vol - state.place.layers[i][1]) < 0.015);
  }

  function syncUi(state) {
    const placeEl = q("[data-mix-place]");
    if (placeEl) placeEl.textContent = state.place.name;
    const label = q(".play__label", sceneEl);
    if (label) label.textContent = !customized ? "Pull a drop closer" : matchesPlace(state) ? state.place.name : "Your room";
    qa("[data-sound-choice]").forEach((b) => b.setAttribute("aria-pressed", String(state.mix.some((l) => l.id === b.dataset.soundChoice))));
    qa("[data-place-choice]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.placeChoice === state.place.id)));
    const full = q("[data-full]");
    if (full) full.hidden = state.mix.length < H.MAX_LAYERS;
  }

  const embedOut = q("[data-embed-code]");
  function syncEmbedCode() {
    if (!embedOut) return;
    const url = H.exportMixUrl("https://hushfield.xyz/embed/");
    embedOut.value = `<iframe src="${url}" width="100%" height="240" style="border:0;overflow:hidden" loading="lazy" allow="autoplay" title="${H.state.place.name} - Hushfield"></iframe>`;
  }

  function render(state) {
    const key = state.mix.map((l) => l.id).join(",");
    if (key !== builtKey) {
      builtKey = key;
      buildLevels(state);
    } else {
      for (const l of state.mix) {
        const root = levelsEl.querySelector(`[data-level="${CSS.escape(l.id)}"]`);
        if (root && draggingId !== l.id) root._mixSync?.(Math.round(l.vol * 100));
        const btn = root && root.querySelector("[data-remove-level]");
        if (btn) btn.disabled = state.mix.length <= 1;
      }
    }
    updateBlend(state.mix);
    syncUi(state);
    syncEmbedCode();
    relayout();
  }

  // Remove controls (delegated, survives rebuilds)
  levelsEl.addEventListener("click", (e) => {
    const b = e.target.closest("[data-remove-level]");
    if (!b || b.disabled) return;
    customized = true;
    window.HushTrack?.("mixer_customized", { action: "remove", sound_id: b.dataset.removeLevel });
    H.removeLayer(b.dataset.removeLevel);
  });

  // Dialogs
  qa("[data-open-dialog]").forEach((b) => b.addEventListener("click", () => {
    const d = document.getElementById(b.dataset.openDialog);
    if (d && !d.open) d.showModal();
  }));
  qa("dialog.mix-dialog").forEach((d) => d.addEventListener("click", (e) => { if (e.target === d) d.close(); }));

  qa("[data-sound-choice]").forEach((b) => b.addEventListener("click", () => {
    const id = b.dataset.soundChoice;
    const s = H.state;
    if (s.mix.some((l) => l.id === id)) {
      if (s.mix.length <= 1) return;
      customized = true;
      window.HushTrack?.("mixer_customized", { action: "remove", sound_id: id });
      H.removeLayer(id);
    } else {
      if (s.mix.length >= H.MAX_LAYERS) return;
      customized = true;
      window.HushTrack?.("mixer_customized", { action: "add", sound_id: id });
      H.addLayer(id, 0.5);
    }
  }));

  qa("[data-place-choice]").forEach((b) => b.addEventListener("click", () => {
    customized = false;
    H.play(b.dataset.placeChoice);
    window.HushTrack?.("tool_used", { tool: "custom_mix_preset", place_id: b.dataset.placeChoice });
    document.getElementById("mix-place-dialog")?.close();
  }));

  const copyEmbedBtn = q("[data-copy-embed]");
  if (copyEmbedBtn && embedOut) {
    copyEmbedBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(embedOut.value);
        copyEmbedBtn.textContent = "Embed copied";
        setTimeout(() => (copyEmbedBtn.textContent = "Copy embed code"), 2000);
      } catch {}
      window.HushTrack?.("mix_shared", { place_id: H.state.place.id, method: "embed_code" });
    });
  }

  // Room card: picture blend, Newsreader names, no boxes
  const cardBtn = q("[data-export-card]");
  if (cardBtn) {
    cardBtn.addEventListener("click", async () => {
      const s = H.state;
      const canvas = document.createElement("canvas");
      canvas.width = 1080; canvas.height = 1080;
      const c = canvas.getContext("2d");
      c.fillStyle = "#050c0c";
      c.fillRect(0, 0, 1080, 1080);
      const items = blendItems(s.mix);
      const total = items.reduce((a, it) => a + it.weight, 0) || 1;
      let left = 0;
      for (const it of items) {
        const w = (1080 * it.weight) / total;
        try {
          const img = new Image();
          img.crossOrigin = "anonymous";
          img.src = `/assets/scenes/art-${it.art}.webp`;
          await new Promise((res, rej) => { img.onload = res; img.onerror = rej; });
          const scale = Math.max(w / img.width, 1080 / img.height);
          const dw = img.width * scale, dh = img.height * scale;
          const sx = ((it.x / 100) * (dw - w));
          c.save();
          c.beginPath(); c.rect(left, 0, w, 1080); c.clip();
          c.drawImage(img, left - sx, (1080 - dh) * (it.y / 100), dw, dh);
          c.restore();
        } catch {}
        left += w;
      }
      const grad = c.createLinearGradient(0, 0, 0, 1080);
      grad.addColorStop(0, "rgba(5,12,12,0.35)");
      grad.addColorStop(1, "rgba(5,12,12,0.88)");
      c.fillStyle = grad;
      c.fillRect(0, 0, 1080, 1080);
      try { await document.fonts.load('300 68px Newsreader, Georgia, serif'); } catch {}
      c.fillStyle = "#f6eedd";
      c.shadowColor = "rgba(0,0,0,0.7)";
      c.shadowBlur = 18;
      c.font = "300 66px Newsreader, Georgia, serif";
      let y = 800;
      for (const l of s.mix) {
        const meta = H.getSoundMeta(l.id);
        c.fillText(meta.name, 80, y);
        const nameW = c.measureText(meta.name).width;
        c.fillStyle = "#efd9ae";
        c.font = "500 30px Geist, system-ui, sans-serif";
        c.fillText(String(Math.round(l.vol * 100)), 80 + nameW + 24, y - 28);
        c.fillStyle = "#f6eedd";
        c.font = "300 66px Newsreader, Georgia, serif";
        y += 86;
      }
      c.shadowBlur = 0;
      c.fillStyle = "#aab5af";
      c.font = "500 28px Geist, system-ui, sans-serif";
      c.fillText("hushfield.xyz", 80, 1010);
      const link = document.createElement("a");
      link.download = `hushfield-${s.place.id}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
      window.HushTrack?.("mix_shared", { place_id: s.place.id, method: "room_card_png" });
    });
  }

  let resizeRaf = 0;
  addEventListener("resize", () => {
    cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => {
      if (isPhoneMQ.matches !== phoneWas) {
        phoneWas = isPhoneMQ.matches;
        blendKey = "";
        updateBlend(H.state.mix);
      }
      relayout();
    });
  });
  document.fonts?.ready.then(() => relayout()).catch(() => {});

  document.addEventListener("hush:change", (e) => render(e.detail || H.state));
  // Seed blend key from server markup so the first render only adjusts weights.
  const serverFront = blendLayers.find((el) => el.classList.contains("is-front"));
  if (serverFront) {
    const items = blendItems(H.state.mix);
    blendKey = items.map((it) => `${it.art}:${it.x}`).join("|");
    if (items.map((it) => it.art).join() !== qa(".mix-blend__item", serverFront).map(() => "").join()) {
      // fall through: render() will crossfade if the server blend differs
      const serverArts = qa(".mix-blend__item img", serverFront).map((img) => img.src);
      const matches = items.every((it) => serverArts.some((src) => src.includes(it.art)));
      if (!matches || serverArts.length !== items.length) blendKey = "";
    }
  }
  render(H.state);
})();

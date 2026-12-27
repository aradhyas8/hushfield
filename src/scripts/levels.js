/* Volume levels: name size follows volume (--v), gold number, native range input.
   Drag the name (mouse: down is closer and louder, horizontal on touch via touch-action: pan-y),
   arrow keys, or a screen reader — all write through window.Hush.setVolume. */
(() => {
  const H = window.Hush;
  const clamp = (v) => Math.max(0, Math.min(100, Math.round(v)));

  function write(id, percent) {
    if (!H) return;
    const inMix = H.state?.mix?.some((l) => l.id === id);
    if (inMix) H.setVolume(id, percent / 100);
    else if (H.addLayer) H.addLayer(id, percent / 100);
  }

  document.querySelectorAll("[data-level]").forEach((root) => {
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

    const fromEngine = (state) => {
      const layer = state?.mix?.find((l) => l.id === id);
      if (layer) sync(layer.vol * 100);
    };
    if (H) fromEngine(H.state);
    document.addEventListener("hush:change", (e) => { if (!dragging) fromEngine(e.detail); });

    if (input) {
      input.addEventListener("input", () => {
        sync(+input.value);
        write(id, +input.value);
      });
    }

    if (text) {
      let startX = 0, startY = 0, startVol = 0, touch = false;
      text.addEventListener("pointerdown", (e) => {
        if (e.target.closest("a")) return;
        dragging = true;
        touch = e.pointerType !== "mouse";
        startX = e.clientX; startY = e.clientY;
        startVol = +root.style.getPropertyValue("--v") || +(input?.value || 0);
        try { text.setPointerCapture(e.pointerId); } catch {}
      });
      text.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        const d = touch ? e.clientX - startX : e.clientY - startY;
        const v = clamp(startVol + d * 0.35);
        sync(v);
        if (input) input.value = v;
        write(id, v);
      });
      const end = () => { dragging = false; };
      text.addEventListener("pointerup", end);
      text.addEventListener("pointercancel", end);
    }
  });
})();

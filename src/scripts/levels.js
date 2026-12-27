/* Volume levels: name size follows volume (--v), gold number, native range input.
   Drag the name or its thread (mouse: down is closer and louder, horizontal on touch via touch-action: pan-y),
   arrow keys, or a screen reader — all write through window.Hush.setVolume.
   Dragging follows the pointer exactly; keys and the engine settle softly. */
(() => {
  const H = window.Hush;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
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
    let dragging = false;
    let target = +root.style.getPropertyValue("--v") || +(input?.value || 0);
    let shown = target, raf = 0, last = 0;

    // --v may be fractional so the name grows and shrinks without a jump.
    const paint = () => {
      root.style.setProperty("--v", shown.toFixed(2));
      if (num) num.textContent = Math.round(shown);
    };
    const settle = () => {
      if (reduce) { shown = target; paint(); return; }
      if (!raf) { last = 0; raf = requestAnimationFrame(frame); }
    };
    const frame = (t) => {
      raf = 0;
      const dt = last ? Math.min(64, t - last) : 16;
      last = t;
      shown += (target - shown) * (1 - Math.exp(-dt / 85));
      if (Math.abs(target - shown) < 0.03) { shown = target; paint(); return; }
      paint();
      raf = requestAnimationFrame(frame);
    };
    const set = (percent, exact = false) => {
      target = Math.max(0, Math.min(100, +percent));
      if (exact) { shown = target; paint(); } else settle();
      if (input && document.activeElement !== input && !dragging) input.value = Math.round(target);
    };

    const fromEngine = (state) => {
      const layer = state?.mix?.find((l) => l.id === id);
      if (layer) set(layer.vol * 100);
    };
    if (H) fromEngine(H.state);
    document.addEventListener("hush:change", (e) => { if (!dragging) fromEngine(e.detail); });

    if (input) {
      input.addEventListener("input", () => {
        set(+input.value);
        write(id, +input.value);
      });
    }

    for (const handle of root.querySelectorAll(".level__text, .level__thread")) {
      let startX = 0, startY = 0, startVol = 0, touch = false;
      handle.addEventListener("pointerdown", (e) => {
        if (e.target.closest("a") || (e.pointerType === "mouse" && e.button !== 0)) return;
        dragging = true;
        touch = e.pointerType !== "mouse";
        startX = e.clientX; startY = e.clientY;
        startVol = target;
        root.classList.add("is-dragging");
        try { handle.setPointerCapture(e.pointerId); } catch {}
      });
      handle.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        const d = touch ? e.clientX - startX : e.clientY - startY;
        const v = Math.max(0, Math.min(100, startVol + d * 0.35));
        set(v, true);
        if (input) input.value = Math.round(v);
        write(id, clamp(v));
      });
      const end = () => {
        if (!dragging) return;
        dragging = false;
        root.classList.remove("is-dragging");
        target = Math.round(target);
        settle();
      };
      handle.addEventListener("pointerup", end);
      handle.addEventListener("pointercancel", end);
      handle.addEventListener("lostpointercapture", end);
    }
  });
})();

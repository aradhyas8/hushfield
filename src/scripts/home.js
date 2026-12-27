/* Homepage: the headline's full stop is the drop, and follow-the-rain.
   Following starts only when "Start listening" begins playback; scrolling then
   crossfades (engine H.play) to the place at screen centre, throttled. Choosing
   "Stay here" (or an intent) ends following. Audio never starts without a click. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // --- Line start: exactly at the h1 full stop (mockup computation) ---
  const dot = $("#home-dot");
  const scene = $('[data-scene="home"]');
  function setLineStart() {
    if (!dot || !scene) return;
    const r = dot.getBoundingClientRect();
    if (!r.width) return;
    const fontSize = parseFloat(getComputedStyle(dot).fontSize) || 0;
    for (const svg of scene.querySelectorAll(".scene__line")) {
      const path = svg.querySelector(".scene__line-path");
      const box = svg.getBoundingClientRect();
      if (!path || !box.width || !box.height) continue;
      const vb = svg.viewBox.baseVal;
      const x = ((r.left + r.width * 0.47 - box.left) / box.width) * vb.width;
      const y =
        ((r.top + r.height * 0.5 + fontSize * 0.33 - box.top) / box.height) * vb.height;
      const d = path.getAttribute("d") || "";
      const next =
        vb.width > 1000
          ? d.replace(
              /^M[\d.]+ [\d.]+ C[\d.]+ [\d.]+ [\d.]+ [\d.]+/,
              `M${x.toFixed(1)} ${y.toFixed(1)} C${x.toFixed(1)} ${(y + 130).toFixed(1)} 1004 620`
            )
          : d.replace(
              /^M[\d.]+ [\d.]+ C[\d.]+ [\d.]+ [\d.]+ [\d.]+ [\d.]+ [\d.]+ C[\d.]+ [\d.]+ [\d.]+ [\d.]+ [\d.]+ [\d.]+ C[\d.]+ [\d.]+ [\d.]+ [\d.]+ [\d.]+ [\d.]+/,
              `M${x.toFixed(1)} ${y.toFixed(1)} C${x.toFixed(1)} ${(y + 160).toFixed(1)} 630 800 615 980 C520 1250 380 1420 300 1520 C180 1650 60 1680 44 1750`
            );
      if (next !== d) path.setAttribute("d", next);
    }
  }
  setLineStart();
  if (document.fonts?.ready) document.fonts.ready.then(setLineStart);
  addEventListener("resize", setLineStart, { passive: true });

  // --- Follow the rain ---
  const H = window.Hush;
  if (!H) return;
  let follow = false;
  let lastSwitch = 0;

  const syncStay = () => {
    const s = H.state;
    $$("[data-stay]").forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.stay === s.place.id && (s.playing || s.loading)))
    );
  };
  document.addEventListener("hush:change", (e) => {
    const s = e.detail || H.state;
    if (!s.playing && !s.loading) follow = false;
    syncStay();
  });

  // player-ui.js binds data-toggle-play before this script runs, so by the
  // time this handler fires a press that started playback shows loading/playing.
  $("[data-home-follow]")?.addEventListener("click", () => {
    follow = Boolean(H.state.playing || H.state.loading);
    if (follow) lastSwitch = Date.now();
    syncStay();
  });

  $$("[data-intent]").forEach((b) => b.addEventListener("click", () => { follow = false; }));

  $$("[data-stay]").forEach((b) =>
    b.addEventListener("click", () => {
      follow = false;
      window.HushTrack?.("place_selected", { place_id: b.dataset.stay, source: "stay-here" });
      H.play(b.dataset.stay);
      syncStay();
    })
  );

  function maybeSwitch(id) {
    if (!follow || !id || document.hidden) return;
    const s = H.state;
    if (!s.playing || s.loading || s.capped || s.place.id === id) return;
    const now = Date.now();
    if (now - lastSwitch < 2500) return;
    lastSwitch = now;
    H.play(id);
  }

  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) if (e.isIntersecting) maybeSwitch(e.target.dataset.homePlace);
    },
    { rootMargin: "-42% 0px -42% 0px", threshold: 0 }
  );
  $$("[data-home-place]").forEach((el) => io.observe(el));
  syncStay();
})();

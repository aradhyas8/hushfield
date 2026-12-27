// Sounds in a room as words: press a name to add it, "Remove" to take it out it. Volumes are bound by levels.js.
(() => {
  const H = window.Hush;
  const root = document.querySelector("[data-room-mix]");
  if (!H || !root) return;
  const all = (selector) => [...root.querySelectorAll(selector)];
  const track = (action, id) => window.HushTrack?.("mixer_customized", { action, sound_id: id });

  const sync = () => {
    const { mix, place } = H.state;
    const inMix = (id) => mix.some((layer) => layer.id === id);
    const full = mix.length >= H.MAX_LAYERS;
    all("[data-sound-in]").forEach((el) => {
      el.hidden = !inMix(el.dataset.soundIn);
      el.querySelector("[data-sound-toggle]").disabled = mix.length <= 1;
    });
    all("[data-sound-out]").forEach((el) => {
      el.hidden = inMix(el.dataset.soundOut);
      el.querySelector("[data-sound-toggle]").disabled = full;
    });
    root.querySelector("[data-full]").hidden = !full;
    root.querySelector("[data-count]").textContent = `${mix.length} of ${H.MAX_LAYERS} layers`;
    root.querySelector("[data-mix-place]").textContent = place.name;
  };

  // The pressed button disappears, so keyboard focus moves to what replaced it.
  const moveFocus = (id, added) => {
    const next = added ? `[data-sound-in="${id}"] [data-level-input]` : `[data-sound-out="${id}"] [data-sound-toggle]`;
    (root.querySelector(next) || root.querySelector("[data-sound-in]:not([hidden]) [data-level-input]"))?.focus({ preventScroll: true });
  };

  root.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-sound-toggle]");
    if (!btn) return;
    const id = btn.dataset.soundToggle;
    const added = !H.state.mix.some((layer) => layer.id === id);
    track(added ? "add" : "remove", id);
    if (added) H.addLayer(id);
    else H.removeLayer(id);
    moveFocus(id, added);
  });

  root.addEventListener("change", (e) => {
    if (e.target.matches("[data-level-input]")) track("volume", e.target.dataset.levelInput);
  });

  document.addEventListener("hush:change", sync);
  sync();
})();

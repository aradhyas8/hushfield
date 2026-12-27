/* Sounds index: each name plays that single sound in place (virtual place,
   same as sound-init.js); clicking again pauses. Only one sound plays. */
(() => {
  const H = window.Hush;
  if (!H) return;
  const buttons = [...document.querySelectorAll("[data-sound-play]")];
  if (!buttons.length) return;

  const VOLUME = 0.65;
  const layerFor = (id) => H.getSoundMeta(id).synth || id;

  const isOn = (state) => state.playing || state.loading;

  function sync(state) {
    const current = state.place?.id?.startsWith("sound-") ? state.place.id.slice(6) : null;
    buttons.forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.soundPlay === current && isOn(state)));
    });
  }

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.soundPlay;
      if (H.state.place?.id === `sound-${id}` && isOn(H.state)) {
        H.pause();
        return;
      }
      H.setVirtualPlace(`sound-${id}`, btn.dataset.name, [[layerFor(id), VOLUME]], btn.dataset.art);
      H.play(null, H.state.mix);
    });
  });

  document.addEventListener("hush:change", (e) => sync(e.detail));
  sync(H.state);
})();

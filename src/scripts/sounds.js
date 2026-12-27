/* Sounds index: each name plays that single sound in place (virtual place,
   same as sound-init.js); clicking again pauses. Only one sound plays. */
(() => {
  const H = window.Hush;
  if (!H) return;
  const buttons = [...document.querySelectorAll("[data-sound-play]")];
  if (!buttons.length) return;

  const layerFor = (id) => H.getSoundMeta(id).synth || id;

  function sync(state) {
    const current = state.place?.id?.startsWith("sound-") ? state.place.id.slice(6) : null;
    buttons.forEach((btn) => {
      const on = btn.dataset.soundPlay === current && state.playing;
      btn.setAttribute("aria-pressed", String(on));
      btn.setAttribute("aria-label", `${on ? "Pause" : "Play"} ${btn.dataset.name}`);
      btn.closest("[data-snd]")?.classList.toggle("is-playing", on);
    });
  }

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.soundPlay;
      if (H.state.place?.id === `sound-${id}` && H.state.playing) {
        H.pause();
        return;
      }
      const layers = [[layerFor(id), 0.65]];
      H.setVirtualPlace(`sound-${id}`, btn.dataset.name, layers, btn.dataset.art);
      H.play(null, layers);
    });
  });

  document.addEventListener("hush:change", (e) => sync(e.detail));
  sync(H.state);
})();

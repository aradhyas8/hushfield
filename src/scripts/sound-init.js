(() => {
  const soundId = document.body?.dataset?.defaultSound;
  const H = window.Hush;
  if (!soundId || !H) return;
  const meta = H.getSoundMeta(soundId);
  H.importFromQuery(`?m=${encodeURIComponent(soundId)}:65`);
  const dialLabel = document.querySelector("[data-dial-label]");
  if (dialLabel && meta.name) {
    dialLabel.innerHTML = `<b>${meta.name}</b>Tap to listen`;
  }
  document.querySelectorAll("[data-mix-place]").forEach((el) => {
    if (meta.name) el.textContent = meta.name;
  });
})();

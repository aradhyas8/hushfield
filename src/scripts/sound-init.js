(() => {
  const soundId = document.body?.dataset?.defaultSound;
  const H = window.Hush;
  if (!soundId || !H) return;
  if (location.search.includes("p=") || location.search.includes("m=")) return;
  const meta = H.getSoundMeta(soundId);
  const defaultArt = H.state.place.artId || H.state.place.id;
  H.setVirtualPlace(`sound-${soundId}`, meta.name || soundId, [[soundId, 0.65]], defaultArt);
})();

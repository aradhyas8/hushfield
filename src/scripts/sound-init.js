(() => {
  const soundId = document.body?.dataset?.defaultSound;
  const H = window.Hush;
  if (!soundId || !H) return;
  if (location.search.includes("p=") || location.search.includes("m=")) return;
  const meta = H.getSoundMeta(soundId);
  const layerId = meta.synth || soundId;
  const defaultArt = H.state.place.artId || H.state.place.id;
  H.setVirtualPlace(`sound-${soundId}`, meta.name || soundId, [[layerId, 0.65]], defaultArt);
})();

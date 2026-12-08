(() => {
  const soundId = document.body?.dataset?.defaultSound;
  const H = window.Hush;
  if (!soundId || !H) return;
  const meta = H.getSoundMeta(soundId);
  H.setVirtualPlace(`sound-${soundId}`, meta.name || soundId, [[soundId, 0.65]]);
})();

// Noise Lab: noise profile, warmth filter and time left. The recordings on top are handled by room-mix.js.
(() => {
  const H = window.Hush;
  if (!H || !document.querySelector("[data-noise-lab]")) return;
  const q = (s) => document.querySelector(s);
  const noiseButtons = [...document.querySelectorAll("[data-noise-color]")];
  const isNoise = (layer) => layer.id.startsWith("synth:");

  H.setVirtualPlace("noise-lab", "Noise Lab", [["synth:brown", 0.6]], "below-the-falls");

  const toneSlider = q("[data-tone-slider]");
  const toneVal = q("[data-tone-val]");
  const playLabel = q("[data-lab-play]").closest(".playwrap").querySelector(".play__label");
  const labStatus = q("[data-lab-status]");
  const fmtLeft = (sec) => {
    const s = Math.max(0, Math.ceil(sec));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  };

  const statusText = (s) => {
    const left = `${fmtLeft(s.limit - s.used)} left today`;
    if (s.capped) return "Daily limit reached";
    if (s.loading) return "Loading…";
    if (s.playing) return left;
    return s.used > 0 ? `Paused · ${left}` : "Ready · 30 min today";
  };

  const sync = () => {
    const s = H.state;
    const noise = s.mix.find(isNoise);
    noiseButtons.forEach((b) => {
      const on = b.dataset.noiseColor === noise?.id;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", String(on));
    });
    playLabel.textContent = s.playing ? "Pause" : "Play";
    labStatus.textContent = statusText(s);
  };

  noiseButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const color = btn.dataset.noiseColor;
      const vol = H.state.mix.find(isNoise)?.vol ?? 0.6;
      const recordings = H.state.mix.filter((l) => !isNoise(l));
      H.play(null, [{ id: color, vol }, ...recordings].slice(0, H.MAX_LAYERS));
      window.HushTrack?.("tool_used", { tool: "noise_lab_demo", color });
    });
  });

  const warmth = () => Math.max(0, Math.min(100, Number(toneSlider.value)));
  const updateTone = () => {
    const val = warmth();
    toneSlider.style.setProperty("--v", `${val}%`);
    H.setTone(Math.round(350 * Math.pow(18000 / 350, val / 100)));
    const word = val >= 85 ? "Open" : val >= 55 ? "Balanced" : val >= 25 ? "Warm" : "Deep";
    toneVal.textContent = word;
    toneSlider.setAttribute("aria-valuetext", word);
  };
  toneSlider.addEventListener("input", updateTone);
  toneSlider.addEventListener("change", () => {
    window.HushTrack?.("tool_used", { tool: "noise_lab_tone", warmth: warmth() });
  });
  q("[data-reset]").addEventListener("click", () => {
    toneSlider.value = "100";
    updateTone();
  });

  document.addEventListener("hush:change", sync);
  document.addEventListener("hush:tick", sync);
  updateTone();
  sync();
})();

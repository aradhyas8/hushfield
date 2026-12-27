// Hushfield Interactive Tools: Noise Lab, Watch-Style Focus Timer (5–30m), Room Card & Embed Builder
(() => {
  const H = window.Hush;
  if (!H) return;
  const q = (s, root = document) => root.querySelector(s);
  const qa = (s, root = document) => [...root.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 1. Noise Lab (/noise-generator/)
  const noiseRoot = q("[data-noise-lab]");
  if (noiseRoot) {
    let activeColor = "synth:brown";
    H.setVirtualPlace("noise-lab", "Noise Lab", [[activeColor, 0.6]], "below-the-falls");

    const toneSlider = q("[data-tone-slider]");
    const toneVal = q("[data-tone-val]");
    const labPlayBtn = q("[data-lab-play]");
    const labStatus = q("[data-lab-status]");
    const fmtLabLeft = (sec) => {
      const s = Math.max(0, Math.ceil(sec));
      return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
    };

    const syncLabState = () => {
      const s = H.state;
      const activeSynth = s.mix.find((l) => l.id.startsWith("synth:"));
      if (activeSynth) activeColor = activeSynth.id;

      qa("[data-noise-color]").forEach((b) => {
        const on = Boolean(activeSynth && b.dataset.noiseColor === activeSynth.id);
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-pressed", String(on));
      });

      qa("[data-sound-toggle]").forEach((b) => {
        const on = s.mix.some((l) => l.id === b.dataset.soundToggle);
        b.setAttribute("aria-pressed", String(on));
        const level = q(`[data-sound-level="${b.dataset.soundToggle}"]`);
        if (level) level.hidden = !on;
      });
      const fullEl = q("[data-full]");
      if (fullEl) fullEl.hidden = s.mix.length < H.MAX_LAYERS;

      if (labPlayBtn) {
        const lbl = labPlayBtn.closest(".playwrap")?.querySelector(".play__label");
        const playLabel = s.playing ? "Pause" : "Play";
        if (lbl) lbl.textContent = playLabel;
        labPlayBtn.setAttribute("aria-label", playLabel);
        labPlayBtn.setAttribute("aria-pressed", String(s.playing));
      }
      if (labStatus) {
        const left = s.limit - s.used;
        labStatus.textContent = s.capped
          ? "Daily limit reached"
          : s.loading
            ? "Loading…"
            : s.playing
              ? `${fmtLabLeft(left)} left today`
              : s.used > 0
                ? `Paused · ${fmtLabLeft(left)} left today`
                : "Ready · 30 min today";
      }

      const dialTitle = q("[data-dial-label] b");
      if (dialTitle && activeSynth) {
        dialTitle.textContent = H.getSoundMeta(activeSynth.id).name || "Noise Lab";
      }
    };

    qa("[data-noise-color]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeColor = btn.dataset.noiseColor;
        qa("[data-noise-color]").forEach((b) => {
          b.classList.toggle("is-active", b === btn);
          b.setAttribute("aria-pressed", String(b === btn));
        });
        const currentSynth = H.state.mix.find((l) => l.id.startsWith("synth:"));
        const synthVol = currentSynth ? currentSynth.vol : 0.6;
        const nonSynth = H.state.mix.filter((l) => !l.id.startsWith("synth:"));
        const nextMix = [{ id: activeColor, vol: synthVol }, ...nonSynth].slice(0, H.MAX_LAYERS);
        H.play(null, nextMix);
        window.HushTrack?.("tool_used", { tool: "noise_lab_demo", color: activeColor });
      });
    });

    if (toneSlider) {
      const updateTone = () => {
        const val = Math.max(0, Math.min(100, Number(toneSlider.value)));
        const hz = Math.round(350 * Math.pow(18000 / 350, val / 100));
        toneSlider.style.setProperty("--v", `${val}%`);
        H.setTone(hz);
        if (toneVal) {
          toneVal.textContent =
            val >= 85 ? "Open" : val >= 55 ? "Balanced" : val >= 25 ? "Warm" : "Deep";
        }
      };
      toneSlider.addEventListener("input", updateTone);
      toneSlider.addEventListener("change", () => {
        const val = Math.max(0, Math.min(100, Number(toneSlider.value)));
        window.HushTrack?.("tool_used", { tool: "noise_lab_tone", warmth: val });
      });
      updateTone();

      q("[data-reset]")?.addEventListener("click", () => {
        toneSlider.value = "100";
        updateTone();
      });
    } else {
      q("[data-reset]")?.addEventListener("click", () => H.setTone(18000));
    }

    qa("[data-sound-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.soundToggle;
        if (H.state.mix.some((l) => l.id === id)) {
          window.HushTrack?.("mixer_customized", { action: "remove", sound_id: id });
          H.removeLayer(id);
        } else {
          const level = q(`[data-level="${id}"]`);
          const vol = ((+level?.style.getPropertyValue("--v") || 50) / 100) || 0.5;
          window.HushTrack?.("mixer_customized", { action: "add", sound_id: id });
          H.addLayer(id, vol);
        }
      });
    });

    document.addEventListener("hush:change", syncLabState);
    document.addEventListener("hush:tick", syncLabState);
    syncLabState();
  }

})();

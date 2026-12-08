// Hushfield Interactive Tools: Noise Lab, Focus Timer, Room Card & Embed Builder
(() => {
  const H = window.Hush;
  if (!H) return;
  const q = (s, root = document) => root.querySelector(s);
  const qa = (s, root = document) => [...root.querySelectorAll(s)];

  // 1. Noise Lab (/noise-generator/)
  const noiseRoot = q("[data-noise-lab]");
  if (noiseRoot) {
    let activeColor = "synth:brown";
    H.importFromQuery(`?m=${activeColor}:60`);
    const label = q("[data-dial-label]");
    if (label) label.innerHTML = `<b>Synthesized Brown Noise</b>Tap to listen`;
    qa("[data-mix-place]").forEach((el) => (el.textContent = "Noise Lab"));

    qa("[data-noise-color]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeColor = btn.dataset.noiseColor;
        qa("[data-noise-color]").forEach((b) => b.classList.toggle("is-active", b === btn));
        const nonSynth = H.state.mix.filter((l) => !l.id.startsWith("synth:"));
        const nextMix = [{ id: activeColor, vol: 0.6 }, ...nonSynth].slice(0, H.MAX_LAYERS);
        H.play(null, nextMix);
        if (label) label.innerHTML = `<b>${H.getSoundMeta(activeColor).name}</b>Playing`;
        window.HushTrack?.("tool_used", { tool: "noise_lab", color: activeColor });
      });
    });

    const toneSlider = q("[data-tone-slider]");
    const toneVal = q("[data-tone-val]");
    if (toneSlider) {
      toneSlider.addEventListener("input", () => {
        const hz = Number(toneSlider.value);
        H.setTone(hz);
        if (toneVal) toneVal.textContent = hz >= 16000 ? "Open" : `${hz} Hz`;
      });
    }

    qa("[data-sleep-min]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const min = Number(btn.dataset.sleepMin);
        qa("[data-sleep-min]").forEach((b) => b.classList.toggle("is-active", b === btn));
        H.setSleepTimer(min);
        const status = q("[data-timer-status]");
        if (status) status.textContent = min > 0 ? `Fading out in ${min} minutes.` : "Continuous playback.";
        window.HushTrack?.("tool_used", { tool: "noise_lab_timer", minutes: min });
      });
    });
  }

  // 2. Focus Timer (/focus-timer/)
  const timerRoot = q("[data-focus-timer]");
  if (timerRoot) {
    let workMin = 25;
    let breakMin = 5;
    let mode = "work";
    let remainingSec = workMin * 60;
    let running = false;
    let iv = null;
    let sessions = 0;

    const displayEl = q("[data-timer-display]");
    const modeEl = q("[data-timer-mode]");
    const startBtn = q("[data-timer-start]");
    const resetBtn = q("[data-timer-reset]");
    const countEl = q("[data-timer-sessions]");

    const fmt = (sec) => {
      const m = String(Math.floor(sec / 60)).padStart(2, "0");
      const s = String(sec % 60).padStart(2, "0");
      return `${m}:${s}`;
    };

    const renderTimer = () => {
      if (displayEl) displayEl.textContent = fmt(remainingSec);
      if (modeEl) modeEl.textContent = mode === "work" ? "Focus block" : "Short break";
      if (startBtn) startBtn.textContent = running ? "Pause timer" : "Start focus block";
      if (countEl) countEl.textContent = `${sessions} completed`;
    };

    const playChime = () => {
      try {
        const ac = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = "sine";
        osc.frequency.value = 528;
        g.gain.setValueAtTime(0.001, ac.currentTime);
        g.gain.exponentialRampToValueAtTime(0.12, ac.currentTime + 0.05);
        g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 1.4);
        osc.connect(g).connect(ac.destination);
        osc.start();
        osc.stop(ac.currentTime + 1.5);
      } catch {}
    };

    qa("[data-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [w, b] = btn.dataset.preset.split("/").map(Number);
        workMin = w;
        breakMin = b;
        running = false;
        clearInterval(iv);
        mode = "work";
        remainingSec = workMin * 60;
        qa("[data-preset]").forEach((x) => x.classList.toggle("is-active", x === btn));
        renderTimer();
      });
    });

    if (startBtn) {
      startBtn.addEventListener("click", () => {
        if (running) {
          running = false;
          clearInterval(iv);
          H.pause();
        } else {
          running = true;
          if (!H.state.playing) H.play();
          window.HushTrack?.("tool_used", { tool: "focus_timer", preset: `${workMin}/${breakMin}` });
          iv = setInterval(() => {
            remainingSec -= 1;
            if (remainingSec <= 0) {
              playChime();
              if (mode === "work") {
                sessions += 1;
                mode = "break";
                remainingSec = breakMin * 60;
                H.pause(0.8);
              } else {
                mode = "work";
                remainingSec = workMin * 60;
                H.play();
              }
            }
            renderTimer();
          }, 1000);
        }
        renderTimer();
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        running = false;
        clearInterval(iv);
        mode = "work";
        remainingSec = workMin * 60;
        renderTimer();
      });
    }

    const placeSelect = q("[data-focus-place]");
    if (placeSelect) {
      placeSelect.addEventListener("change", () => {
        H.play(placeSelect.value);
      });
    }

    renderTimer();
  }

  // 3. Shareable Mix & Embed Code (/mix/)
  const embedOut = q("[data-embed-code]");
  const syncEmbedCode = () => {
    if (!embedOut) return;
    const url = H.exportMixUrl("https://hushfield.xyz/embed/");
    embedOut.value = `<iframe src="${url}" width="100%" height="180" style="border:0;border-radius:14px;overflow:hidden" loading="lazy" allow="autoplay" title="${H.state.place.name} — Hushfield"></iframe>`;
  };
  if (embedOut) {
    document.addEventListener("hush:change", syncEmbedCode);
    syncEmbedCode();
  }

  const copyEmbedBtn = q("[data-copy-embed]");
  if (copyEmbedBtn && embedOut) {
    copyEmbedBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(embedOut.value);
        copyEmbedBtn.textContent = "Embed copied";
        setTimeout(() => (copyEmbedBtn.textContent = "Copy embed code"), 2000);
      } catch {}
      window.HushTrack?.("mix_shared", { place_id: H.state.place.id, method: "embed_code" });
    });
  }

  // Room Card PNG Export
  const cardBtn = q("[data-export-card]");
  if (cardBtn) {
    cardBtn.addEventListener("click", async () => {
      const s = H.state;
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 1080;
      const c = canvas.getContext("2d");
      c.fillStyle = "#162026";
      c.fillRect(0, 0, 1080, 1080);

      try {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.src = `/assets/places/${s.place.id}.webp`;
        await new Promise((res, rej) => { img.onload = res; img.onerror = rej; });
        c.globalAlpha = 0.45;
        c.drawImage(img, 0, 0, 1080, 1080);
        c.globalAlpha = 1;
      } catch {}

      const grad = c.createLinearGradient(0, 0, 0, 1080);
      grad.addColorStop(0, "rgba(18, 26, 31, 0.4)");
      grad.addColorStop(1, "rgba(14, 20, 24, 0.92)");
      c.fillStyle = grad;
      c.fillRect(0, 0, 1080, 1080);

      c.fillStyle = "#f2ebe0";
      c.font = "400 68px Georgia, serif";
      c.fillText(s.place.name, 80, 220);

      c.fillStyle = "#c4bcb0";
      c.font = "400 30px system-ui, sans-serif";
      c.fillText("Custom Hushfield Room", 80, 280);

      s.mix.forEach((l, idx) => {
        const y = 440 + idx * 110;
        const meta = H.getSoundMeta(l.id);
        c.fillStyle = "#f2ebe0";
        c.font = "500 32px system-ui, sans-serif";
        c.fillText(meta.name, 80, y);
        c.fillStyle = "rgba(255,255,255,0.14)";
        c.fillRect(80, y + 22, 920, 14);
        c.fillStyle = "#c96f3b";
        c.fillRect(80, y + 22, 920 * l.vol, 14);
      });

      c.fillStyle = "#9aa7ad";
      c.font = "500 28px system-ui, sans-serif";
      c.fillText("hushfield.xyz", 80, 990);

      const link = document.createElement("a");
      link.download = `hushfield-${s.place.id}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
      window.HushTrack?.("mix_shared", { place_id: s.place.id, method: "room_card_png" });
    });
  }
})();

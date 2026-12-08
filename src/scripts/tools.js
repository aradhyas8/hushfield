// Hushfield Interactive Tools: Noise Lab Demo, 5-Min Focus Timer Demo, Room Card & Embed Builder
(() => {
  const H = window.Hush;
  if (!H) return;
  const q = (s, root = document) => root.querySelector(s);
  const qa = (s, root = document) => [...root.querySelectorAll(s)];

  // 1. Noise Lab Demo (/noise-generator/)
  const noiseRoot = q("[data-noise-lab]");
  if (noiseRoot) {
    let activeColor = "synth:brown";
    H.setVirtualPlace("noise-lab", "Noise Lab", [[activeColor, 0.6]]);

    qa("[data-noise-color]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeColor = btn.dataset.noiseColor;
        qa("[data-noise-color]").forEach((b) => b.classList.toggle("is-active", b === btn));
        const nonSynth = H.state.mix.filter((l) => !l.id.startsWith("synth:"));
        const nextMix = [{ id: activeColor, vol: 0.6 }, ...nonSynth].slice(0, H.MAX_LAYERS);
        H.play(null, nextMix);
        window.HushTrack?.("tool_used", { tool: "noise_lab_demo", color: activeColor });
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
  }

  // 2. 5-Minute Focus Timer Demo (/focus-timer/)
  const timerRoot = q("[data-focus-timer]");
  if (timerRoot) {
    const DEMO_SEC = 300;
    let remainingSec = Math.max(0, Math.round(DEMO_SEC - H.state.used));
    let running = false;
    let iv = null;

    const displayEl = q("[data-timer-display]");
    const modeEl = q("[data-timer-mode]");
    const startBtn = q("[data-timer-start]");
    const resetBtn = q("[data-timer-reset]");
    const doneBox = q("[data-focus-demo-done]");

    const fmt = (sec) => {
      const m = String(Math.floor(sec / 60)).padStart(2, "0");
      const s = String(sec % 60).padStart(2, "0");
      return `${m}:${s}`;
    };

    const renderTimer = () => {
      if (displayEl) displayEl.textContent = fmt(remainingSec);
      if (H.state.capped || remainingSec <= 0) {
        if (modeEl) modeEl.textContent = "Demo finished";
        if (startBtn) startBtn.disabled = true;
        if (doneBox) doneBox.hidden = false;
      } else {
        if (modeEl) modeEl.textContent = "5-minute demonstration";
        if (startBtn) {
          startBtn.disabled = false;
          startBtn.textContent = running ? "Pause demo" : "Start 5m demo";
        }
        if (doneBox) doneBox.hidden = true;
      }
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

    if (startBtn) {
      startBtn.addEventListener("click", () => {
        if (H.state.capped) return;
        if (running) {
          running = false;
          clearInterval(iv);
          H.pause();
        } else {
          running = true;
          if (!H.state.playing) H.play();
          window.HushTrack?.("tool_used", { tool: "focus_timer_demo" });
          iv = setInterval(() => {
            remainingSec = Math.max(0, Math.round(DEMO_SEC - H.state.used));
            if (remainingSec <= 0 || H.state.capped) {
              running = false;
              clearInterval(iv);
              playChime();
            }
            renderTimer();
          }, 500);
        }
        renderTimer();
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        running = false;
        clearInterval(iv);
        H.pause();
        remainingSec = Math.max(0, Math.round(DEMO_SEC - H.state.used));
        renderTimer();
      });
    }

    document.addEventListener("hush:capped", () => {
      running = false;
      clearInterval(iv);
      remainingSec = 0;
      renderTimer();
    });

    const placeSelect = q("[data-focus-place]");
    if (placeSelect) {
      placeSelect.addEventListener("change", () => H.play(placeSelect.value));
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
      c.fillText("Hushfield Room Preview", 80, 280);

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

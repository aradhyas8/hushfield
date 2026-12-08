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

      qa("[data-noise-color]").forEach((b) =>
        b.classList.toggle("is-active", Boolean(activeSynth && b.dataset.noiseColor === activeSynth.id))
      );

      if (labPlayBtn) labPlayBtn.textContent = s.playing ? "Pause" : "Play";
      if (labStatus) {
        const left = s.limit - s.used;
        labStatus.textContent = s.capped
          ? "Preview ended"
          : s.loading
            ? "Loading…"
            : s.playing
              ? `${fmtLabLeft(left)} left`
              : s.used > 0
                ? `Paused · ${fmtLabLeft(left)} left`
                : "Ready · 2:30 preview";
      }

      const dialTitle = q("[data-dial-label] b");
      if (dialTitle && activeSynth) {
        dialTitle.textContent = H.getSoundMeta(activeSynth.id).name || "Noise Lab";
      }
    };

    qa("[data-noise-color]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeColor = btn.dataset.noiseColor;
        qa("[data-noise-color]").forEach((b) => b.classList.toggle("is-active", b === btn));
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
      updateTone();

      q("[data-reset]")?.addEventListener("click", () => {
        toneSlider.value = "100";
        updateTone();
      });
    } else {
      q("[data-reset]")?.addEventListener("click", () => H.setTone(18000));
    }

    document.addEventListener("hush:change", syncLabState);
    document.addEventListener("hush:tick", syncLabState);
    syncLabState();
  }

  // 2. Focus Timer (/focus-timer/) — 5–30m Watch-Style Wheel Picker + Central Session Enforcement
  const timerRoot = q("[data-focus-timer]");
  if (timerRoot) {
    const wheel = q("[data-wheel-listbox]");
    const options = wheel ? qa("[role='option']", wheel) : [];
    const ITEM_H = 44;
    let selectedMin = H.state.focusDurationMin || 25;
    let selectedIdx = Math.max(0, options.findIndex((o) => Number(o.dataset.value) === selectedMin));

    const displayEl = q("[data-timer-display]");
    const modeEl = q("[data-timer-mode]");
    const startBtn = q("[data-timer-start]");
    const endBtn = q("[data-timer-end]");
    const doneBox = q("[data-focus-demo-done]");
    const wheelGroup = q("[data-wheel-group]");
    const placeSelect = q("[data-focus-place]");
    const ftRoomEl = q("[data-ft-room]");
    const durPills = qa("[data-dur-pill]");
    const durSteps = qa("[data-dur-step]");

    const fmt = (sec) => {
      const s = Math.max(0, Math.ceil(sec));
      const m = String(Math.floor(s / 60)).padStart(2, "0");
      const r = String(s % 60).padStart(2, "0");
      return `${m}:${r}`;
    };

    const updateWheelVisuals = () => {
      if (!wheel || !options.length) return;
      const exact = wheel.scrollTop / ITEM_H;
      options.forEach((opt, idx) => {
        if (reduce) {
          opt.style.setProperty("--opt-opacity", idx === selectedIdx ? "1" : "0.45");
          return;
        }
        const dist = Math.abs(idx - exact);
        const opacity = Math.max(0.42, 1 - dist * 0.24);
        const scale = Math.max(0.86, 1 - dist * 0.06);
        const tilt = Math.max(-20, Math.min(20, (idx - exact) * -9));
        opt.style.setProperty("--opt-opacity", opacity.toFixed(3));
        opt.style.setProperty("--opt-scale", scale.toFixed(3));
        opt.style.setProperty("--opt-tilt", `${tilt.toFixed(1)}deg`);
      });
    };

    let sessionCompleted = false;
    const renderTimer = () => {
      const s = H.state;
      const active = s.focusActive && s.focusEndAt > Date.now();
      const remainingSec = active ? (s.focusEndAt - Date.now()) / 1000 : selectedMin * 60;

      if (displayEl) displayEl.textContent = fmt(remainingSec);
      if (wheelGroup) wheelGroup.hidden = active;
      if (displayEl) displayEl.hidden = !active;
      if (endBtn) endBtn.hidden = !active;
      if (doneBox) doneBox.hidden = active || !sessionCompleted;
      if (ftRoomEl) ftRoomEl.textContent = s.place.name;

      if (active) {
        if (modeEl) modeEl.textContent = s.playing ? "Focus session active" : "Session paused";
        if (startBtn) startBtn.textContent = s.playing ? "Pause audio" : "Resume audio";
      } else {
        if (modeEl) modeEl.textContent = sessionCompleted ? "Session complete" : "Select duration";
        if (startBtn) startBtn.textContent = sessionCompleted ? `Start ${selectedMin}m again` : `Start ${selectedMin}m session`;
      }
    };

    const commitIndex = (idx, scroll = false) => {
      if (!options.length) return;
      selectedIdx = Math.max(0, Math.min(options.length - 1, idx));
      selectedMin = Number(options[selectedIdx].dataset.value) || 25;
      options.forEach((o, i) => o.setAttribute("aria-selected", String(i === selectedIdx)));
      wheel.setAttribute("aria-activedescendant", options[selectedIdx].id);
      if (scroll) {
        wheel.scrollTo({ top: selectedIdx * ITEM_H, behavior: reduce ? "auto" : "smooth" });
      }
      durPills.forEach((pill) => {
        const isCurrent = Number(pill.dataset.durPill) === selectedMin;
        pill.classList.toggle("is-active", isCurrent);
        pill.setAttribute("aria-pressed", String(isCurrent));
      });
      durSteps.forEach((step) => {
        const dir = Number(step.dataset.durStep);
        step.disabled = dir < 0 ? selectedIdx <= 0 : selectedIdx >= options.length - 1;
      });
      updateWheelVisuals();
      renderTimer();
    };

    durPills.forEach((pill) => {
      pill.addEventListener("click", () => {
        const min = Number(pill.dataset.durPill);
        const idx = options.findIndex((o) => Number(o.dataset.value) === min);
        if (idx >= 0) commitIndex(idx, true);
      });
    });

    durSteps.forEach((step) => {
      step.addEventListener("click", () => {
        commitIndex(selectedIdx + Number(step.dataset.durStep), true);
      });
    });

    if (wheel && options.length) {
      let wheelRaf = null;
      let settleTimer = null;
      let drag = null;
      let moved = false;

      // Initialize wheel position
      wheel.scrollTop = selectedIdx * ITEM_H;
      commitIndex(selectedIdx, false);

      wheel.addEventListener("scroll", () => {
        if (!wheelRaf) {
          wheelRaf = requestAnimationFrame(() => {
            wheelRaf = null;
            updateWheelVisuals();
          });
        }
        clearTimeout(settleTimer);
        settleTimer = setTimeout(() => {
          const settled = Math.round(wheel.scrollTop / ITEM_H);
          if (settled !== selectedIdx) commitIndex(settled, false);
        }, 90);
      });

      wheel.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "touch" || e.button !== 0) return;
        drag = { id: e.pointerId, y0: e.clientY, top0: wheel.scrollTop };
        moved = false;
      });
      wheel.addEventListener("pointermove", (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        const dy = e.clientY - drag.y0;
        if (!moved && Math.abs(dy) > 4) {
          moved = true;
          wheel.classList.add("is-dragging");
          try { wheel.setPointerCapture(e.pointerId); } catch {}
        }
        if (moved) wheel.scrollTop = drag.top0 - dy;
      });
      const endDrag = () => {
        if (!drag) return;
        drag = null;
        wheel.classList.remove("is-dragging");
        if (moved) commitIndex(Math.round(wheel.scrollTop / ITEM_H), true);
      };
      wheel.addEventListener("pointerup", endDrag);
      wheel.addEventListener("pointercancel", endDrag);

      wheel.addEventListener(
        "wheel",
        (e) => {
          if (Math.abs(e.deltaY) >= 40 || e.deltaMode === 1) {
            e.preventDefault();
            commitIndex(selectedIdx + Math.sign(e.deltaY), true);
          }
        },
        { passive: false }
      );

      wheel.addEventListener("click", (e) => {
        if (moved) { moved = false; return; }
        const opt = e.target.closest("[role='option']");
        if (opt) commitIndex(options.indexOf(opt), true);
      });

      wheel.addEventListener("keydown", (e) => {
        if (e.key === "ArrowDown") { e.preventDefault(); commitIndex(selectedIdx + 1, true); }
        else if (e.key === "ArrowUp") { e.preventDefault(); commitIndex(selectedIdx - 1, true); }
        else if (e.key === "Home") { e.preventDefault(); commitIndex(0, true); }
        else if (e.key === "End") { e.preventDefault(); commitIndex(options.length - 1, true); }
      });
    }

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

    const applySoundChoice = (val, autoplay) => {
      if (!val) return;
      if (val.startsWith("place:")) {
        const pid = val.slice(6);
        const placeObj = H.catalog.places.find((p) => p.id === pid);
        if (placeObj) {
          if (autoplay && H.state.focusActive) H.play(pid);
          else H.setVirtualPlace(placeObj.id, placeObj.name, placeObj.layers, placeObj.id);
        }
      } else if (val.startsWith("sound:")) {
        const sid = val.slice(6);
        const meta = H.getSoundMeta(sid);
        if (autoplay && H.state.focusActive) H.play(null, [[sid, 0.65]]);
        else H.setVirtualPlace(`sound-${sid}`, meta.name || sid, [[sid, 0.65]], H.state.place.artId || "empty-office-rain-outside");
      }
    };

    if (placeSelect) {
      placeSelect.addEventListener("change", () => applySoundChoice(placeSelect.value, H.state.focusActive));
    }

    if (startBtn) {
      startBtn.addEventListener("click", () => {
        const s = H.state;
        if (s.focusActive && s.focusEndAt > Date.now()) {
          H.toggle();
        } else {
          sessionCompleted = false;
          H.startFocusSession(selectedMin);
          window.HushTrack?.("tool_used", { tool: "focus_timer_session", minutes: selectedMin });
        }
        renderTimer();
      });
    }

    if (endBtn) {
      endBtn.addEventListener("click", () => {
        H.endFocusSession();
        renderTimer();
      });
    }

    document.addEventListener("hush:tick", renderTimer);
    document.addEventListener("hush:change", renderTimer);
    document.addEventListener("hush:focus-end", () => {
      sessionCompleted = true;
      playChime();
      renderTimer();
    });
    document.addEventListener("hush:focus-required", () => {
      if (!startBtn) return;
      startBtn.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
      startBtn.focus({ preventScroll: true });
      if (!reduce && startBtn.animate) {
        startBtn.animate(
          [
            { transform: "scale(1)", boxShadow: "0 0 0 0 rgba(201,111,59,0.55)" },
            { transform: "scale(1.04)", boxShadow: "0 0 0 10px rgba(201,111,59,0)" },
            { transform: "scale(1)", boxShadow: "0 0 0 0 rgba(201,111,59,0)" }
          ],
          { duration: 650, easing: "ease-out" }
        );
      }
    });

    renderTimer();
  }

  // 3. Shareable Mix, Preset Switcher & Embed Code (/mix/ & /embed/)
  const mixPreset = q("[data-mix-preset]");
  if (mixPreset) {
    mixPreset.addEventListener("change", () => {
      if (mixPreset.value) H.play(mixPreset.value);
    });
    const syncPreset = () => {
      const pid = H.state.place.id;
      if ([...mixPreset.options].some((o) => o.value === pid)) {
        mixPreset.value = pid;
      }
    };
    document.addEventListener("hush:change", syncPreset);
    syncPreset();
  }

  const embedArt = q("[data-embed-art]");
  const syncEmbedArt = () => {
    if (!embedArt) return;
    const artId = H.state.place.artId || H.state.place.id;
    if (artId && artId !== "custom") {
      embedArt.src = `/assets/places/${artId}-sm.webp`;
    }
  };
  if (embedArt) {
    document.addEventListener("hush:change", syncEmbedArt);
    syncEmbedArt();
  }

  const embedOut = q("[data-embed-code]");
  const syncEmbedCode = () => {
    if (!embedOut) return;
    const url = H.exportMixUrl("https://hushfield.xyz/embed/");
    embedOut.value = `<iframe src="${url}" width="100%" height="120" style="border:0;border-radius:14px;overflow:hidden" loading="lazy" allow="autoplay" title="${H.state.place.name} — Hushfield"></iframe>`;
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
        img.src = `/assets/places/${s.place.artId || s.place.id}.webp`;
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

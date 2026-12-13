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
    const labCountdown = q("[data-lab-countdown]");
    let labAnnounced = "";
    const fmtLabLeft = (sec) => {
      const s = Math.max(0, Math.ceil(sec));
      return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
    };

    const profileName = (id) =>
      ({ "synth:brown": "Brown Noise", "synth:pink": "Pink Noise", "synth:white": "White Noise" })[id] || "Noise Lab";
    const rangeValText = (v) => (v <= 0 ? "muted" : `${v} percent`);
    // Mixer layer sliders are rendered by player-ui.js and styled editorially
    // in components.css; keep aria-valuetext in sync so volume is spoken, not seen.
    const enhanceLayers = () => {
      qa("[data-layers] input[type=range]").forEach((inp) => {
        inp.setAttribute("aria-valuetext", rangeValText(Number(inp.value)));
      });
    };

    const syncLabState = () => {
      const s = H.state;
      const activeSynth = s.mix.find((l) => l.id.startsWith("synth:"));
      if (activeSynth) activeColor = activeSynth.id;
      // Name follows the actual mix: the synth colour when present, otherwise
      // the remaining recording layers (e.g. after the synth layer is removed).
      const name = activeSynth
        ? profileName(activeSynth.id)
        : s.mix.length
          ? s.mix.map((l) => H.getSoundMeta(l.id).name || "Noise Lab").join(" · ")
          : "Noise Lab";

      qa("[data-noise-color]").forEach((b) => {
        const on = Boolean(activeSynth && b.dataset.noiseColor === activeSynth.id);
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-pressed", String(on));
      });

      if (labPlayBtn) {
        labPlayBtn.classList.toggle("is-playing", Boolean(s.playing));
        labPlayBtn.setAttribute("aria-pressed", String(Boolean(s.playing)));
        labPlayBtn.setAttribute(
          "aria-label",
          s.capped ? "Daily limit reached" : s.playing ? `Pause ${name}` : `Play ${name}`
        );
      }
      if (labStatus || labCountdown) {
        const left = s.limit - s.used;
        const announce = s.capped
          ? "Daily limit reached"
          : s.loading
            ? `Loading ${name}…`
            : s.playing
              ? `${name} playing`
              : s.used > 0
                ? "Paused"
                : "Ready · 30 min today";
        // Announce only transitions; the per-second countdown sits outside the
        // live region so screen readers are not spammed on every hush:tick.
        if (labStatus && announce !== labAnnounced) {
          labAnnounced = announce;
          labStatus.textContent = announce;
        }
        if (labCountdown) {
          const count = !s.capped && (s.playing || s.used > 0) ? ` · ${fmtLabLeft(left)} left today` : "";
          if (labCountdown.textContent !== count) labCountdown.textContent = count;
        }
      }

      enhanceLayers();
    };

    qa("[data-noise-color]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeColor = btn.dataset.noiseColor;
        qa("[data-noise-color]").forEach((b) => {
          const on = b === btn;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-pressed", String(on));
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
        const label = val >= 85 ? "Open" : val >= 55 ? "Balanced" : val >= 25 ? "Warm" : "Deep";
        if (toneVal) toneVal.textContent = label;
        toneSlider.setAttribute("aria-valuetext", `${val} percent, ${label}`);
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

    noiseRoot.addEventListener("input", (e) => {
      if (e.target instanceof HTMLInputElement && e.target.matches("[data-layers] input[type=range]")) {
        e.target.setAttribute("aria-valuetext", rangeValText(Number(e.target.value)));
      }
    });

    document.addEventListener("hush:change", syncLabState);
    document.addEventListener("hush:tick", syncLabState);
    syncLabState();
  }

  // 2. Focus Timer (/focus-timer/) — 5–30m Watch-Style Studio + Full Lifecycle + Sound Mixing
  const timerRoot = q("[data-focus-timer]");
  if (timerRoot) {
    const wheel = q("[data-wheel-listbox]");
    const watchWrap = q("[data-watch-wrap]");
    const clockWrap = q("[data-clock-wrap]");
    const options = wheel ? qa("[role='option']", wheel) : [];
    const getStopW = () => (options[0]?.offsetWidth || 64);
    let selectedMin = H.state.focusDurationMin || 25;
    let selectedIdx = Math.max(0, options.findIndex((o) => Number(o.dataset.value) === selectedMin));

    const displayEl = q("[data-timer-display]");
    const modeEl = q("[data-timer-mode]");
    const subEl = q("[data-timer-sub]");
    const startBtn = q("[data-timer-start]");
    const startLabelEl = q("[data-timer-start-label]");
    const endBtn = q("[data-timer-end]");
    const doneBox = q("[data-focus-demo-done]");
    const doneLeadEl = q("[data-ft-done-lead]");
    const doneRestartBtn = q("[data-ft-restart]");
    const doneNextRoomEl = q("[data-ft-next-room]");
    const wheelGroup = q("[data-wheel-group]");
    const sessionMeta = q("[data-session-meta]");
    const sessionBlockEl = q("[data-session-block]");
    const sessionRoomEl = q("[data-session-room]");
    const placeSelect = q("[data-focus-place]");
    const quickPlaceBtns = qa("[data-quick-place]");
    const ftRoomEl = q("[data-ft-room]");
    const ftRoomThumb = q("[data-ft-room-thumb]");
    const ftRoomDesc = q("[data-ft-room-desc]");
    const focusToggleBtn = q("[data-focus-mode-toggle]");
    const focusModeLabel = q("[data-focus-mode-label]");
    const modeBtns = qa("[data-timer-mode-btn]");
    const skipBreakBtn = q("[data-timer-skip-break]");
    const ftEmbedOut = q("[data-ft-embed-code]");
    const copyFtEmbedBtn = q("[data-copy-ft-embed]");
    const progCircle = q(".ft-clock__prog");
    const clockHalo = q(".ft-clock__halo");

    const miniLink = q(".mini__info");
    if (miniLink) miniLink.setAttribute("href", "#ft-stage");

    const originalDocTitle = document.title;
    const endTimeFmt = new Intl.DateTimeFormat([], { hour: "numeric", minute: "2-digit" });
    const fmt = (sec) => {
      const s = Math.max(0, Math.ceil(sec));
      const m = String(Math.floor(s / 60)).padStart(2, "0");
      const r = String(s % 60).padStart(2, "0");
      return `${m}:${r}`;
    };
    const fmtEndAt = (msFromNow) => endTimeFmt.format(new Date(Date.now() + Math.max(0, msFromNow)));

    const updateWheelVisuals = () => {
      if (!wheel || !options.length) return;
      const stopW = getStopW();
      const exact = wheel.scrollLeft / stopW;
      options.forEach((opt, idx) => {
        if (reduce) {
          opt.style.setProperty("--opt-opacity", idx === selectedIdx ? "1" : "0.45");
          opt.style.setProperty("--opt-scale", "1");
          return;
        }
        const dist = Math.abs(idx - exact);
        const opacity = Math.max(0.28, 1 - dist * 0.22);
        const scale = Math.max(0.82, 1 - dist * 0.055);
        opt.style.setProperty("--opt-opacity", opacity.toFixed(3));
        opt.style.setProperty("--opt-scale", scale.toFixed(3));
      });
    };

    let sessionCompleted = false;
    let pomodoroSetDone = false;
    let timerMode = H.state.focusMode === "pomodoro" ? "pomodoro" : "single";
    let timerPhase = H.state.focusPhase === "break" ? "break" : "focus";
    let timerCycle = H.state.focusCycle || 1;
    let lastThumbId = "";

    const syncFtEmbedCode = () => {
      if (!ftEmbedOut) return;
      const url = new URL(H.exportMixUrl("https://hushfield.xyz/embed/focus-timer/"));
      url.searchParams.set("d", String(timerMode === "pomodoro" ? 25 : selectedMin));
      ftEmbedOut.value = `<iframe src="${url.toString()}" width="100%" height="220" style="border:0;border-radius:16px" loading="lazy" allow="autoplay" title="${H.state.place.name} — Hushfield Focus Timer"></iframe>`;
    };
    const getSoundDescription = (place) => {
      if (!place) return "";
      if (place.short) return place.short;
      if (place.id?.startsWith("sound-")) {
        const sid = place.id.slice(6);
        return H.getSoundMeta(sid).short || "Individual ambient layer";
      }
      const catPlace = H.catalog.places.find((p) => p.id === place.id);
      return catPlace?.short || "Custom ambient room";
    };

    const renderTimer = () => {
      const s = H.state;
      const active = Boolean(s.focusActive && (s.focusPaused || s.focusEndAt > Date.now()));
      if (active) {
        timerMode = s.focusMode === "pomodoro" ? "pomodoro" : "single";
        timerPhase = timerMode === "pomodoro" && s.focusPhase === "break" ? "break" : "focus";
        timerCycle = s.focusCycle || timerCycle;
      }
      const isPomodoro = timerMode === "pomodoro";
      const isBreak = isPomodoro && timerPhase === "break";
      const paused = Boolean(active && s.focusPaused);
      const running = Boolean(active && !paused);
      const lifecycle = running ? "running" : paused ? "paused" : sessionCompleted ? "completed" : "idle";

      timerRoot.dataset.focusState = lifecycle;
      timerRoot.dataset.focusMode = timerMode;
      timerRoot.dataset.focusPhase = timerPhase;
      document.body.classList.toggle("is-focus-running", lifecycle === "running");
      document.body.classList.toggle("is-focus-paused", lifecycle === "paused");
      document.body.classList.toggle("is-focus-completed", lifecycle === "completed");

      modeBtns.forEach((btn) => {
        const isCur = btn.dataset.timerModeBtn === timerMode;
        btn.classList.toggle("is-active", isCur);
        btn.setAttribute("aria-pressed", String(isCur));
        btn.disabled = active;
      });

      const idleMin = isPomodoro ? (isBreak ? 5 : 25) : selectedMin;
      const blockMin = active ? s.focusDurationMin || idleMin : idleMin;
      const remainingSec = running
        ? Math.max(0, (s.focusEndAt - Date.now()) / 1000)
        : paused
          ? Math.max(0, (s.focusRemainingMs || Math.max(0, s.focusEndAt - Date.now())) / 1000)
          : sessionCompleted
            ? 0
            : idleMin * 60;

      const progRatio =
        running || paused
          ? Math.min(1, Math.max(0, 1 - remainingSec / (blockMin * 60)))
          : sessionCompleted
            ? 1
            : 0;

      if (progCircle) progCircle.style.strokeDashoffset = String(1 - progRatio);
      if (displayEl) displayEl.textContent = fmt(remainingSec);
      if (wheelGroup) wheelGroup.hidden = active || isPomodoro;
      if (sessionMeta) sessionMeta.hidden = !active;
      if (endBtn) endBtn.hidden = !active;
      if (skipBreakBtn) skipBreakBtn.hidden = !(active && isBreak);
      if (doneBox) doneBox.hidden = active || !sessionCompleted;

      if (sessionBlockEl) {
        sessionBlockEl.textContent = isPomodoro
          ? `${isBreak ? "Break" : "Focus"} · Cycle ${timerCycle} of 4`
          : `${blockMin} min block`;
      }
      if (sessionRoomEl) sessionRoomEl.textContent = s.place.name;
      if (ftRoomEl) ftRoomEl.textContent = s.place.name;
      if (ftRoomDesc) ftRoomDesc.textContent = getSoundDescription(s.place);

      const artId = s.place.artId || s.place.id;
      if (ftRoomThumb && artId && artId !== "custom" && artId !== lastThumbId) {
        lastThumbId = artId;
        ftRoomThumb.src = `/assets/places/${artId}-sm.webp`;
      }

      quickPlaceBtns.forEach((btn) => {
        const isCurrent = btn.dataset.quickPlace === s.place.id;
        btn.classList.toggle("is-active", isCurrent);
        btn.setAttribute("aria-pressed", String(isCurrent));
      });

      if (placeSelect) {
        const targetVal = s.place.id?.startsWith("sound-")
          ? `sound:${s.place.id.slice(6)}`
          : `place:${s.place.id}`;
        if ([...placeSelect.options].some((o) => o.value === targetVal) && placeSelect.value !== targetVal) {
          placeSelect.value = targetVal;
        }
      }

      if (lifecycle === "running") {
        if (modeEl) {
          modeEl.textContent = isBreak
            ? "Break · 5 min"
            : isPomodoro
              ? s.loading
                ? "Opening room…"
                : `Focus · Cycle ${timerCycle} of 4`
              : s.loading
                ? "Opening room…"
                : "Focusing";
        }
        if (subEl) {
          subEl.textContent = isBreak
            ? `Cycle ${timerCycle} of 4 · Quiet rest · ends ${fmtEndAt(remainingSec * 1000)}`
            : `Ends at ${fmtEndAt(remainingSec * 1000)}`;
        }
        if (startLabelEl) startLabelEl.textContent = "Pause";
        if (startBtn) startBtn.setAttribute("aria-label", isBreak ? "Pause break" : "Pause focus session");
        document.title = `${fmt(remainingSec)} · ${isBreak ? "Break" : "Focus Timer"} · Hushfield`;
      } else if (lifecycle === "paused") {
        if (modeEl) modeEl.textContent = isPomodoro ? `Paused · Cycle ${timerCycle}/4` : "Paused";
        if (subEl) subEl.textContent = isBreak ? "5 min break · paused" : `${blockMin} min block · paused`;
        if (startLabelEl) startLabelEl.textContent = "Resume";
        if (startBtn) startBtn.setAttribute("aria-label", isBreak ? "Resume break" : "Resume focus session");
        document.title = `Paused ${fmt(remainingSec)} · Focus Timer · Hushfield`;
      } else if (lifecycle === "completed") {
        if (modeEl) modeEl.textContent = isPomodoro && pomodoroSetDone ? "4 cycles complete" : "Session complete";
        if (subEl) subEl.textContent = isPomodoro && pomodoroSetDone ? "Pomodoro set finished" : `${blockMin} min focused`;
        if (startLabelEl) startLabelEl.textContent = isPomodoro && pomodoroSetDone ? "Start new set" : `Start ${selectedMin}m again`;
        if (startBtn) startBtn.setAttribute("aria-label", isPomodoro && pomodoroSetDone ? "Start new Pomodoro set" : `Start ${selectedMin} minute session again`);
        if (doneLeadEl) {
          doneLeadEl.textContent = isPomodoro && pomodoroSetDone
            ? "Four Pomodoro cycles complete. Take a longer rest."
            : `${blockMin} min focus block complete. Take a breath before your next block.`;
        }
        if (doneNextRoomEl) {
          const pid = s.place?.id || "";
          const catPlace = H.catalog.places.find((p) => p.id === pid);
          if (pid === "fireside-rain-on-the-glass") {
            doneNextRoomEl.href = "/for/sleep/";
            doneNextRoomEl.textContent = "Explore Sleep Sounds →";
          } else if (catPlace?.intent === "sleep" || catPlace?.intent === "relax") {
            doneNextRoomEl.href = "/for/focus/";
            doneNextRoomEl.textContent = "Explore Focus Places →";
          } else {
            doneNextRoomEl.href = "/places/fireside-rain-on-the-glass/";
            doneNextRoomEl.textContent = "Wind down in Fireside, Rain on the Glass →";
          }
        }
        document.title = originalDocTitle;
      } else if (isPomodoro) {
        if (modeEl) modeEl.textContent = "Focus · 25 min";
        if (subEl) subEl.textContent = timerCycle > 1 ? `Cycle ${timerCycle} of 4 · Ready` : "Cycle 1 of 4 · 5m break next";
        if (startLabelEl) startLabelEl.textContent = timerCycle > 1 ? "Resume focus" : "Start Focus (25m)";
        if (startBtn) startBtn.setAttribute("aria-label", `Start Pomodoro focus cycle ${timerCycle} of 4`);
        document.title = originalDocTitle;
      } else {
        if (modeEl) modeEl.textContent = `Ready · ${selectedMin} min`;
        if (subEl) subEl.textContent = `Ends ~${fmtEndAt(selectedMin * 60000)} · fades at 0:00`;
        if (startLabelEl) startLabelEl.textContent = `Start ${selectedMin}m session`;
        if (startBtn) startBtn.setAttribute("aria-label", `Start ${selectedMin} minute focus session`);
        document.title = originalDocTitle;
      }
    };

    let programmaticScrollUntil = 0;
    let userMovedWheel = false;
    const setSelectedIndex = (idx) => {
      if (!options.length) return;
      const clamped = Math.max(0, Math.min(options.length - 1, idx));
      if (clamped === selectedIdx && options[clamped].getAttribute("aria-selected") === "true") return;
      selectedIdx = clamped;
      selectedMin = Number(options[selectedIdx].dataset.value) || 25;
      if (sessionCompleted && !H.state.focusActive) sessionCompleted = false;
      options.forEach((o, i) => o.setAttribute("aria-selected", String(i === selectedIdx)));
      wheel.setAttribute("aria-activedescendant", options[selectedIdx].id);
      syncFtEmbedCode();
      renderTimer();
    };

    const commitIndex = (idx, scroll = false, instant = false) => {
      if (!options.length) return;
      const clamped = Math.max(0, Math.min(options.length - 1, idx));
      setSelectedIndex(clamped);
      if (scroll) {
        const useAuto = reduce || instant;
        programmaticScrollUntil = performance.now() + (useAuto ? 260 : 420);
        if (useAuto) {
          wheel.scrollLeft = clamped * getStopW();
        } else {
          wheel.scrollTo({
            left: clamped * getStopW(),
            behavior: "smooth"
          });
        }
      }
      updateWheelVisuals();
    };

    modeBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        if (H.state.focusActive) return;
        const nextMode = btn.dataset.timerModeBtn === "pomodoro" ? "pomodoro" : "single";
        if (nextMode === timerMode) return;
        timerMode = nextMode;
        timerPhase = "focus";
        timerCycle = 1;
        sessionCompleted = false;
        pomodoroSetDone = false;
        H.setFocusMode(timerMode);
        if (timerMode === "pomodoro") {
          const idx25 = options.findIndex((o) => Number(o.dataset.value) === 25);
          if (idx25 >= 0) commitIndex(idx25, true, true);
        } else {
          syncFtEmbedCode();
          renderTimer();
        }
      });
    });

    if (wheel && options.length) {
      let wheelRaf = null;
      let settleTimer = null;
      let momentumRaf = null;
      let drag = null;
      let moved = false;

      const cancelMomentum = () => {
        if (momentumRaf) {
          cancelAnimationFrame(momentumRaf);
          momentumRaf = null;
        }
        wheel.classList.remove("is-momentum");
      };

      const snapToNearest = () => {
        const stopW = getStopW();
        const targetIdx = Math.max(0, Math.min(options.length - 1, Math.round(wheel.scrollLeft / stopW)));
        if (reduce) {
          commitIndex(targetIdx, true, true);
          return;
        }
        const targetLeft = targetIdx * stopW;
        cancelMomentum();
        wheel.classList.add("is-momentum");
        let lastT = performance.now();
        const step = (now) => {
          const dt = Math.min(0.05, (now - lastT) / 1000);
          lastT = now;
          const diff = targetLeft - wheel.scrollLeft;
          if (Math.abs(diff) < 0.6) {
            wheel.scrollLeft = targetLeft;
            wheel.classList.remove("is-momentum");
            momentumRaf = null;
            commitIndex(targetIdx, false);
            return;
          }
          wheel.scrollLeft += diff * Math.min(1, dt * 14);
          setSelectedIndex(Math.round(wheel.scrollLeft / stopW));
          updateWheelVisuals();
          momentumRaf = requestAnimationFrame(step);
        };
        momentumRaf = requestAnimationFrame(step);
      };

      const startMomentum = (initialVx) => {
        cancelMomentum();
        if (reduce || Math.abs(initialVx) <= 60) {
          snapToNearest();
          return;
        }
        wheel.classList.add("is-momentum");
        let v = Math.max(-2200, Math.min(2200, initialVx));
        let lastT = performance.now();
        const maxScroll = (options.length - 1) * getStopW();
        const step = (now) => {
          const dt = Math.min(0.05, (now - lastT) / 1000);
          lastT = now;
          v *= Math.exp(-dt / 0.28);
          const next = wheel.scrollLeft + v * dt;
          if (next <= 0 || next >= maxScroll) {
            wheel.scrollLeft = Math.max(0, Math.min(maxScroll, next));
            momentumRaf = null;
            snapToNearest();
            return;
          }
          wheel.scrollLeft = next;
          setSelectedIndex(Math.round(next / getStopW()));
          updateWheelVisuals();
          if (Math.abs(v) < 32) {
            momentumRaf = null;
            snapToNearest();
            return;
          }
          momentumRaf = requestAnimationFrame(step);
        };
        momentumRaf = requestAnimationFrame(step);
      };

      commitIndex(selectedIdx, true, true);

      const syncInitialPosition = () => {
        if (!userMovedWheel && !H.state.focusActive && wheel) {
          programmaticScrollUntil = performance.now() + 260;
          wheel.scrollLeft = selectedIdx * getStopW();
          updateWheelVisuals();
        }
      };
      document.fonts?.ready?.then(syncInitialPosition);
      addEventListener("load", syncInitialPosition);

      wheel.addEventListener("scroll", () => {
        if (!wheelRaf) {
          wheelRaf = requestAnimationFrame(() => {
            wheelRaf = null;
            if (!momentumRaf) {
              setSelectedIndex(Math.round(wheel.scrollLeft / getStopW()));
            }
            updateWheelVisuals();
          });
        }
        clearTimeout(settleTimer);
        settleTimer = setTimeout(() => {
          if (drag || momentumRaf || performance.now() < programmaticScrollUntil) return;
          const settled = Math.max(0, Math.min(options.length - 1, Math.round(wheel.scrollLeft / getStopW())));
          commitIndex(settled, true, reduce);
        }, 120);
      });

      wheel.addEventListener("touchstart", () => {
        userMovedWheel = true;
        programmaticScrollUntil = 0;
        cancelMomentum();
      }, { passive: true });

      wheel.addEventListener("pointerdown", (e) => {
        userMovedWheel = true;
        programmaticScrollUntil = 0;
        cancelMomentum();
        if (e.pointerType === "touch" || e.button !== 0) return;
        drag = {
          id: e.pointerId,
          x0: e.clientX,
          left0: wheel.scrollLeft,
          lastX: e.clientX,
          lastT: performance.now(),
          vx: 0
        };
        moved = false;
      });
      wheel.addEventListener("pointermove", (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        const now = performance.now();
        const dt = Math.max(0.001, (now - drag.lastT) / 1000);
        const instVx = -((e.clientX - drag.lastX) / dt);
        drag.vx = instVx * 0.65 + drag.vx * 0.35;
        drag.lastX = e.clientX;
        drag.lastT = now;

        const dx = e.clientX - drag.x0;
        if (!moved && Math.abs(dx) > 4) {
          moved = true;
          wheel.classList.add("is-dragging");
          try { wheel.setPointerCapture(e.pointerId); } catch {}
        }
        if (moved) {
          wheel.scrollLeft = drag.left0 - dx;
          setSelectedIndex(Math.round(wheel.scrollLeft / getStopW()));
          updateWheelVisuals();
        }
      });
      const endDrag = () => {
        if (!drag) return;
        const releaseVx = performance.now() - drag.lastT < 90 ? drag.vx : 0;
        drag = null;
        wheel.classList.remove("is-dragging");
        if (moved) startMomentum(releaseVx);
      };
      wheel.addEventListener("pointerup", endDrag);
      wheel.addEventListener("pointercancel", endDrag);

      const handleWheelStep = (e) => {
        if (H.state.focusActive) return;
        const raw = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        if (!raw) return;
        e.preventDefault();
        cancelMomentum();
        if (e.deltaMode === 1) {
          commitIndex(selectedIdx + Math.sign(raw), true);
        } else {
          wheel.scrollLeft += raw * 0.9;
          setSelectedIndex(Math.round(wheel.scrollLeft / getStopW()));
          updateWheelVisuals();
        }
      };
      (watchWrap || wheel).addEventListener("wheel", handleWheelStep, { passive: false });
      clockWrap?.addEventListener("wheel", handleWheelStep, { passive: false });

      wheel.addEventListener("click", (e) => {
        if (moved) { moved = false; return; }
        const opt = e.target.closest("[role='option']");
        if (opt) commitIndex(options.indexOf(opt), true);
      });

      wheel.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowDown") {
          e.preventDefault();
          commitIndex(selectedIdx + 1, true, true);
        } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
          e.preventDefault();
          commitIndex(selectedIdx - 1, true, true);
        } else if (e.key === "PageDown") {
          e.preventDefault();
          commitIndex(selectedIdx + 5, true, true);
        } else if (e.key === "PageUp") {
          e.preventDefault();
          commitIndex(selectedIdx - 5, true, true);
        } else if (e.key === "Home") {
          e.preventDefault();
          commitIndex(0, true, true);
        } else if (e.key === "End") {
          e.preventDefault();
          commitIndex(options.length - 1, true, true);
        }
      });

      addEventListener("resize", () => {
        if (!H.state.focusActive) {
          wheel.scrollLeft = selectedIdx * getStopW();
          updateWheelVisuals();
        }
      });
    }

    const playChime = () => {
      if (typeof H.playChime === "function") {
        H.playChime();
        return;
      }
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
        osc.onended = () => ac.close();
        ac.resume?.();
        osc.start();
        osc.stop(ac.currentTime + 1.5);
      } catch {}
    };

    const applySoundChoice = (val, autoplay, userTriggered = false) => {
      if (!val) return;
      if (val.startsWith("place:")) {
        const pid = val.slice(6);
        const placeObj = H.catalog.places.find((p) => p.id === pid);
        if (placeObj) {
          if (autoplay) H.play(pid);
          else H.setVirtualPlace(placeObj.id, placeObj.name, placeObj.layers, placeObj.id);
        }
      } else if (val.startsWith("sound:")) {
        const sid = val.slice(6);
        const meta = H.getSoundMeta(sid);
        const layerId = meta.synth || sid;
        const matched = H.catalog.places.find((pl) => pl.layers.some(([lid]) => lid === sid));
        const artId = matched ? matched.id : "empty-office-rain-outside";
        H.setVirtualPlace(`sound-${sid}`, meta.name || sid, [[layerId, 0.65]], artId);
        if (autoplay) H.play(null, [[layerId, 0.65]]);
      }
      if (userTriggered) {
        window.HushTrack?.("focus_room_changed", { target: val });
      }
    };

    if (placeSelect) {
      placeSelect.addEventListener("change", () => {
        const livePlay = H.state.focusActive && !H.state.focusPaused;
        applySoundChoice(placeSelect.value, livePlay, true);
      });
    }

    quickPlaceBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const livePlay = H.state.focusActive && !H.state.focusPaused;
        applySoundChoice(`place:${btn.dataset.quickPlace}`, livePlay, true);
      });
    });

    if (startBtn) {
      startBtn.addEventListener("click", () => {
        const s = H.state;
        const active = s.focusActive && (s.focusPaused || s.focusEndAt > Date.now());
        if (active) {
          if (s.focusPaused || (!s.playing && timerPhase !== "break")) H.resumeFocusSession();
          else H.pauseFocusSession();
        } else {
          if (pomodoroSetDone) {
            timerCycle = 1;
            pomodoroSetDone = false;
          }
          sessionCompleted = false;
          timerPhase = "focus";
          const mins = timerMode === "pomodoro" ? 25 : selectedMin;
          H.startFocusSession(mins, { mode: timerMode, cycle: timerCycle });
          window.HushTrack?.("tool_used", { tool: "focus_timer_session", minutes: mins, mode: timerMode });
        }
        renderTimer();
      });
    }

    if (skipBreakBtn) {
      skipBreakBtn.addEventListener("click", () => {
        H.endFocusSession();
        if (timerCycle < 4) {
          timerCycle += 1;
          timerPhase = "focus";
          sessionCompleted = false;
        } else {
          timerCycle = 1;
          timerPhase = "focus";
          sessionCompleted = true;
          pomodoroSetDone = true;
        }
        renderTimer();
      });
    }

    if (doneRestartBtn) {
      doneRestartBtn.addEventListener("click", () => {
        startBtn?.click();
      });
    }

    if (endBtn) {
      endBtn.addEventListener("click", () => {
        sessionCompleted = false;
        pomodoroSetDone = false;
        timerPhase = "focus";
        timerCycle = 1;
        H.endFocusSession();
        requestAnimationFrame(() => {
          if (wheel) wheel.scrollLeft = selectedIdx * getStopW();
          updateWheelVisuals();
        });
        renderTimer();
      });
    }

    const setFocusMode = (on) => {
      const was = document.body.classList.contains("is-focus-mode");
      document.body.classList.toggle("is-focus-mode", on);
      if (focusToggleBtn) focusToggleBtn.setAttribute("aria-pressed", String(on));
      if (focusModeLabel) focusModeLabel.textContent = on ? "Exit focus" : "Focus view";
      if (was !== Boolean(on)) {
        window.HushTrack?.("focus_view_toggled", { active: Boolean(on) });
      }
    };

    if (focusToggleBtn) {
      focusToggleBtn.addEventListener("click", () => {
        setFocusMode(!document.body.classList.contains("is-focus-mode"));
      });
    }

    document.addEventListener("keydown", (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = e.target?.tagName;
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;

      if (e.code === "Space") {
        if (tag === "BUTTON" || tag === "A" || tag === "SUMMARY" || e.target?.closest("[role='listbox']")) return;
        e.preventDefault();
        startBtn?.click();
      } else if (e.code === "KeyR" && H.state.focusActive) {
        e.preventDefault();
        endBtn?.click();
      } else if (e.code === "KeyF") {
        e.preventDefault();
        setFocusMode(!document.body.classList.contains("is-focus-mode"));
      } else if (e.key === "Escape" && document.body.classList.contains("is-focus-mode")) {
        const navMenu = q("details.nav-menu");
        if (!navMenu?.open) setFocusMode(false);
      }
    });

    let clockHaloRaf = null;
    const syncClockHalo = () => {
      if (clockHalo && H.state.playing && !document.hidden && !reduce) {
        if (!clockHaloRaf) {
          const step = () => {
            if (!H.state.playing || document.hidden || reduce) {
              clockHaloRaf = null;
              return;
            }
            const l = H.level();
            clockHalo.style.transform = `scale(${1 + l * 0.14})`;
            clockHalo.style.opacity = String(0.28 + l * 0.55);
            clockHaloRaf = requestAnimationFrame(step);
          };
          clockHaloRaf = requestAnimationFrame(step);
        }
      } else {
        if (clockHaloRaf) {
          cancelAnimationFrame(clockHaloRaf);
          clockHaloRaf = null;
        }
        if (clockHalo) {
          clockHalo.style.transform = "scale(1)";
          clockHalo.style.opacity = "";
        }
      }
    };
    document.addEventListener("visibilitychange", syncClockHalo);

    document.addEventListener("hush:tick", renderTimer);
    document.addEventListener("hush:change", () => {
      renderTimer();
      syncClockHalo();
      syncFtEmbedCode();
    });
    document.addEventListener("hush:focus-end", (e) => {
      playChime();
      const d = e.detail || {};
      if (timerMode === "pomodoro") {
        if (d.focusPhase === "focus") {
          timerPhase = "break";
          sessionCompleted = false;
          H.startBreakSession(5, timerCycle);
        } else {
          if (timerCycle < 4) {
            timerCycle += 1;
            timerPhase = "focus";
            sessionCompleted = false;
          } else {
            timerCycle = 1;
            timerPhase = "focus";
            sessionCompleted = true;
            pomodoroSetDone = true;
          }
        }
      } else {
        sessionCompleted = true;
      }
      renderTimer();
      syncClockHalo();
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

    if (copyFtEmbedBtn && ftEmbedOut) {
      copyFtEmbedBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(ftEmbedOut.value);
          copyFtEmbedBtn.textContent = "Embed copied";
          setTimeout(() => (copyFtEmbedBtn.textContent = "Copy embed code"), 2000);
        } catch {}
        window.HushTrack?.("mix_shared", { place_id: H.state.place.id, method: "focus_timer_embed" });
      });
    }

    syncFtEmbedCode();
    renderTimer();
    syncClockHalo();
  }

  // 2b. Embeddable Focus Timer (/embed/focus-timer/)
  const embedFtRoot = q("[data-embed-focus-timer]");
  if (embedFtRoot) {
    const params = new URLSearchParams(location.search);
    const rawDur = Number(params.get("d"));
    const embedMin = Number.isFinite(rawDur) && rawDur > 0 ? Math.max(5, Math.min(30, Math.round(rawDur))) : 25;

    const dispEl = q("[data-embed-ft-display]", embedFtRoot);
    const statusEl = q("[data-embed-ft-status]", embedFtRoot);
    const startBtn = q("[data-embed-ft-start]", embedFtRoot);
    const resetBtn = q("[data-embed-ft-reset]", embedFtRoot);
    const muteBtn = q("[data-embed-ft-mute]", embedFtRoot);

    let embedCompleted = false;
    const fmtEmbed = (sec) => {
      const s = Math.max(0, Math.ceil(sec));
      return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
    };

    const playEmbedChime = () => {
      if (typeof H.playChime === "function") {
        H.playChime();
        return;
      }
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
        osc.onended = () => ac.close();
        ac.resume?.();
        osc.start();
        osc.stop(ac.currentTime + 1.5);
      } catch {}
    };

    const renderEmbedFt = () => {
      const s = H.state;
      const active = Boolean(s.focusActive && (s.focusPaused || s.focusEndAt > Date.now()));
      const paused = Boolean(active && s.focusPaused);
      const running = Boolean(active && !paused);
      const lifecycle = running ? "running" : paused ? "paused" : embedCompleted ? "completed" : "idle";
      embedFtRoot.dataset.focusState = lifecycle;

      const remSec = running
        ? Math.max(0, (s.focusEndAt - Date.now()) / 1000)
        : paused
          ? Math.max(0, (s.focusRemainingMs || Math.max(0, s.focusEndAt - Date.now())) / 1000)
          : embedCompleted
            ? 0
            : embedMin * 60;

      if (dispEl) dispEl.textContent = fmtEmbed(remSec);
      if (resetBtn) resetBtn.hidden = !active;
      if (muteBtn) {
        muteBtn.setAttribute("aria-pressed", String(Boolean(s.muted)));
        muteBtn.textContent = s.muted ? "Muted" : "Audio on";
      }
      if (startBtn) {
        startBtn.textContent = running ? "Pause" : paused ? "Resume" : embedCompleted ? "Start again" : "Start";
      }
      if (statusEl) {
        statusEl.textContent = running
          ? s.loading
            ? "Opening room…"
            : `Focusing · ${s.muted ? "Muted" : "Audio on"}`
          : paused
            ? "Paused"
            : embedCompleted
              ? "Session complete"
              : `Ready · ${embedMin}m`;
      }
    };

    startBtn?.addEventListener("click", () => {
      const s = H.state;
      const active = s.focusActive && (s.focusPaused || s.focusEndAt > Date.now());
      if (active) {
        if (s.focusPaused || !s.playing) H.resumeFocusSession();
        else H.pauseFocusSession();
      } else {
        embedCompleted = false;
        H.startFocusSession(embedMin);
        window.HushTrack?.("tool_used", { tool: "embed_focus_timer", minutes: embedMin });
      }
      renderEmbedFt();
    });

    resetBtn?.addEventListener("click", () => {
      embedCompleted = false;
      H.endFocusSession();
      renderEmbedFt();
    });

    muteBtn?.addEventListener("click", () => {
      H.setMuted(!H.state.muted);
      renderEmbedFt();
    });

    document.addEventListener("hush:tick", renderEmbedFt);
    document.addEventListener("hush:change", renderEmbedFt);
    document.addEventListener("hush:focus-end", () => {
      embedCompleted = true;
      playEmbedChime();
      renderEmbedFt();
    });

    renderEmbedFt();
  }

  // 3. Shareable Mix, Preset Switcher & Embed Code (/mix/ & /embed/)
  const mixPreset = q("[data-mix-preset]");
  if (mixPreset) {
    mixPreset.addEventListener("change", () => {
      if (mixPreset.value) {
        H.play(mixPreset.value);
        window.HushTrack?.("tool_used", { tool: "custom_mix_preset", place_id: mixPreset.value });
      }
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
    embedOut.value = `<iframe src="${url}" width="100%" height="140" style="border:0;border-radius:14px;overflow:hidden" loading="lazy" allow="autoplay" title="${H.state.place.name} - Hushfield"></iframe>`;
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

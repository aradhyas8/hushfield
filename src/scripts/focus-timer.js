// Hushfield Interactive Tools: Noise Lab, Watch-Style Focus Timer (5–30m), Room Card & Embed Builder
(() => {
  const H = window.Hush;
  if (!H) return;
  const q = (s, root = document) => root.querySelector(s);
  const qa = (s, root = document) => [...root.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clampMin = (v) => Math.max(5, Math.min(30, Math.round(Number(v) || 25)));
  const esc = (s) =>
    String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  const fmt = (sec) => {
    const s = Math.max(0, Math.ceil(sec));
    const m = String(Math.floor(s / 60)).padStart(2, "0");
    const r = String(s % 60).padStart(2, "0");
    return `${m}:${r}`;
  };

  let ART_Y = {};
  try {
    ART_Y = JSON.parse(q("[data-ft-art-y]")?.textContent || "{}");
  } catch {}

  // Crossfading place art (two stacked pictures, object-position from ART_Y).
  function setupArt(root) {
    const a = root && q("[data-ft-art-a]", root);
    const b = root && q("[data-ft-art-b]", root);
    if (!a || !b) return () => {};
    let current = "";
    let front = a;
    let back = b;
    return (artId) => {
      if (!artId || artId === current || artId === "custom") return;
      current = artId;
      const y = ART_Y[artId] ?? 50;
      const src = `/assets/scenes/art-${artId}.webp`;
      const show = () => {
        back.src = src;
        back.style.objectPosition = `50% ${y}%`;
        back.classList.add("is-on");
        front.classList.remove("is-on");
        const t = front;
        front = back;
        back = t;
      };
      const pre = new Image();
      pre.onload = show;
      pre.onerror = show;
      pre.src = src;
    };
  }

  // The drop column: a real range input (5–30, step 1) rotated along the line.
  // The drop is its thumb; --drop-p moves it (30 min at the top, 0 at the floor).
  function bindDropSlider({ zone, slider, enabled, onChange }) {
    if (!zone || !slider) return { setDrop: () => {}, sync: () => {} };
    const applyTrack = () => zone.style.setProperty("--track", `${zone.clientHeight}px`);
    applyTrack();
    if (window.ResizeObserver) new ResizeObserver(applyTrack).observe(zone);
    addEventListener("resize", applyTrack);

    const setDrop = (minutes) => {
      const m = Math.max(0, Math.min(30, Number(minutes) || 0));
      zone.style.setProperty("--drop-p", String(1 - m / 30));
    };
    const sync = (m) => {
      slider.value = String(m);
      slider.setAttribute("aria-valuetext", `${m} minutes`);
    };
    const commit = (m) => {
      const next = clampMin(m);
      sync(next);
      onChange(next);
    };

    slider.addEventListener("input", () => {
      slider.setAttribute("aria-valuetext", `${slider.value} minutes`);
      onChange(Number(slider.value));
    });
    slider.addEventListener("keydown", (e) => {
      if (!enabled()) return;
      const cur = Number(slider.value);
      let next = null;
      if (e.key === "ArrowUp" || e.key === "ArrowRight") next = cur + 1;
      else if (e.key === "ArrowDown" || e.key === "ArrowLeft") next = cur - 1;
      else if (e.key === "PageUp") next = cur + 5;
      else if (e.key === "PageDown") next = cur - 5;
      else if (e.key === "Home") next = 5;
      else if (e.key === "End") next = 30;
      if (next === null) return;
      e.preventDefault();
      commit(next);
    });

    let dragId = null;
    const fromPointer = (e) => {
      const rect = zone.getBoundingClientRect();
      if (!rect.height) return;
      const ratio = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      commit(30 - ratio * 30);
    };
    zone.addEventListener("pointerdown", (e) => {
      if (!enabled() || (e.pointerType === "mouse" && e.button !== 0)) return;
      dragId = e.pointerId;
      try {
        zone.setPointerCapture(e.pointerId);
      } catch {}
      fromPointer(e);
      e.preventDefault();
    });
    zone.addEventListener("pointermove", (e) => {
      if (dragId === e.pointerId) fromPointer(e);
    });
    const endDrag = (e) => {
      if (dragId === e.pointerId) dragId = null;
    };
    zone.addEventListener("pointerup", endDrag);
    zone.addEventListener("pointercancel", endDrag);

    let wheelAcc = 0;
    let wheelLast = 0;
    zone.addEventListener(
      "wheel",
      (e) => {
        if (!enabled()) return;
        e.preventDefault();
        const now = Date.now();
        if (now - wheelLast > 200) wheelAcc = 0;
        wheelLast = now;
        wheelAcc += Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
        const step = Math.trunc(wheelAcc / 40);
        if (step) {
          wheelAcc -= step * 40;
          commit(Number(slider.value) - step);
        }
      },
      { passive: false }
    );

    return { setDrop, sync };
  }

  // 2. Focus Timer (/focus-timer/) — 5–30m Watch-Style Studio + Full Lifecycle + Sound Mixing
  const timerRoot = q("[data-focus-timer]");
  if (timerRoot) {
    const dropCol = q("[data-ft-dropcol]", timerRoot);
    const durationInput = q("[data-ft-duration]", timerRoot);
    const displayEl = q("[data-timer-display]");
    const modeEl = q("[data-timer-mode]");
    const subEl = q("[data-timer-sub]");
    const startBtn = q("[data-timer-start]");
    const startLabelEl = q("[data-timer-start-label]");
    const endBtn = q("[data-timer-end]");
    const doneBox = q("[data-focus-demo-done]");
    const doneLeadEl = q("[data-ft-done-lead]");
    const doneRestartBtn = q("[data-ft-restart]");
    const doneStayBtn = q("[data-ft-stay]");
    const doneNextRoomEl = q("[data-ft-next-room]");
    const sessionMeta = q("[data-session-meta]");
    const sessionBlockEl = q("[data-session-block]");
    const sessionRoomEl = q("[data-session-room]");
    const ftRoomEls = qa("[data-ft-room]");
    const ftPlaceBtn = q("[data-ft-place-open]");
    const ftRoomDesc = q("[data-ft-room-desc]");
    const focusToggleBtn = q("[data-focus-mode-toggle]");
    const focusModeLabel = q("[data-focus-mode-label]");
    const modeBtns = qa("[data-timer-mode-btn]");
    const skipBreakBtn = q("[data-timer-skip-break]");
    const ftEmbedOut = q("[data-ft-embed-code]");
    const copyFtEmbedBtn = q("[data-copy-ft-embed]");
    const placeDialog = q("[data-ft-place-dialog]");
    const soundsDialog = q("[data-ft-sounds-dialog]");
    const levelsEl = q("[data-ft-levels]");
    const syncStageArt = setupArt(timerRoot);

    const miniLink = q(".mini__info");
    if (miniLink) miniLink.setAttribute("href", "#ft-stage");

    const originalDocTitle = document.title;
    const endTimeFmt = new Intl.DateTimeFormat([], { hour: "numeric", minute: "2-digit" });
    const fmtEndAt = (msFromNow) => endTimeFmt.format(new Date(Date.now() + Math.max(0, msFromNow)));

    let sessionCompleted = false;
    let pomodoroSetDone = false;
    let timerMode = H.state.focusMode === "pomodoro" ? "pomodoro" : "single";
    let timerPhase = H.state.focusPhase === "break" ? "break" : "focus";
    let timerCycle = H.state.focusCycle || 1;
    let selectedMin = clampMin(H.state.focusDurationMin || 25);
    let lastDisplay = "";

    const syncFtEmbedCode = () => {
      if (!ftEmbedOut) return;
      const url = new URL(H.exportMixUrl("https://hushfield.xyz/embed/focus-timer/"));
      url.searchParams.set("d", String(timerMode === "pomodoro" ? 25 : selectedMin));
      ftEmbedOut.value = `<iframe src="${url.toString()}" width="100%" height="400" style="border:0;border-radius:16px" loading="lazy" allow="autoplay" title="${H.state.place.name} — Hushfield Focus Timer"></iframe>`;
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

    // Calm running view: controls fade away until the pointer moves or focus lands.
    let calmTimer = null;
    let calmPending = false;
    const scheduleCalm = (force = false) => {
      if (calmPending && !force) return;
      calmPending = true;
      clearTimeout(calmTimer);
      calmTimer = setTimeout(() => {
        calmPending = false;
        const s = H.state;
        const running = s.focusActive && !s.focusPaused && s.focusEndAt > Date.now();
        if (running && !timerRoot.contains(document.activeElement)) {
          document.body.classList.add("ft-calm");
        }
      }, 2500);
    };
    const wakeCalm = (schedule = true) => {
      document.body.classList.remove("ft-calm");
      if (schedule) scheduleCalm(true);
    };
    document.addEventListener("pointermove", () => wakeCalm(), { passive: true });
    document.addEventListener("pointerdown", () => wakeCalm(), { passive: true });
    document.addEventListener("touchstart", () => wakeCalm(), { passive: true });
    document.addEventListener("keydown", () => wakeCalm());
    document.addEventListener("focusin", () => wakeCalm(false));
    document.addEventListener("focusout", () => scheduleCalm(true));

    const setSelectedMin = (m) => {
      selectedMin = clampMin(m);
      dropSlider.sync(selectedMin);
      if (sessionCompleted && !H.state.focusActive) sessionCompleted = false;
      syncFtEmbedCode();
      renderTimer();
    };

    const dropSlider = bindDropSlider({
      zone: dropCol,
      slider: durationInput,
      enabled: () => !H.state.focusActive && timerMode !== "pomodoro",
      onChange: (m) => {
        selectedMin = clampMin(m);
        if (sessionCompleted && !H.state.focusActive) sessionCompleted = false;
        if (durationInput) durationInput.setAttribute("aria-valuetext", `${selectedMin} minutes`);
        syncFtEmbedCode();
        renderTimer();
      }
    });
    dropSlider.sync(selectedMin);

    const levelRowHtml = (l) => {
      const pct = Math.max(0, Math.min(100, Math.round(l.vol * 100)));
      const name = H.getSoundMeta(l.id).name || l.id;
      return `<div class="ft-levelrow"><div class="level" data-level="${esc(l.id)}" style="--v:${pct}"><label class="level__name"><span class="level__text">${esc(name)}<sup data-level-num>${pct}</sup></span><input class="level__range" type="range" min="0" max="100" step="1" value="${pct}" data-level-input="${esc(l.id)}" aria-label="Volume for ${esc(name)}"></label></div><button class="act ft-remove" type="button" data-ft-remove="${esc(l.id)}" aria-label="Remove ${esc(name)}" ${H.state.mix.length <= 1 ? "disabled" : ""}><span>Remove</span></button></div>`;
    };

    let soundsSig = "";
    const renderSounds = (s) => {
      const mixPlaceEl = q("[data-mix-place]", soundsDialog || document);
      if (mixPlaceEl) mixPlaceEl.textContent = s.place.name;
      if (ftRoomDesc) ftRoomDesc.textContent = getSoundDescription(s.place);
      const countEl = q("[data-count]", soundsDialog || document);
      if (countEl) countEl.textContent = `${s.mix.length} of ${H.MAX_LAYERS} layers`;
      const fullEl = q("[data-full]", soundsDialog || document);
      const full = s.mix.length >= H.MAX_LAYERS;
      if (fullEl) fullEl.hidden = !full;
      qa("[data-ft-add-sound]", soundsDialog || document).forEach((b) => {
        const inMix = s.mix.some((l) => l.id === b.dataset.ftAddSound);
        b.hidden = inMix;
        b.disabled = full;
      });
      const sig = `${s.place.id}|${s.mix.map((l) => l.id).join(",")}`;
      if (sig === soundsSig || !levelsEl) return;
      soundsSig = sig;
      levelsEl.innerHTML = s.mix.map(levelRowHtml).join("");
    };

    const updateChoiceStates = (s) => {
      const targetVal = s.place.id?.startsWith("sound-") ? `sound:${s.place.id.slice(6)}` : `place:${s.place.id}`;
      qa("[data-ft-place-choice]").forEach((btn) => {
        const isCur = btn.dataset.ftPlaceChoice === targetVal;
        btn.classList.toggle("is-active", isCur);
        btn.setAttribute("aria-pressed", String(isCur));
      });
      qa("[data-ft-dialog-art]").forEach((img) => {
        const artId = s.place.artId || s.place.id;
        if (artId && artId !== "custom") {
          img.src = `/assets/scenes/art-${artId}.webp`;
          img.style.objectPosition = `50% ${ART_Y[artId] ?? 50}%`;
        }
      });
      if (ftPlaceBtn) {
        ftPlaceBtn.setAttribute("aria-label", `Choose a place, currently ${s.place.name}`);
      }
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

      if (lifecycle === "running") {
        if (!document.body.classList.contains("ft-calm")) scheduleCalm();
      } else {
        clearTimeout(calmTimer);
        calmPending = false;
        document.body.classList.remove("ft-calm");
      }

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

      const displayTxt = fmt(remainingSec);
      if (displayEl && displayTxt !== lastDisplay) {
        lastDisplay = displayTxt;
        displayEl.textContent = displayTxt;
      }
      if (dropCol) dropCol.classList.toggle("is-inert", active || isPomodoro);
      if (durationInput) durationInput.disabled = active || isPomodoro;
      dropSlider.setDrop(sessionCompleted && !active ? 0 : active ? remainingSec / 60 : idleMin);
      if (sessionMeta) sessionMeta.hidden = !active;
      if (endBtn) endBtn.hidden = !active;
      if (skipBreakBtn) skipBreakBtn.hidden = !(active && isBreak);
      if (doneBox) doneBox.hidden = active || !sessionCompleted;
      if (startBtn) startBtn.setAttribute("aria-pressed", String(running));

      if (sessionBlockEl) {
        sessionBlockEl.textContent = isPomodoro
          ? `${isBreak ? "Break" : "Focus"} · Cycle ${timerCycle} of 4`
          : `${blockMin} min block`;
      }
      if (sessionRoomEl) sessionRoomEl.textContent = s.place.name;
      ftRoomEls.forEach((el) => (el.textContent = s.place.name));
      if (ftRoomDesc) ftRoomDesc.textContent = getSoundDescription(s.place);

      syncStageArt(s.place.artId || s.place.id);
      updateChoiceStates(s);
      renderSounds(s);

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
        if (startLabelEl) startLabelEl.textContent = isPomodoro && pomodoroSetDone ? "Start new set" : "Start again";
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
        if (startLabelEl) startLabelEl.textContent = timerCycle > 1 ? "Resume focus" : "Start focus";
        if (startBtn) startBtn.setAttribute("aria-label", `Start Pomodoro focus cycle ${timerCycle} of 4`);
        document.title = originalDocTitle;
      } else {
        if (modeEl) modeEl.textContent = `Ready · ${selectedMin} min`;
        if (subEl) subEl.textContent = `Ends ~${fmtEndAt(selectedMin * 60000)} · fades at 0:00`;
        if (startLabelEl) startLabelEl.textContent = "Start";
        if (startBtn) startBtn.setAttribute("aria-label", `Start ${selectedMin} minute focus session`);
        document.title = originalDocTitle;
      }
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
          setSelectedMin(25);
        } else {
          syncFtEmbedCode();
          renderTimer();
        }
      });
    });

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

    qa("[data-ft-place-open]").forEach((btn) => {
      btn.addEventListener("click", () => {
        updateChoiceStates(H.state);
        placeDialog?.showModal();
      });
    });
    placeDialog?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-ft-place-choice]");
      if (!btn) return;
      const livePlay = H.state.focusActive && !H.state.focusPaused;
      applySoundChoice(btn.dataset.ftPlaceChoice, livePlay, true);
      placeDialog.close();
      renderTimer();
    });

    qa("[data-ft-sounds-open]").forEach((btn) => {
      btn.addEventListener("click", () => {
        renderSounds(H.state);
        soundsDialog?.showModal();
      });
    });

    if (soundsDialog) {
      const writeLevel = (id, percent) => {
        const inMix = H.state?.mix?.some((l) => l.id === id);
        if (inMix) H.setVolume(id, percent / 100);
        else if (H.addLayer) H.addLayer(id, percent / 100);
      };
      soundsDialog.addEventListener("input", (e) => {
        const input = e.target.closest("[data-level-input]");
        if (!input) return;
        const row = input.closest("[data-level]");
        const v = Math.max(0, Math.min(100, Math.round(+input.value)));
        row?.style.setProperty("--v", v);
        const num = row?.querySelector("[data-level-num]");
        if (num) num.textContent = v;
        writeLevel(input.dataset.levelInput, v);
      });
      let lvlDrag = null;
      soundsDialog.addEventListener("pointerdown", (e) => {
        const text = e.target.closest(".level__text");
        if (!text || e.target.closest("a")) return;
        const row = text.closest("[data-level]");
        lvlDrag = {
          id: e.pointerId,
          row,
          text,
          x0: e.clientX,
          y0: e.clientY,
          vol: +(row?.style.getPropertyValue("--v") || 0),
          touch: e.pointerType !== "mouse"
        };
        try {
          text.setPointerCapture(e.pointerId);
        } catch {}
      });
      soundsDialog.addEventListener("pointermove", (e) => {
        if (!lvlDrag || e.pointerId !== lvlDrag.id || !lvlDrag.row) return;
        const d = lvlDrag.touch ? e.clientX - lvlDrag.x0 : e.clientY - lvlDrag.y0;
        const v = Math.max(0, Math.min(100, Math.round(lvlDrag.vol + d * 0.35)));
        lvlDrag.row.style.setProperty("--v", v);
        const num = lvlDrag.row.querySelector("[data-level-num]");
        if (num) num.textContent = v;
        const input = lvlDrag.row.querySelector("[data-level-input]");
        if (input) input.value = v;
        writeLevel(input?.dataset.levelInput, v);
      });
      const endLvlDrag = () => {
        lvlDrag = null;
      };
      soundsDialog.addEventListener("pointerup", endLvlDrag);
      soundsDialog.addEventListener("pointercancel", endLvlDrag);
      soundsDialog.addEventListener("change", (e) => {
        const input = e.target.closest("[data-level-input]");
        if (input) window.HushTrack?.("mixer_customized", { action: "volume", sound_id: input.dataset.levelInput });
      });
      soundsDialog.addEventListener("click", (e) => {
        const rem = e.target.closest("[data-ft-remove]");
        if (rem) {
          window.HushTrack?.("mixer_customized", { action: "remove", sound_id: rem.dataset.ftRemove });
          H.removeLayer(rem.dataset.ftRemove);
          renderSounds(H.state);
          return;
        }
        const add = e.target.closest("[data-ft-add-sound]");
        if (add) {
          window.HushTrack?.("mixer_customized", { action: "add", sound_id: add.dataset.ftAddSound });
          H.addLayer(add.dataset.ftAddSound);
          renderSounds(H.state);
        }
      });
    }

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

    if (doneStayBtn) {
      doneStayBtn.addEventListener("click", () => {
        sessionCompleted = false;
        pomodoroSetDone = false;
        timerPhase = "focus";
        timerCycle = 1;
        renderTimer();
      });
    }

    if (endBtn) {
      endBtn.addEventListener("click", () => {
        sessionCompleted = false;
        pomodoroSetDone = false;
        timerPhase = "focus";
        timerCycle = 1;
        H.endFocusSession();
        renderTimer();
      });
    }

    const setFocusMode = (on) => {
      const was = document.body.classList.contains("is-focus-mode");
      document.body.classList.toggle("is-focus-mode", on);
      if (focusToggleBtn) focusToggleBtn.setAttribute("aria-pressed", String(on));
      if (focusModeLabel) focusModeLabel.textContent = on ? "Exit full view" : "Full view";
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
        if (tag === "BUTTON" || tag === "A" || tag === "SUMMARY") return;
        e.preventDefault();
        startBtn?.click();
      } else if (e.code === "KeyR" && H.state.focusActive) {
        e.preventDefault();
        endBtn?.click();
      } else if (e.code === "KeyF") {
        e.preventDefault();
        setFocusMode(!document.body.classList.contains("is-focus-mode"));
      } else if (e.key === "Escape" && document.body.classList.contains("is-focus-mode")) {
        if (document.querySelector("dialog[open]")) return;
        const navMenu = q("details.nav-menu");
        if (!navMenu?.open) setFocusMode(false);
      }
    });

    document.addEventListener("hush:tick", renderTimer);
    document.addEventListener("hush:change", () => {
      renderTimer();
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

    // Seed the sounds signature from the server-rendered levels so the first
    // hush:change does not rebuild (and rebind) them.
    soundsSig = `${H.state.place.id}|${H.state.mix.map((l) => l.id).join(",")}`;
    syncFtEmbedCode();
    renderTimer();
  }

  // 2b. Embeddable Focus Timer (/embed/focus-timer/)
  const embedFtRoot = q("[data-embed-focus-timer]");
  if (embedFtRoot) {
    const params = new URLSearchParams(location.search);
    const rawDur = Number(params.get("d"));
    const embedMinInit = Number.isFinite(rawDur) && rawDur > 0 ? Math.max(5, Math.min(30, Math.round(rawDur))) : 25;

    const dispEl = q("[data-embed-ft-display]", embedFtRoot);
    const statusEl = q("[data-embed-ft-status]", embedFtRoot);
    const startBtn = q("[data-embed-ft-start]", embedFtRoot);
    const startLabelEl = q("[data-embed-ft-start-label]", embedFtRoot);
    const resetBtn = q("[data-embed-ft-reset]", embedFtRoot);
    const muteBtn = q("[data-embed-ft-mute]", embedFtRoot);
    const muteLabelEl = q("[data-embed-ft-mute-label]", embedFtRoot);
    const embedDropCol = q("[data-ft-dropcol]", embedFtRoot);
    const embedSlider = q("[data-ft-duration]", embedFtRoot);
    const embedPlaceEl = q("[data-mix-place]", embedFtRoot);
    const syncEmbedArt = setupArt(embedFtRoot);

    let embedCompleted = false;
    let embedMin = embedMinInit;
    let lastEmbedDisplay = "";

    const embedSliderCtl = bindDropSlider({
      zone: embedDropCol,
      slider: embedSlider,
      enabled: () => !H.state.focusActive,
      onChange: (m) => {
        embedMin = clampMin(m);
        embedCompleted = false;
        renderEmbedFt();
      }
    });
    embedSliderCtl.sync(embedMin);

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

      const displayTxt = fmt(remSec);
      if (dispEl && displayTxt !== lastEmbedDisplay) {
        lastEmbedDisplay = displayTxt;
        dispEl.textContent = displayTxt;
      }
      embedSliderCtl.setDrop(embedCompleted && !active ? 0 : active ? remSec / 60 : embedMin);
      if (embedSlider) embedSlider.disabled = active;
      if (embedDropCol) embedDropCol.classList.toggle("is-inert", active);
      if (resetBtn) resetBtn.hidden = !active;
      if (muteBtn) {
        muteBtn.setAttribute("aria-pressed", String(Boolean(s.muted)));
        if (muteLabelEl) muteLabelEl.textContent = s.muted ? "Muted" : "Audio on";
      }
      if (startBtn) {
        startBtn.setAttribute("aria-pressed", String(running));
        const label = running ? "Pause" : paused ? "Resume" : embedCompleted ? "Start again" : "Start";
        if (startLabelEl) startLabelEl.textContent = label;
        else startBtn.textContent = label;
      }
      if (embedPlaceEl) embedPlaceEl.textContent = s.place.name;
      syncEmbedArt(s.place.artId || s.place.id);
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
})();

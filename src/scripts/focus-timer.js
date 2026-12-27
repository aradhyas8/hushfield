// Hushfield Focus Timer: /focus-timer/ and /embed/focus-timer/. The falling drop is the clock.
(() => {
  const H = window.Hush;
  if (!H) return;
  const q = (s, root = document) => root.querySelector(s);
  const qa = (s, root = document) => [...root.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const CALM_AFTER_MS = 2500;
  const TOP_MIN = 30; // minutes at the top of the scale; the floor is 0
  const clampMin = (v) => Math.max(5, Math.min(TOP_MIN, Math.round(Number(v) || 25)));
  const fmt = (sec) => {
    const s = Math.max(0, Math.ceil(sec));
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  };
  const setText = (el, text) => {
    if (el && el.textContent !== text) el.textContent = text;
  };
  const artIdOf = (place) => place.artId || place.id;
  const ART_STYLES = JSON.parse(q("[data-ft-art-styles]")?.textContent || "{}");
  const artSrc = (id) => `/assets/scenes/art-${id}.webp`;

  // Where the session stands right now. idleMin is what the clock shows before a start.
  function readSession(completed, idleMin) {
    const s = H.state;
    const active = Boolean(s.focusActive && (s.focusPaused || s.focusEndAt > Date.now()));
    const paused = active && s.focusPaused;
    const running = active && !paused;
    const remainingSec = active
      ? Math.max(0, (s.focusEndAt - Date.now()) / 1000)
      : completed
        ? 0
        : idleMin * 60;
    const lifecycle = running ? "running" : paused ? "paused" : completed ? "completed" : "idle";
    return { active, paused, running, remainingSec, lifecycle };
  }

  // Two stacked pictures that crossfade when the place changes.
  function setupArt(root) {
    let front = q("[data-ft-art-a]", root);
    let back = q("[data-ft-art-b]", root);
    let wanted = front.getAttribute("src");
    return (id) => {
      const src = artSrc(id);
      if (!id || src === wanted) return;
      wanted = src;
      const next = new Image();
      next.onload = () => {
        if (src !== wanted) return;
        back.src = src;
        back.style.cssText = ART_STYLES[id];
        back.classList.add("is-on");
        front.classList.remove("is-on");
        [front, back] = [back, front];
      };
      next.src = src;
    };
  }

  // The drop: pointer and wheel on the column, keys and assistive tech on the range input.
  function setupDrop(root, { enabled, onChange }) {
    const zone = q("[data-ft-dropcol]", root);
    const slider = q("[data-ft-duration]", root);
    const pick = (m) => onChange(clampMin(m));

    slider.addEventListener("input", () => pick(slider.value));
    slider.addEventListener("keydown", (e) => {
      const step = { PageUp: 5, PageDown: -5 }[e.key];
      if (!step) return;
      e.preventDefault();
      pick(Number(slider.value) + step);
    });

    let dragId = null;
    const pickAt = (clientY) => {
      const rect = zone.getBoundingClientRect();
      pick(Math.max(1, TOP_MIN * (1 - (clientY - rect.top) / rect.height)));
    };
    zone.addEventListener("pointerdown", (e) => {
      if (!enabled() || e.button !== 0) return;
      dragId = e.pointerId;
      try {
        zone.setPointerCapture(e.pointerId);
      } catch {}
      pickAt(e.clientY);
    });
    zone.addEventListener("pointermove", (e) => {
      if (dragId === e.pointerId) pickAt(e.clientY);
    });
    const endDrag = () => (dragId = null);
    zone.addEventListener("pointerup", endDrag);
    zone.addEventListener("pointercancel", endDrag);
    zone.addEventListener("lostpointercapture", endDrag);

    let travel = 0;
    zone.addEventListener(
      "wheel",
      (e) => {
        if (!enabled()) return;
        e.preventDefault();
        travel += e.deltaMode === 1 ? e.deltaY * 40 : e.deltaY;
        const steps = Math.trunc(travel / 40);
        if (!steps) return;
        travel -= steps * 40;
        pick(Number(slider.value) - steps);
      },
      { passive: false }
    );

    return {
      select(min) {
        slider.value = String(min);
        slider.setAttribute("aria-valuetext", `${min} minutes`);
      },
      render(minutesLeft) {
        const inert = !enabled();
        zone.classList.toggle("is-inert", inert);
        slider.disabled = inert;
        zone.style.setProperty("--drop-p", (1 - minutesLeft / TOP_MIN).toFixed(4));
      }
    };
  }

  // Running view: everything but the time, the pause button and the drop fades until someone moves.
  function setupCalm(pauseBtn) {
    let lastInput = Date.now();
    const wake = () => {
      lastInput = Date.now();
      document.body.classList.remove("ft-calm");
    };
    // A tap that wakes the controls must not press one that was still invisible.
    let wakingTap = false;
    document.addEventListener("pointerdown", () => (wakingTap = document.body.classList.contains("ft-calm")));
    document.addEventListener(
      "click",
      (e) => {
        if (!wakingTap || e.detail === 0 || pauseBtn.contains(e.target)) return;
        e.preventDefault();
        e.stopPropagation();
      },
      true
    );
    ["pointermove", "pointerdown", "keydown", "focusin"].forEach((type) =>
      document.addEventListener(type, wake, { passive: true })
    );
    return (running) => {
      const focused = document.activeElement;
      const inUse = q("dialog[open]") || (focused !== pauseBtn && focused?.matches(":focus-visible"));
      if (inUse) lastInput = Date.now();
      document.body.classList.toggle("ft-calm", running && Date.now() - lastInput > CALM_AFTER_MS);
    };
  }

  const timerRoot = q("[data-focus-timer]");
  if (timerRoot) {
    const stage = q("#ft-stage");
    const displayEl = q("[data-timer-display]");
    const modeEl = q("[data-timer-mode]");
    const subEl = q("[data-timer-sub]");
    const startBtn = q("[data-timer-start]");
    const startLabelEl = q("[data-timer-start-label]");
    const endBtn = q("[data-timer-end]");
    const skipBreakBtn = q("[data-timer-skip-break]");
    const modeSwitch = q("[data-mode-switch]");
    const modeBtns = qa("[data-timer-mode-btn]");
    const doneBox = q("[data-focus-demo-done]");
    const doneLeadEl = q("[data-ft-done-lead]");
    const doneRestartBtn = q("[data-ft-restart]");
    const doneNextRoomEl = q("[data-ft-next-room]");
    const placeBtn = q("[data-ft-place-open]");
    const placeDialog = q("[data-ft-place-dialog]");
    const soundsDialog = q("[data-ft-sounds-dialog]");
    const levelsEl = q("[data-ft-levels]");
    const focusToggleBtn = q("[data-focus-mode-toggle]");
    const focusModeLabel = q("[data-focus-mode-label]");
    const embedOut = q("[data-ft-embed-code]");
    const copyEmbedBtn = q("[data-copy-ft-embed]");
    const syncArt = setupArt(timerRoot);
    const syncCalm = setupCalm(startBtn);

    q(".mini__info")?.setAttribute("href", "#ft-stage");

    const originalDocTitle = document.title;
    const endTimeFmt = new Intl.DateTimeFormat([], { hour: "numeric", minute: "2-digit" });
    const fmtEndAt = (msFromNow) => endTimeFmt.format(new Date(Date.now() + Math.max(0, msFromNow)));

    let sessionCompleted = false;
    let pomodoroSetDone = false;
    let timerMode = H.state.focusMode === "pomodoro" ? "pomodoro" : "single";
    let timerPhase = H.state.focusPhase === "break" ? "break" : "focus";
    let timerCycle = H.state.focusCycle || 1;
    let selectedMin = clampMin(H.state.focusDurationMin);

    const isLive = () => H.state.focusActive && !H.state.focusPaused;

    const syncEmbedCode = () => {
      const url = new URL(H.exportMixUrl("https://hushfield.xyz/embed/focus-timer/"));
      url.searchParams.set("d", String(timerMode === "pomodoro" ? 25 : selectedMin));
      embedOut.value = `<iframe src="${url.toString()}" width="100%" height="400" style="border:0;border-radius:16px" loading="lazy" allow="autoplay" title="${H.state.place.name} — Hushfield Focus Timer"></iframe>`;
    };

    const setSelectedMin = (min) => {
      selectedMin = min;
      drop.select(min);
      if (!H.state.focusActive) sessionCompleted = false;
      syncEmbedCode();
      renderTimer();
    };
    const drop = setupDrop(timerRoot, {
      enabled: () => !H.state.focusActive && timerMode !== "pomodoro",
      onChange: setSelectedMin
    });

    // ---- What the clock says ----
    const viewText = ({ lifecycle, remainingSec }, blockMin) => {
      const s = H.state;
      const isPomodoro = timerMode === "pomodoro";
      const isBreak = isPomodoro && timerPhase === "break";
      const endsAt = fmtEndAt(remainingSec * 1000);
      if (lifecycle === "running") {
        return {
          mode: isBreak
            ? "Break · 5 min"
            : s.loading
              ? "Opening room…"
              : isPomodoro
                ? `Focus · Cycle ${timerCycle} of 4`
                : "Focusing",
          sub: isBreak
            ? `Cycle ${timerCycle} of 4 · Quiet rest · ends ${endsAt}`
            : `${blockMin} min block · Ends at ${endsAt}`,
          label: "Pause",
          aria: isBreak ? "Pause break" : "Pause focus session",
          title: `${fmt(remainingSec)} · ${isBreak ? "Break" : "Focus Timer"} · Hushfield`
        };
      }
      if (lifecycle === "paused") {
        return {
          mode: isPomodoro ? `Paused · Cycle ${timerCycle}/4` : "Paused",
          sub: isBreak ? "5 min break · paused" : `${blockMin} min block · paused`,
          label: "Resume",
          aria: isBreak ? "Resume break" : "Resume focus session",
          title: `Paused ${fmt(remainingSec)} · Focus Timer · Hushfield`
        };
      }
      if (lifecycle === "completed") {
        return pomodoroSetDone
          ? {
              mode: "4 cycles complete",
              sub: "Pomodoro set finished",
              label: "Start new set",
              aria: "Start new Pomodoro set",
              lead: "Four Pomodoro cycles complete. Take a longer rest."
            }
          : {
              mode: "Session complete",
              sub: `${blockMin} min focused`,
              label: "Start again",
              aria: `Start ${selectedMin} minute session again`,
              lead: `${blockMin} min focus block complete. Take a breath before your next block.`
            };
      }
      if (isPomodoro) {
        return {
          mode: "Focus · 25 min",
          sub: timerCycle > 1 ? `Cycle ${timerCycle} of 4 · Ready` : "Cycle 1 of 4 · 5m break next",
          label: timerCycle > 1 ? "Resume focus" : "Start focus",
          aria: `Start Pomodoro focus cycle ${timerCycle} of 4`
        };
      }
      return {
        mode: `Ready · ${selectedMin} min`,
        sub: `Ends ~${endsAt} · fades at 0:00`,
        label: "Start",
        aria: `Start ${selectedMin} minute focus session`
      };
    };

    const renderNextRoom = () => {
      const { id } = H.state.place;
      const intent = H.catalog.places.find((p) => p.id === id)?.intent;
      const [href, text] =
        id === "fireside-rain-on-the-glass"
          ? ["/for/sleep/", "Explore Sleep Sounds →"]
          : intent === "sleep" || intent === "relax"
            ? ["/for/focus/", "Explore Focus Places →"]
            : ["/places/fireside-rain-on-the-glass/", "Wind down in Fireside, Rain on the Glass →"];
      doneNextRoomEl.setAttribute("href", href);
      setText(doneNextRoomEl, text);
    };

    // Runs on every tick: text and one transform only.
    function renderTimer() {
      const s = H.state;
      if (s.focusActive && (s.focusPaused || s.focusEndAt > Date.now())) {
        timerMode = s.focusMode === "pomodoro" ? "pomodoro" : "single";
        timerPhase = timerMode === "pomodoro" && s.focusPhase === "break" ? "break" : "focus";
        timerCycle = s.focusCycle || timerCycle;
      }
      const isPomodoro = timerMode === "pomodoro";
      const isBreak = isPomodoro && timerPhase === "break";
      const idleMin = isPomodoro ? (isBreak ? 5 : 25) : selectedMin;
      const session = readSession(sessionCompleted, idleMin);
      const { active, running, remainingSec, lifecycle } = session;
      const text = viewText(session, active ? s.focusDurationMin || idleMin : idleMin);

      timerRoot.dataset.focusState = lifecycle;
      timerRoot.dataset.focusMode = timerMode;
      timerRoot.dataset.focusPhase = timerPhase;
      document.body.classList.toggle("is-focus-running", lifecycle === "running");
      document.body.classList.toggle("is-focus-paused", lifecycle === "paused");
      document.body.classList.toggle("is-focus-completed", lifecycle === "completed");
      syncCalm(running);

      modeBtns.forEach((btn) => {
        const isCur = btn.dataset.timerModeBtn === timerMode;
        btn.classList.toggle("is-active", isCur);
        btn.setAttribute("aria-pressed", String(isCur));
      });
      modeSwitch.hidden = active;
      endBtn.hidden = !active;
      skipBreakBtn.hidden = !(active && isBreak);
      doneBox.hidden = lifecycle !== "completed";

      setText(displayEl, fmt(remainingSec));
      drop.render(remainingSec / 60);
      setText(modeEl, text.mode);
      setText(subEl, text.sub);
      setText(startLabelEl, text.label);
      startBtn.setAttribute("aria-label", text.aria);
      startBtn.setAttribute("aria-pressed", String(running));
      if (text.lead) setText(doneLeadEl, text.lead);
      document.title = text.title || originalDocTitle;
    }

    // ---- Place ----
    const soundDescription = (place) => {
      if (place.short) return place.short;
      if (place.id.startsWith("sound-")) return H.getSoundMeta(place.id.slice(6)).short || "Individual ambient layer";
      return H.catalog.places.find((p) => p.id === place.id)?.short || "Custom ambient room";
    };

    const renderPlace = () => {
      const { place } = H.state;
      const artId = artIdOf(place);
      const choice = place.id.startsWith("sound-") ? `sound:${place.id.slice(6)}` : `place:${place.id}`;
      syncArt(artId);
      setText(q("[data-ft-room]"), place.name);
      setText(q("[data-mix-place]", soundsDialog), place.name);
      setText(q("[data-ft-room-desc]"), soundDescription(place));
      placeBtn.setAttribute("aria-label", `Choose a place, currently ${place.name}`);
      qa("[data-ft-place-choice]").forEach((btn) => {
        btn.setAttribute("aria-pressed", String(btn.dataset.ftPlaceChoice === choice));
      });
      qa("[data-ft-dialog-art]").forEach((img) => {
        if (img.getAttribute("src") === artSrc(artId)) return;
        img.src = artSrc(artId);
        img.style.cssText = ART_STYLES[artId];
      });
      renderNextRoom();
    };

    const applySoundChoice = (val) => {
      const autoplay = isLive();
      if (val.startsWith("place:")) {
        const place = H.catalog.places.find((p) => p.id === val.slice(6));
        if (!place) return;
        if (autoplay) H.play(place.id);
        else H.setVirtualPlace(place.id, place.name, place.layers, place.id);
      } else {
        const sid = val.slice(6);
        const meta = H.getSoundMeta(sid);
        const layers = [[meta.synth || sid, 0.65]];
        const matched = H.catalog.places.find((p) => p.layers.some(([lid]) => lid === sid));
        H.setVirtualPlace(`sound-${sid}`, meta.name || sid, layers, matched ? matched.id : "empty-office-rain-outside");
        if (autoplay) H.play(null, H.state.mix);
      }
      window.HushTrack?.("focus_room_changed", { target: val });
    };

    placeBtn.addEventListener("click", () => placeDialog.showModal());
    placeDialog.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-ft-place-choice]");
      if (!btn) return;
      applySoundChoice(btn.dataset.ftPlaceChoice);
      placeDialog.close();
    });

    // ---- Sounds: every layer row is in the page (levels.js binds it), the mix decides which show ----
    const layerRows = new Map(qa("[data-ft-layer]", levelsEl).map((row) => [row.dataset.ftLayer, row]));
    const addBtns = qa("[data-ft-add-sound]", soundsDialog);
    let shownLayers = "";
    const renderSounds = () => {
      const ids = H.state.mix.map((l) => l.id);
      const full = ids.length >= H.MAX_LAYERS;
      if (ids.join() !== shownLayers) {
        shownLayers = ids.join();
        layerRows.forEach((row, id) => (row.hidden = !ids.includes(id)));
        ids.forEach((id) => layerRows.has(id) && levelsEl.append(layerRows.get(id)));
      }
      qa("[data-ft-remove]", levelsEl).forEach((btn) => (btn.disabled = ids.length <= 1));
      addBtns.forEach((btn) => {
        btn.hidden = ids.includes(btn.dataset.ftAddSound);
        btn.disabled = full;
      });
      setText(q("[data-count]", soundsDialog), `${ids.length} of ${H.MAX_LAYERS} layers`);
      q("[data-full]", soundsDialog).hidden = !full;
    };

    const trackMixer = (action, id) => window.HushTrack?.("mixer_customized", { action, sound_id: id });
    const usable = (btns) => btns.filter((b) => !b.disabled && !b.closest("[hidden]"));
    const focusNear = (btns, index) => {
      const left = usable(btns);
      (left[Math.min(index, left.length - 1)] || q("[data-ft-layer]:not([hidden]) input", levelsEl))?.focus();
    };

    q("[data-ft-sounds-open]").addEventListener("click", () => soundsDialog.showModal());
    soundsDialog.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-ft-remove], [data-ft-add-sound]");
      if (!btn) return;
      const { ftRemove, ftAddSound } = btn.dataset;
      const siblings = () => (ftRemove ? qa("[data-ft-remove]", levelsEl) : addBtns);
      const index = usable(siblings()).indexOf(btn);
      trackMixer(ftRemove ? "remove" : "add", ftRemove || ftAddSound);
      if (ftRemove) H.removeLayer(ftRemove);
      else H.addLayer(ftAddSound);
      focusNear(siblings(), index);
    });
    soundsDialog.addEventListener("change", (e) => {
      if (e.target.matches("[data-level-input]")) trackMixer("volume", e.target.dataset.levelInput);
    });
    // Dragging a name writes the level without a change event.
    let draggedFrom = null;
    const levelAt = (e) => e.target.closest(".level__text")?.closest("[data-level]");
    soundsDialog.addEventListener("pointerdown", (e) => {
      draggedFrom = levelAt(e)?.style.getPropertyValue("--v");
    });
    soundsDialog.addEventListener("pointerup", (e) => {
      const level = levelAt(e);
      if (level && level.style.getPropertyValue("--v") !== draggedFrom) trackMixer("volume", level.dataset.level);
    });

    // ---- Session controls ----
    modeBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextMode = btn.dataset.timerModeBtn === "pomodoro" ? "pomodoro" : "single";
        if (H.state.focusActive || nextMode === timerMode) return;
        timerMode = nextMode;
        timerPhase = "focus";
        timerCycle = 1;
        sessionCompleted = false;
        pomodoroSetDone = false;
        H.setFocusMode(timerMode);
        setSelectedMin(timerMode === "pomodoro" ? 25 : selectedMin);
      });
    });

    startBtn.addEventListener("click", () => {
      const s = H.state;
      if (s.focusActive && (s.focusPaused || s.focusEndAt > Date.now())) {
        if (s.focusPaused || (!s.playing && timerPhase !== "break")) H.resumeFocusSession();
        else H.pauseFocusSession();
      } else {
        if (pomodoroSetDone) timerCycle = 1;
        pomodoroSetDone = false;
        sessionCompleted = false;
        timerPhase = "focus";
        const mins = timerMode === "pomodoro" ? 25 : selectedMin;
        H.startFocusSession(mins, { mode: timerMode, cycle: timerCycle });
        window.HushTrack?.("tool_used", { tool: "focus_timer_session", minutes: mins, mode: timerMode });
      }
      renderTimer();
    });

    const focusStart = () => startBtn.focus({ preventScroll: true });

    // A finished or skipped break leads to the next cycle, or ends the set after the fourth.
    const finishBreak = () => {
      const setDone = timerCycle >= 4;
      timerCycle = setDone ? 1 : timerCycle + 1;
      timerPhase = "focus";
      sessionCompleted = setDone;
      pomodoroSetDone = setDone;
    };
    skipBreakBtn.addEventListener("click", () => {
      H.endFocusSession();
      finishBreak();
      renderTimer();
      (sessionCompleted ? doneRestartBtn : startBtn).focus({ preventScroll: true });
    });

    const clearSession = () => {
      sessionCompleted = false;
      pomodoroSetDone = false;
      timerPhase = "focus";
      timerCycle = 1;
    };
    endBtn.addEventListener("click", () => {
      clearSession();
      H.endFocusSession();
      renderTimer();
      focusStart();
    });
    doneRestartBtn.addEventListener("click", () => {
      startBtn.click();
      focusStart();
    });
    q("[data-ft-stay]").addEventListener("click", () => {
      clearSession();
      renderTimer();
      focusStart();
    });

    // ---- Full view and keyboard ----
    const inFullView = () => document.body.classList.contains("is-focus-mode");
    const setFullView = (on) => {
      if (on === inFullView()) return;
      document.body.classList.toggle("is-focus-mode", on);
      focusToggleBtn.setAttribute("aria-pressed", String(on));
      setText(focusModeLabel, on ? "Exit full view" : "Full view");
      window.HushTrack?.("focus_view_toggled", { active: on });
    };
    focusToggleBtn.addEventListener("click", () => setFullView(!inFullView()));

    document.addEventListener("keydown", (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || q("dialog[open]")) return;
      const onSlider = e.target.matches?.("[data-ft-duration]");
      const tag = e.target?.tagName;
      if (!onSlider && ["INPUT", "SELECT", "TEXTAREA"].includes(tag)) return;

      if (e.code === "Space") {
        if (onSlider || ["BUTTON", "A", "SUMMARY"].includes(tag)) return;
        e.preventDefault();
        startBtn.click();
      } else if (e.code === "KeyR" && H.state.focusActive) {
        e.preventDefault();
        endBtn.click();
      } else if (e.code === "KeyF") {
        e.preventDefault();
        setFullView(!inFullView());
      } else if (e.key === "Escape") {
        setFullView(false);
      }
    });

    // ---- Dock: shown once the stage is scrolled away ----
    let stageVisible = true;
    const renderDock = () => {
      const { hasPlayed, capped } = H.state;
      document.body.classList.toggle("show-mini", hasPlayed && !stageVisible && !capped);
    };
    new IntersectionObserver(
      ([entry]) => {
        stageVisible = entry.isIntersecting;
        renderDock();
      },
      { threshold: 0.15 }
    ).observe(stage);

    // ---- Engine events ----
    const renderAll = () => {
      renderTimer();
      renderPlace();
      renderSounds();
      renderDock();
      syncEmbedCode();
    };
    document.addEventListener("hush:tick", renderTimer);
    document.addEventListener("hush:change", renderAll);
    document.addEventListener("hush:focus-end", (e) => {
      const hadFocus = document.activeElement === startBtn;
      H.playChime();
      if (timerMode !== "pomodoro") {
        sessionCompleted = true;
      } else if (e.detail.focusPhase === "focus") {
        timerPhase = "break";
        sessionCompleted = false;
        H.startBreakSession(5, timerCycle);
      } else {
        finishBreak();
      }
      renderTimer();
      if (hadFocus && sessionCompleted) doneRestartBtn.focus({ preventScroll: true });
    });
    document.addEventListener("hush:focus-required", () => {
      startBtn.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
      focusStart();
      if (reduce) return;
      startBtn.animate([{ transform: "scale(1)" }, { transform: "scale(1.06)" }, { transform: "scale(1)" }], {
        duration: 650,
        easing: "ease-out"
      });
    });

    copyEmbedBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(embedOut.value);
        copyEmbedBtn.textContent = "Embed copied";
        setTimeout(() => (copyEmbedBtn.textContent = "Copy embed code"), 2000);
      } catch {}
      window.HushTrack?.("mix_shared", { place_id: H.state.place.id, method: "focus_timer_embed" });
    });

    drop.select(selectedMin);
    renderAll();
  }

  const embedRoot = q("[data-embed-focus-timer]");
  if (embedRoot) {
    const dispEl = q("[data-embed-ft-display]");
    const statusEl = q("[data-embed-ft-status]");
    const startBtn = q("[data-embed-ft-start]");
    const startLabelEl = q("[data-embed-ft-start-label]");
    const resetBtn = q("[data-embed-ft-reset]");
    const muteBtn = q("[data-embed-ft-mute]");
    const syncArt = setupArt(embedRoot);
    const syncCalm = setupCalm(startBtn);

    const rawDur = Number(new URLSearchParams(location.search).get("d"));
    let embedMin = clampMin(rawDur > 0 ? rawDur : 25);
    let embedCompleted = false;

    const drop = setupDrop(embedRoot, {
      enabled: () => !H.state.focusActive,
      onChange: (min) => {
        embedMin = min;
        embedCompleted = false;
        drop.select(min);
        renderEmbed();
      }
    });

    function renderEmbed() {
      const s = H.state;
      const { active, running, remainingSec, lifecycle } = readSession(embedCompleted, embedMin);
      const audio = s.muted ? "Muted" : "Audio on";
      embedRoot.dataset.focusState = lifecycle;
      syncCalm(running);
      setText(dispEl, fmt(remainingSec));
      drop.render(remainingSec / 60);
      resetBtn.hidden = !active;
      muteBtn.setAttribute("aria-pressed", String(s.muted));
      setText(q("[data-embed-ft-mute-label]"), audio);
      startBtn.setAttribute("aria-pressed", String(running));
      const label = { running: "Pause", paused: "Resume", completed: "Start again", idle: "Start" }[lifecycle];
      startBtn.setAttribute("aria-label", label);
      setText(startLabelEl, label);
      setText(q("[data-mix-place]"), s.place.name);
      syncArt(artIdOf(s.place));
      setText(
        statusEl,
        {
          running: s.loading ? "Opening room…" : `Focusing · ${audio}`,
          paused: "Paused",
          completed: "Session complete",
          idle: `Ready · ${embedMin}m`
        }[lifecycle]
      );
    }

    startBtn.addEventListener("click", () => {
      const s = H.state;
      if (s.focusActive && (s.focusPaused || s.focusEndAt > Date.now())) {
        if (s.focusPaused || !s.playing) H.resumeFocusSession();
        else H.pauseFocusSession();
      } else {
        embedCompleted = false;
        H.startFocusSession(embedMin);
        window.HushTrack?.("tool_used", { tool: "embed_focus_timer", minutes: embedMin });
      }
      renderEmbed();
    });
    resetBtn.addEventListener("click", () => {
      embedCompleted = false;
      H.endFocusSession();
      renderEmbed();
      startBtn.focus({ preventScroll: true });
    });
    muteBtn.addEventListener("click", () => H.setMuted(!H.state.muted));

    document.addEventListener("hush:tick", renderEmbed);
    document.addEventListener("hush:change", renderEmbed);
    document.addEventListener("hush:focus-end", () => {
      embedCompleted = true;
      H.playChime();
      renderEmbed();
    });

    drop.select(embedMin);
    renderEmbed();
  }
})();

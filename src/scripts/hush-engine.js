// Hushfield Shared Web Audio Engine (centralized preview caps, focus session enforcement, crossfades, and noise synthesis).
(() => {
  const CAT = window.HUSH_CATALOG || { places: [], sounds: {} };
  const scriptEl = document.currentScript;
  const BASE = (scriptEl && scriptEl.dataset.assets) || "/assets/";
  const MAX_LAYERS = 4;
  const XFADE = 1.4;
  const DEFAULT_PREVIEW = 1800; // 30-minute daily web allowance
  const FADE_OUT = 6;
  const KEY = "hushfield.preview";

  const FOCUS_DURATIONS = [5, 10, 15, 20, 25, 30];
  const FOCUS_MAX_MS = 30 * 60 * 1000;
  const FOCUS_SESSION_KEY = "hushfield.focus_session";

  const focusOnly = document.body?.dataset?.focusSessionOnly === "true";
  const previewLimit = Number(document.body?.dataset?.previewLimit) || DEFAULT_PREVIEW;
  const storageKey = document.body?.dataset?.previewKey || KEY;

  const SYNTH_DEFS = {
    "synth:brown": { name: "Synthesized Brown Noise", short: "Deep low-frequency warmth" },
    "synth:pink": { name: "Synthesized Pink Noise", short: "Balanced, natural spectrum" },
    "synth:white": { name: "Synthesized White Noise", short: "Crisp full-spectrum masking" }
  };

  const placeById = Object.fromEntries(CAT.places.map((p) => [p.id, p]));
  const has = (obj, key) => obj != null && Object.prototype.hasOwnProperty.call(obj, key);
  const buffers = new Map();
  let ctx = null;
  let master = null;
  let analyser = null;
  let bus = null;

  const defaultPlaceId =
    (scriptEl && scriptEl.dataset.defaultPlace) ||
    document.body?.dataset?.defaultPlace ||
    "corner-table-rain-outside";

  const initialPlace = placeById[defaultPlaceId] || CAT.places[0] || {
    id: "custom",
    name: "Custom Room",
    short: "Custom ambient mix",
    intent: "relax",
    also: [],
    layers: [["synth:brown", 0.55]]
  };

  const state = {
    place: initialPlace,
    mix: initialPlace.layers.map(([id, vol]) => ({ id, vol })),
    playing: false,
    loading: false,
    hasPlayed: false,
    used: 0,
    limit: previewLimit,
    capped: false,
    fading: false,
    focusOnly,
    focusActive: false,
    focusPaused: false,
    focusRemainingMs: 0,
    focusEndAt: 0,
    focusMode: "single",
    focusPhase: "focus",
    focusCycle: 1,
    focusDurationMin: 25,
    focusElapsedSec: 0,
    muted: false,
    toneHz: 18000
  };

  function clampFocusMinutes(val) {
    const num = Math.round(Number(val));
    return Number.isFinite(num) ? Math.max(5, Math.min(30, num)) : 25;
  }

  function localDayKey(d = new Date()) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  let currentDay = localDayKey();

  function readSavedPreview(key) {
    try {
      const saved = JSON.parse(localStorage.getItem(key) || "null");
      if (!saved) return 0;
      const today = localDayKey();
      if (saved.day) {
        return saved.day === today ? Math.max(0, Number(saved.used) || 0) : 0;
      }
      if (saved.at && localDayKey(new Date(saved.at)) === today) {
        return Math.max(0, Number(saved.used) || 0);
      }
    } catch {}
    return 0;
  }

  function readSavedFocusSession() {
    try {
      const saved = JSON.parse(localStorage.getItem(FOCUS_SESSION_KEY) || "null");
      if (!saved) return null;
      const now = Date.now();
      const dur = clampFocusMinutes(saved.durationMin);
      const mode = saved.mode === "pomodoro" ? "pomodoro" : "single";
      const phase = mode === "pomodoro" && saved.phase === "break" ? "break" : "focus";
      const cycle = Math.max(1, Math.min(4, Math.round(Number(saved.cycle) || 1)));
      if (saved.paused) {
        const rem = Math.min(Math.max(0, Number(saved.remainingMs) || 0), FOCUS_MAX_MS);
        if (rem > 0) return { paused: true, remainingMs: rem, durationMin: dur, mode, phase, cycle };
        return null;
      }
      const maxAllowedEnd = now + FOCUS_MAX_MS;
      const endAt = Math.min(Number(saved.endAt) || 0, maxAllowedEnd);
      if (endAt > now) {
        // Restore reloaded running sessions in a clean paused state until user resumes audio
        return { paused: true, remainingMs: endAt - now, durationMin: dur, mode, phase, cycle };
      }
    } catch {}
    return null;
  }

  if (focusOnly) {
    const active = readSavedFocusSession();
    if (active) {
      state.focusActive = true;
      state.focusPaused = Boolean(active.paused);
      state.focusRemainingMs = active.remainingMs || 0;
      state.focusEndAt = active.endAt || 0;
      state.focusDurationMin = active.durationMin;
      state.focusMode = active.mode || "single";
      state.focusPhase = active.phase || "focus";
      state.focusCycle = active.cycle || 1;
    }
  } else {
    state.used = readSavedPreview(storageKey);
    state.capped = state.used >= state.limit;
  }

  function persist() {
    try {
      if (focusOnly) {
        if (state.focusActive && state.focusPaused && state.focusRemainingMs > 0) {
          localStorage.setItem(
            FOCUS_SESSION_KEY,
            JSON.stringify({
              paused: true,
              remainingMs: state.focusRemainingMs,
              durationMin: state.focusDurationMin,
              mode: state.focusMode,
              phase: state.focusPhase,
              cycle: state.focusCycle
            })
          );
        } else if (state.focusActive && !state.focusPaused && state.focusEndAt > Date.now()) {
          localStorage.setItem(
            FOCUS_SESSION_KEY,
            JSON.stringify({
              paused: false,
              endAt: state.focusEndAt,
              durationMin: state.focusDurationMin,
              mode: state.focusMode,
              phase: state.focusPhase,
              cycle: state.focusCycle
            })
          );
        } else {
          localStorage.removeItem(FOCUS_SESSION_KEY);
        }
      } else {
        localStorage.setItem(storageKey, JSON.stringify({ used: state.used, day: currentDay, at: Date.now() }));
      }
    } catch {}
  }

  let clock = null;
  let lastT = 0;
  let switchSeq = 0;

  const emit = (name = "hush:change") =>
    document.dispatchEvent(new CustomEvent(name, { detail: api.state }));

  function ensureCtx() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    master.connect(analyser).connect(ctx.destination);
  }

  function createSynthBuffer(kind) {
    const sampleRate = ctx.sampleRate || 48000;
    const length = sampleRate * 4;
    const buffer = ctx.createBuffer(2, length, sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      if (kind === "synth:white") {
        for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * 0.28;
      } else if (kind === "synth:pink") {
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
          b6 = white * 0.115926;
        }
      } else {
        let lastOut = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          lastOut = (lastOut + 0.02 * white) / 1.02;
          data[i] = lastOut * 1.8;
        }
      }
      const fade = 2048;
      for (let i = 0; i < fade; i++) {
        const t = i / fade;
        data[i] = data[i] * t + data[length - fade + i] * (1 - t);
      }
    }
    return Promise.resolve(buffer);
  }

  function dbToLinearGain(db) {
    return Number.isFinite(db) ? Math.pow(10, db / 20) : 1;
  }

  function getCalibrationDb(id) {
    if (!id || id.startsWith("synth:")) return 0;
    return has(CAT.sounds, id) && Number.isFinite(CAT.sounds[id].calDb) ? CAT.sounds[id].calDb : 0;
  }

  function calculateTrackGain(id, vol) {
    const v = Math.max(0, Math.min(1, Number(vol) || 0));
    const c = dbToLinearGain(getCalibrationDb(id));
    if (v <= 0.7) return v * c;
    return 0.7 * c + ((v - 0.7) / 0.3) * (1.0 - 0.7 * c);
  }

  function calculateHeadroomGain(count) {
    const safe = Math.max(1, Math.trunc(Number(count) || 1));
    return 1 / Math.sqrt(safe);
  }

  function load(id) {
    if (!buffers.has(id)) {
      const p = id.startsWith("synth:")
        ? createSynthBuffer(id)
        : fetch(`${BASE}sounds/${id}.m4a`)
            .then((r) => {
              if (!r.ok) throw new Error(`HTTP ${r.status} for ${id}`);
              return r.arrayBuffer();
            })
            .then((b) => new Promise((res, rej) => ctx.decodeAudioData(b, res, rej)));
      const cached = p.catch((err) => {
        if (buffers.get(id) === cached) buffers.delete(id);
        throw err;
      });
      buffers.set(id, cached);
    }
    return buffers.get(id);
  }

  function makeBus() {
    const g = ctx.createGain();
    g.gain.value = 0;
    g.connect(master);
    return { gain: g, layers: new Map() };
  }

  function retireBus(b, fadeSec = XFADE / 3) {
    if (!b) return;
    if (fadeSec > 0 && ctx && ctx.state === "running") {
      b.gain.gain.cancelScheduledValues(ctx.currentTime);
      b.gain.gain.setValueAtTime(b.gain.gain.value, ctx.currentTime);
      b.gain.gain.setTargetAtTime(0, ctx.currentTime, fadeSec);
      setTimeout(() => {
        b.layers.forEach((L) => {
          try { L.src.stop(); } catch {}
        });
        b.layers.clear();
        try { b.gain.disconnect(); } catch {}
      }, Math.max(150, fadeSec * 6000));
    } else {
      b.layers.forEach((L) => {
        try { L.src.stop(); } catch {}
      });
      b.layers.clear();
      try { b.gain.disconnect(); } catch {}
    }
  }

  async function startLayer(b, id, vol) {
    const buf = await load(id);
    if (b !== bus) return;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const trim = id.startsWith("synth:") ? 0 : 0.03;
    src.loopStart = trim;
    src.loopEnd = Math.max(0.1, buf.duration - trim);

    const g = ctx.createGain();
    g.gain.value = 0;

    let head = src;
    let filter = null;
    if (id.startsWith("synth:")) {
      filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = state.toneHz;
      src.connect(filter);
      head = filter;
    }
    head.connect(g).connect(b.gain);

    src.start(0, trim + Math.random() * (buf.duration * 0.5));
    g.gain.setTargetAtTime(calculateTrackGain(id, vol), ctx.currentTime, 0.35);
    b.layers.set(id, { src, g, filter });
  }

  function stopLayer(b, id, t = 0.25) {
    const L = b.layers.get(id);
    if (!L) return;
    L.g.gain.setTargetAtTime(0, ctx.currentTime, t);
    L.src.stop(ctx.currentTime + t * 6);
    b.layers.delete(id);
  }

  async function enter(mix) {
    ensureCtx();
    const seq = ++switchSeq;
    state.loading = true;
    emit();
    const old = bus;
    bus = makeBus();
    const mine = bus;
    if (old) retireBus(old, XFADE / 3);
    const results = await Promise.allSettled(mix.map((l) => startLayer(mine, l.id, l.vol)));
    results.forEach((r) => {
      if (r.status === "rejected") console.warn("Hushfield: could not load a layer", r.reason);
    });
    if (mine !== bus || seq !== switchSeq) {
      retireBus(mine, 0);
      return;
    }
    if (mine.layers.size === 0) {
      retireBus(mine, 0);
      bus = null;
      state.loading = false;
      state.playing = false;
      clearInterval(clock);
      emit();
      document.dispatchEvent(new CustomEvent("hush:error", { detail: { message: "Could not load audio." } }));
      return;
    }
    const now = ctx.currentTime;
    const headroom = calculateHeadroomGain(mine.layers.size);
    mine.gain.gain.setTargetAtTime(headroom, now, XFADE / 3);
    state.loading = false;
    state.playing = true;
    lastT = performance.now();
    emit();
  }

  function startClock() {
    clearInterval(clock);
    lastT = performance.now();
    clock = setInterval(() => {
      const nowMs = Date.now();
      const nowPerf = performance.now();

      if (focusOnly) {
        if (state.focusPaused) return;
        if (!state.focusActive || nowMs >= state.focusEndAt) {
          clearInterval(clock);
          state.focusActive = false;
          state.focusPaused = false;
          state.focusRemainingMs = 0;
          state.focusEndAt = 0;
          persist();
          api.pause(1.0);
          document.dispatchEvent(new CustomEvent("hush:focus-end", { detail: api.state }));
          return;
        }
        const leftSec = (state.focusEndAt - nowMs) / 1000;
        state.focusElapsedSec = Math.max(0, state.focusDurationMin * 60 - leftSec);
        if (leftSec <= 4 && !state.fading && state.playing) {
          state.fading = true;
          if (!state.muted && master.gain.value > 0.0001) {
            master.gain.cancelScheduledValues(ctx.currentTime);
            master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
            master.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + Math.max(0.5, leftSec));
          }
        }
        emit("hush:tick");
        return;
      }

      const today = localDayKey();
      if (!focusOnly && today !== currentDay) {
        currentDay = today;
        state.used = 0;
        state.capped = false;
        state.fading = false;
        persist();
        emit();
        emit("hush:tick");
      }

      if (!state.loading && state.playing && (!ctx || ctx.state === "running")) {
        state.used = Math.min(state.limit, state.used + (nowPerf - lastT) / 1000);
        persist();
      }
      lastT = nowPerf;

      const left = state.limit - state.used;
      if (left <= FADE_OUT && !state.fading && state.playing) {
        state.fading = true;
        if (!state.muted && master.gain.value > 0.0001) {
          master.gain.cancelScheduledValues(ctx.currentTime);
          master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
          master.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + Math.max(0.5, left));
        }
      }

      if (left <= 0) {
        api.pause(0.1);
        state.capped = true;
        persist();
        emit();
        document.dispatchEvent(new CustomEvent("hush:capped", { detail: api.state }));
        return;
      }

      emit("hush:tick");
    }, 250);
  }

  const api = {
    catalog: CAT,
    synthDefs: SYNTH_DEFS,
    MAX_LAYERS,
    PREVIEW: state.limit,
    FOCUS_DURATIONS,
    getSoundMeta(id) {
      return (has(SYNTH_DEFS, id) && SYNTH_DEFS[id]) || (has(CAT.sounds, id) && CAT.sounds[id]) || { name: id, short: "" };
    },
    get state() {
      const effectiveEndAt =
        state.focusOnly && state.focusActive && state.focusPaused
          ? Date.now() + state.focusRemainingMs
          : state.focusEndAt;
      return {
        ...state,
        storageKey,
        focusEndAt: effectiveEndAt,
        mix: state.mix.map((l) => ({ ...l }))
      };
    },
    level() {
      if (!analyser || !state.playing) return 0;
      const a = new Uint8Array(analyser.fftSize);
      analyser.getByteTimeDomainData(a);
      let s = 0;
      for (const v of a) {
        const x = (v - 128) / 128;
        s += x * x;
      }
      return Math.min(1, Math.sqrt(s / a.length) * 4);
    },
    setFocusMode(mode) {
      state.focusMode = mode === "pomodoro" ? "pomodoro" : "single";
      state.focusPhase = "focus";
      state.focusCycle = 1;
      if (state.focusMode === "pomodoro") {
        state.focusDurationMin = 25;
      }
      emit();
    },
    setMuted(muted) {
      state.muted = Boolean(muted);
      if (master && ctx) {
        master.gain.cancelScheduledValues(ctx.currentTime);
        master.gain.setTargetAtTime(state.muted ? 0 : 1, ctx.currentTime, 0.08);
      }
      emit();
    },
    async startFocusSession(minutes, opts = {}) {
      const valid = opts.mode === "pomodoro" || state.focusMode === "pomodoro" ? 25 : clampFocusMinutes(minutes);
      if (opts.mode) state.focusMode = opts.mode === "pomodoro" ? "pomodoro" : "single";
      state.focusPhase = "focus";
      if (opts.cycle) state.focusCycle = Math.max(1, Math.min(4, Math.round(Number(opts.cycle))));
      state.focusDurationMin = valid;
      state.focusActive = true;
      state.focusPaused = false;
      state.focusRemainingMs = 0;
      state.focusEndAt = Math.min(Date.now() + valid * 60000, Date.now() + FOCUS_MAX_MS);
      persist();
      return api.play();
    },
    startBreakSession(minutes = 5, cycle = state.focusCycle) {
      if (!focusOnly) return;
      const valid = clampFocusMinutes(minutes);
      state.focusMode = "pomodoro";
      state.focusPhase = "break";
      state.focusCycle = Math.max(1, Math.min(4, Math.round(Number(cycle) || 1)));
      state.focusDurationMin = valid;
      state.focusActive = true;
      state.focusPaused = false;
      state.focusRemainingMs = 0;
      state.focusEndAt = Math.min(Date.now() + valid * 60000, Date.now() + FOCUS_MAX_MS);
      persist();
      startClock();
      emit();
    },
    pauseFocusSession(fadeSec = 0.14) {
      if (!focusOnly || !state.focusActive || state.focusPaused) return;
      api.pause(fadeSec);
    },
    async resumeFocusSession() {
      if (!focusOnly || !state.focusActive) return;
      if (state.focusPhase === "break") {
        if (state.focusPaused) {
          const left = Math.min(Math.max(0, state.focusRemainingMs), FOCUS_MAX_MS);
          if (left <= 0) {
            api.endFocusSession();
            return;
          }
          state.focusEndAt = Date.now() + left;
          state.focusPaused = false;
          state.focusRemainingMs = 0;
          persist();
        }
        startClock();
        emit();
        return;
      }
      return api.play();
    },
    endFocusSession() {
      switchSeq++;
      state.focusActive = false;
      state.focusPaused = false;
      state.focusRemainingMs = 0;
      state.focusEndAt = 0;
      state.focusPhase = "focus";
      state.focusCycle = 1;
      persist();
      if (ctx && (state.playing || state.loading)) {
        api.pause(0.25);
      } else {
        state.playing = false;
        state.loading = false;
        state.fading = false;
        clearInterval(clock);
        emit();
      }
    },
    async play(placeId, customMix) {
      if (focusOnly) {
        if (!state.focusActive) {
          state.focusEndAt = 0;
          state.focusRemainingMs = 0;
          state.focusPaused = false;
          persist();
          document.dispatchEvent(new CustomEvent("hush:focus-required", { detail: api.state }));
          return;
        }
        if (state.focusPaused) {
          const left = Math.min(Math.max(0, state.focusRemainingMs), FOCUS_MAX_MS);
          if (left <= 0) {
            api.endFocusSession();
            return;
          }
          state.focusEndAt = Date.now() + left;
          state.focusPaused = false;
          state.focusRemainingMs = 0;
          persist();
        } else if (Date.now() >= state.focusEndAt) {
          state.focusActive = false;
          state.focusEndAt = 0;
          persist();
          document.dispatchEvent(new CustomEvent("hush:focus-required", { detail: api.state }));
          return;
        }
      }
      if (!focusOnly && state.capped) {
        document.dispatchEvent(new CustomEvent("hush:capped", { detail: api.state }));
        return;
      }
      ensureCtx();
      if (ctx.state === "suspended" || ctx.state === "interrupted") await ctx.resume();
      const targetPlace = placeId && has(placeById, placeId) ? placeById[placeId] : null;
      const switching = Boolean(targetPlace && targetPlace.id !== state.place.id) || Boolean(customMix);
      if (targetPlace) state.place = targetPlace;
      if (customMix && customMix.length) {
        state.mix = customMix.slice(0, MAX_LAYERS);
      } else if (targetPlace && switching) {
        state.mix = targetPlace.layers.map(([id, vol]) => ({ id, vol }));
      }
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(state.muted ? 0 : 1, ctx.currentTime, 0.2);
      state.fading = false;
      state.hasPlayed = true;
      startClock();
      document.dispatchEvent(new CustomEvent("hush:play", { detail: api.state }));
      if (switching || !bus) {
        await enter(state.mix);
      } else {
        state.playing = true;
        emit();
      }
    },
    pause(fadeSec = 0.14) {
      if (focusOnly && state.focusActive && !state.focusPaused) {
        const left = Math.max(0, state.focusEndAt - Date.now());
        if (left <= 0) {
          api.endFocusSession();
          return;
        }
        state.focusRemainingMs = left;
        state.focusPaused = true;
        state.focusEndAt = 0;
      }
      if (!ctx || (!state.playing && !state.loading)) {
        clearInterval(clock);
        if (focusOnly && state.focusActive) {
          state.playing = false;
          state.loading = false;
          persist();
          emit();
        }
        return;
      }
      switchSeq++;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
      master.gain.setTargetAtTime(0, ctx.currentTime, fadeSec);
      state.playing = false;
      state.loading = false;
      state.fading = false;
      clearInterval(clock);
      persist();
      setTimeout(() => {
        if (!state.playing && !state.loading && ctx && ctx.state === "running") ctx.suspend();
      }, Math.max(500, fadeSec * 4000));
      emit();
    },
    toggle() {
      return state.playing ? api.pause() : api.play();
    },
    surprise(intent) {
      const pool = CAT.places.filter(
        (p) => p.id !== state.place.id && (!intent || p.intent === intent || p.also.includes(intent))
      );
      const primary = pool.filter((p) => p.intent === intent);
      const from = primary.length ? primary : pool;
      if (!from.length) return api.play();
      return api.play(from[Math.floor(Math.random() * from.length)].id);
    },
    setVolume(id, vol) {
      const clamped = Math.max(0, Math.min(1, Number(vol)));
      const l = state.mix.find((x) => x.id === id);
      if (!l) return;
      l.vol = clamped;
      const L = bus && bus.layers.get(id);
      if (L) L.g.gain.setTargetAtTime(calculateTrackGain(id, clamped), ctx.currentTime, 0.05);
      emit();
    },
    setTone(hz) {
      state.toneHz = Math.max(250, Math.min(18000, Number(hz)));
      if (bus) {
        bus.layers.forEach((L) => {
          if (L.filter) L.filter.frequency.setTargetAtTime(state.toneHz, ctx.currentTime, 0.08);
        });
      }
      emit();
    },
    addLayer(id, vol = 0.4) {
      if (state.mix.length >= MAX_LAYERS || state.mix.some((l) => l.id === id)) return;
      state.mix.push({ id, vol });
      if (bus) {
        if (state.playing) {
          startLayer(bus, id, vol);
          bus.gain.gain.setTargetAtTime(calculateHeadroomGain(state.mix.length), ctx.currentTime, 0.15);
        } else {
          retireBus(bus, 0.02);
          bus = null;
        }
      }
      emit();
    },
    removeLayer(id) {
      if (state.mix.length <= 1) return;
      state.mix = state.mix.filter((l) => l.id !== id);
      if (bus) {
        stopLayer(bus, id);
        bus.gain.gain.setTargetAtTime(calculateHeadroomGain(state.mix.length), ctx.currentTime, 0.15);
      }
      emit();
    },
    resetMix() {
      const orig = state.place.layers.map(([id, vol]) => ({ id, vol }));
      if (bus && !state.playing) {
        retireBus(bus, 0.02);
        bus = null;
      } else {
        state.mix.filter((l) => !orig.some((o) => o.id === l.id)).forEach((l) => bus && stopLayer(bus, l.id));
        orig.forEach((o) => {
          if (!state.mix.some((l) => l.id === o.id) && bus && state.playing) {
            startLayer(bus, o.id, o.vol);
          } else {
            const L = bus && bus.layers.get(o.id);
            if (L) L.g.gain.setTargetAtTime(calculateTrackGain(o.id, o.vol), ctx.currentTime, 0.1);
          }
        });
        if (bus) {
          bus.gain.gain.setTargetAtTime(calculateHeadroomGain(orig.length), ctx.currentTime, 0.15);
        }
      }
      state.mix = orig;
      emit();
    },
    exportMixUrl(basePath = "/mix/") {
      const encoded = state.mix.map((l) => `${l.id}:${Math.round(l.vol * 100)}`).join(",");
      const url = new URL(basePath, location.origin);
      url.searchParams.set("p", state.place.id);
      url.searchParams.set("m", encoded);
      return url.toString();
    },
    setVirtualPlace(id, name, layers, artId = state.place.id) {
      state.place = { id, artId, name, short: "", intent: "relax", also: [], layers };
      state.mix = layers.map(([lid, vol]) => ({ id: lid, vol }));
      if (bus && !state.playing) {
        retireBus(bus, 0.02);
        bus = null;
      }
      emit();
      return api.state;
    },
    importFromQuery(search = location.search) {
      const params = new URLSearchParams(search);
      const p = params.get("p");
      const m = params.get("m");
      if (p && has(placeById, p)) {
        state.place = placeById[p];
        state.mix = state.place.layers.map(([id, vol]) => ({ id, vol }));
      } else if (p && p.startsWith("sound-")) {
        const sid = p.slice(6);
        if (has(CAT.sounds, sid) || has(SYNTH_DEFS, sid)) {
          const matched = CAT.places.find((pl) => pl.layers.some(([lid]) => lid === sid));
          const meta = api.getSoundMeta(sid);
          const layerId = meta.synth || sid;
          state.place = {
            id: p,
            artId: matched ? matched.id : initialPlace.id,
            name: meta.name || sid,
            short: meta.short || "",
            intent: matched ? matched.intent : "relax",
            also: [],
            layers: [[layerId, 0.65]]
          };
          state.mix = state.place.layers.map(([id, vol]) => ({ id, vol }));
        }
      }
      if (m) {
        const parsed = m
          .split(",")
          .map((pair) => {
            const lastColon = pair.lastIndexOf(":");
            const id = lastColon > 0 ? pair.slice(0, lastColon) : pair;
            const pct = lastColon > 0 ? pair.slice(lastColon + 1) : "50";
            if (!id || (!has(CAT.sounds, id) && !has(SYNTH_DEFS, id))) return null;
            const resolvedId = (has(CAT.sounds, id) && CAT.sounds[id].synth) || id;
            const vol = Math.max(0.05, Math.min(1, (Number(pct) || 50) / 100));
            return { id: resolvedId, vol };
          })
          .filter(Boolean)
          .slice(0, MAX_LAYERS);
        if (parsed.length) state.mix = parsed;
      }
      emit();
      return api.state;
    },
    async playChime() {
      try {
        ensureCtx();
        if (ctx.state === "suspended" || ctx.state === "interrupted") await ctx.resume();
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = 528;
        g.gain.setValueAtTime(0.001, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 0.05);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.4);
        osc.connect(g).connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 1.5);
      } catch {}
    }
  };

  if (!focusOnly) {
    const syncDailyAllowance = () => {
      const today = localDayKey();
      if (today !== currentDay) {
        currentDay = today;
        state.used = 0;
        state.capped = false;
        state.fading = false;
        persist();
      } else {
        state.used = readSavedPreview(storageKey);
        state.capped = state.used >= state.limit;
      }
      if (state.capped && state.playing) {
        api.pause(0.1);
        emit();
        document.dispatchEvent(new CustomEvent("hush:capped", { detail: api.state }));
      } else {
        emit();
        emit("hush:tick");
      }
    };

    window.addEventListener("storage", (e) => {
      if (e.key === storageKey) syncDailyAllowance();
    });
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) {
        syncDailyAllowance();
        if (state.playing && ctx && (ctx.state === "interrupted" || ctx.state === "suspended")) {
          ctx.resume().catch(() => {});
        }
      }
    });
    window.addEventListener("focus", syncDailyAllowance);
  }

  window.Hush = api;
})();

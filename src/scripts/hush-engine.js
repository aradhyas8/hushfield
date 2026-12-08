// Hushfield Shared Web Audio Engine (centralized preview caps, crossfades, and noise synthesis).
(() => {
  const CAT = window.HUSH_CATALOG || { places: [], sounds: {} };
  const scriptEl = document.currentScript;
  const BASE = (scriptEl && scriptEl.dataset.assets) || "/assets/";
  const MAX_LAYERS = 4;
  const XFADE = 1.4;
  const DEFAULT_PREVIEW = 150; // 2.5-minute web preview
  const FADE_OUT = 6;          // 6-second gentle fade-out at end
  const DAY_MS = 864e5;
  const KEY = "hushfield.preview";

  const previewLimit = Number(document.body?.dataset?.previewLimit) || DEFAULT_PREVIEW;
  const storageKey = document.body?.dataset?.previewKey || KEY;

  const SYNTH_DEFS = {
    "synth:brown": { name: "Synthesized Brown Noise", short: "Deep low-frequency warmth" },
    "synth:pink": { name: "Synthesized Pink Noise", short: "Balanced, natural spectrum" },
    "synth:white": { name: "Synthesized White Noise", short: "Crisp full-spectrum masking" }
  };

  const placeById = Object.fromEntries(CAT.places.map((p) => [p.id, p]));
  const buffers = new Map();
  let ctx = null;
  let master = null;
  let analyser = null;
  let bus = null;
  let timerEndAt = 0;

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
    timerEndsAt: 0,
    toneHz: 18000
  };

  // Persist preview usage across pages & reloads (24h window)
  function readSaved(key) {
    try {
      const saved = JSON.parse(localStorage.getItem(key) || "null");
      if (saved && Date.now() - saved.at < DAY_MS) return Number(saved.used) || 0;
    } catch {}
    return 0;
  }

  state.used = readSaved(storageKey);
  state.capped = state.used >= state.limit;

  function persist() {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ used: state.used, at: Date.now() }));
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

  function load(id) {
    if (!buffers.has(id)) {
      if (id.startsWith("synth:")) {
        buffers.set(id, createSynthBuffer(id));
      } else {
        buffers.set(
          id,
          fetch(`${BASE}sounds/${id}.m4a`)
            .then((r) => {
              if (!r.ok) throw new Error(id);
              return r.arrayBuffer();
            })
            .then((b) => new Promise((res, rej) => ctx.decodeAudioData(b, res, rej)))
        );
      }
    }
    return buffers.get(id);
  }

  function makeBus() {
    const g = ctx.createGain();
    g.gain.value = 0;
    g.connect(master);
    return { gain: g, layers: new Map() };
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
    g.gain.setTargetAtTime(vol, ctx.currentTime, 0.35);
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
    try {
      await Promise.all(mix.map((l) => startLayer(mine, l.id, l.vol)));
    } catch (e) {
      console.warn("Hushfield: could not load a layer", e);
    }
    if (mine !== bus || seq !== switchSeq) return;
    const now = ctx.currentTime;
    mine.gain.gain.setTargetAtTime(1, now, XFADE / 3);
    if (old) {
      old.gain.gain.setTargetAtTime(0, now, XFADE / 3);
      setTimeout(
        () => old.layers.forEach((L) => { try { L.src.stop(); } catch {} }),
        XFADE * 3000
      );
    }
    state.loading = false;
    emit();
  }

  function startClock() {
    clearInterval(clock);
    lastT = performance.now();
    clock = setInterval(() => {
      const now = performance.now();
      if (!state.loading && state.playing) {
        state.used = Math.min(state.limit, state.used + (now - lastT) / 1000);
        persist();
      }
      lastT = now;

      const left = state.limit - state.used;
      if (left <= FADE_OUT && !state.fading && state.playing) {
        state.fading = true;
        master.gain.cancelScheduledValues(ctx.currentTime);
        master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
        master.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + Math.max(0.5, left));
      }

      if (left <= 0) {
        api.pause(0.1);
        state.capped = true;
        persist();
        emit();
        document.dispatchEvent(new CustomEvent("hush:capped", { detail: api.state }));
        return;
      }

      if (timerEndAt && Date.now() >= timerEndAt) {
        timerEndAt = 0;
        state.timerEndsAt = 0;
        api.pause(1.8);
        document.dispatchEvent(new CustomEvent("hush:timer-end"));
      }

      emit("hush:tick");
    }, 250);
  }

  const api = {
    catalog: CAT,
    synthDefs: SYNTH_DEFS,
    MAX_LAYERS,
    PREVIEW: state.limit,
    getSoundMeta(id) {
      return SYNTH_DEFS[id] || CAT.sounds[id] || { name: id, short: "" };
    },
    get state() {
      return {
        ...state,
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
    async play(placeId, customMix) {
      if (state.capped) {
        document.dispatchEvent(new CustomEvent("hush:capped", { detail: api.state }));
        return;
      }
      ensureCtx();
      if (ctx.state === "suspended") await ctx.resume();
      const targetPlace = placeId && placeById[placeId] ? placeById[placeId] : null;
      const switching = Boolean(targetPlace && targetPlace.id !== state.place.id) || Boolean(customMix);
      if (targetPlace) state.place = targetPlace;
      if (customMix && customMix.length) {
        state.mix = customMix.slice(0, MAX_LAYERS);
      } else if (targetPlace && switching) {
        state.mix = targetPlace.layers.map(([id, vol]) => ({ id, vol }));
      }
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(1, ctx.currentTime, 0.2);
      state.playing = true;
      state.fading = false;
      state.hasPlayed = true;
      startClock();
      document.dispatchEvent(new CustomEvent("hush:play", { detail: api.state }));
      if (switching || !bus) await enter(state.mix);
      else emit();
    },
    pause(fadeSec = 0.14) {
      if (!ctx || !state.playing) return;
      master.gain.setTargetAtTime(0, ctx.currentTime, fadeSec);
      state.playing = false;
      state.fading = false;
      clearInterval(clock);
      persist();
      setTimeout(() => {
        if (!state.playing && ctx && ctx.state === "running") ctx.suspend();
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
      if (L) L.g.gain.setTargetAtTime(clamped, ctx.currentTime, 0.05);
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
      if (bus && state.playing) startLayer(bus, id, vol);
      emit();
    },
    removeLayer(id) {
      if (state.mix.length <= 1) return;
      state.mix = state.mix.filter((l) => l.id !== id);
      if (bus) stopLayer(bus, id);
      emit();
    },
    resetMix() {
      const orig = state.place.layers.map(([id, vol]) => ({ id, vol }));
      state.mix.filter((l) => !orig.some((o) => o.id === l.id)).forEach((l) => bus && stopLayer(bus, l.id));
      orig.forEach((o) => {
        if (!state.mix.some((l) => l.id === o.id) && bus && state.playing) {
          startLayer(bus, o.id, o.vol);
        } else {
          const L = bus && bus.layers.get(o.id);
          if (L) L.g.gain.setTargetAtTime(o.vol, ctx.currentTime, 0.1);
        }
      });
      state.mix = orig;
      emit();
    },
    setSleepTimer(minutes) {
      if (!minutes || minutes <= 0) {
        timerEndAt = 0;
        state.timerEndsAt = 0;
        emit();
        return;
      }
      timerEndAt = Date.now() + minutes * 60000;
      state.timerEndsAt = timerEndAt;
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
      emit();
      return api.state;
    },
    importFromQuery(search = location.search) {
      const params = new URLSearchParams(search);
      const p = params.get("p");
      const m = params.get("m");
      if (p && placeById[p]) {
        state.place = placeById[p];
        state.mix = state.place.layers.map(([id, vol]) => ({ id, vol }));
      }
      if (m) {
        const parsed = m
          .split(",")
          .map((pair) => {
            const lastColon = pair.lastIndexOf(":");
            const id = lastColon > 0 ? pair.slice(0, lastColon) : pair;
            const pct = lastColon > 0 ? pair.slice(lastColon + 1) : "50";
            if (!id || (!CAT.sounds[id] && !SYNTH_DEFS[id])) return null;
            const vol = Math.max(0.05, Math.min(1, (Number(pct) || 50) / 100));
            return { id, vol };
          })
          .filter(Boolean)
          .slice(0, MAX_LAYERS);
        if (parsed.length) state.mix = parsed;
      }
      emit();
      return api.state;
    }
  };

  window.Hush = api;
})();

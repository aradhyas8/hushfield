// Hushfield web listening engine: plays real app layers with Web Audio.
// One bus per place; switching places crossfades buses. State changes fire `hush:change` on document.
(() => {
  const CAT = window.HUSH_CATALOG;
  const BASE = document.currentScript.dataset.assets; // e.g. "../../assets/"
  const MAX_LAYERS = 4;
  const XFADE = 1.4;     // seconds between places
  const PREVIEW = 60;    // seconds of listening the website gives, per visitor per day
  const FADE_OUT = 6;    // the preview fades out over its last seconds
  const KEY = 'hushfield.preview';

  const placeById = Object.fromEntries(CAT.places.map(p => [p.id, p]));
  const buffers = new Map();
  let ctx, master, analyser, bus = null;
  let state = {
    place: placeById['corner-table-rain-outside'] || CAT.places[0],
    mix: [],            // [{id, vol}] for the current place, editable
    playing: false,
    loading: false,
    used: 0, capped: false, fading: false,
  };
  // Remember how much preview a visitor has used today, so a reload doesn't reset it.
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved && Date.now() - saved.at < 864e5) { state.used = saved.used; state.capped = saved.used >= PREVIEW; }
  } catch {}
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify({ used: state.used, at: Date.now() })); } catch {} };
  state.mix = state.place.layers.map(([id, vol]) => ({ id, vol }));
  let clock = 0, lastT = 0;

  const emit = () => document.dispatchEvent(new CustomEvent('hush:change', { detail: api.state }));

  function ensureCtx() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    master.connect(analyser).connect(ctx.destination);
  }

  function load(id) {
    if (!buffers.has(id)) {
      buffers.set(id, fetch(`${BASE}sounds/${id}.m4a`)
        .then(r => { if (!r.ok) throw new Error(id); return r.arrayBuffer(); })
        .then(b => new Promise((res, rej) => ctx.decodeAudioData(b, res, rej))));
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
    if (b !== bus) return; // place changed while loading
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    // Skip AAC priming/padding at the edges so the loop seam stays clean.
    src.loopStart = 0.03;
    src.loopEnd = Math.max(0.1, buf.duration - 0.03);
    const g = ctx.createGain();
    g.gain.value = 0;
    src.connect(g).connect(b.gain);
    src.start(0, 0.03 + Math.random() * (buf.duration * 0.6));
    g.gain.setTargetAtTime(vol, ctx.currentTime, 0.35);
    b.layers.set(id, { src, g });
  }

  function stopLayer(b, id, t = 0.25) {
    const L = b.layers.get(id);
    if (!L) return;
    L.g.gain.setTargetAtTime(0, ctx.currentTime, t);
    L.src.stop(ctx.currentTime + t * 6);
    b.layers.delete(id);
  }

  async function enter(place, mix) {
    ensureCtx();
    state.loading = true; emit();
    const old = bus;
    bus = makeBus();
    const mine = bus;
    try {
      await Promise.all(mix.map(l => startLayer(mine, l.id, l.vol)));
    } catch (e) {
      console.warn('Hushfield: could not load a layer', e);
    }
    if (mine !== bus) return;
    const now = ctx.currentTime;
    mine.gain.gain.setTargetAtTime(1, now, XFADE / 3);
    if (old) {
      old.gain.gain.setTargetAtTime(0, now, XFADE / 3);
      setTimeout(() => old.layers.forEach((L) => { try { L.src.stop(); } catch {} }), XFADE * 3000);
    }
    state.loading = false; emit();
  }

  const api = {
    catalog: CAT,
    get state() { return { ...state, mix: state.mix.map(l => ({ ...l })) }; },
    level() {
      if (!analyser || !state.playing) return 0;
      const a = new Uint8Array(analyser.fftSize);
      analyser.getByteTimeDomainData(a);
      let s = 0; for (const v of a) { const x = (v - 128) / 128; s += x * x; }
      return Math.min(1, Math.sqrt(s / a.length) * 4);
    },
    async play(placeId) {
      if (state.capped) { document.dispatchEvent(new CustomEvent('hush:capped')); return; }
      ensureCtx();
      if (ctx.state === 'suspended') await ctx.resume();
      const switching = placeId && placeId !== state.place.id;
      if (switching) {
        state.place = placeById[placeId];
        state.mix = state.place.layers.map(([id, vol]) => ({ id, vol }));
      }
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(1, ctx.currentTime, 0.2);
      state.playing = true; state.fading = false;
      startClock();
      document.dispatchEvent(new CustomEvent('hush:play'));
      if (switching || !bus) await enter(state.place, state.mix); else emit();
    },
    pause() {
      if (!ctx || !state.playing) return;
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
      state.playing = false; state.fading = false;
      clearInterval(clock); persist();
      setTimeout(() => { if (!state.playing) ctx.suspend(); }, 600);
      emit();
    },
    toggle() { return state.playing ? api.pause() : api.play(); },
    surprise(intent) {
      const pool = CAT.places.filter(p => p.id !== state.place.id &&
        (!intent || p.intent === intent || p.also.includes(intent)));
      const primary = pool.filter(p => p.intent === intent);
      const from = primary.length ? primary : pool;
      return api.play(from[Math.floor(Math.random() * from.length)].id);
    },
    setVolume(id, vol) {
      const l = state.mix.find(x => x.id === id);
      if (!l) return;
      l.vol = vol;
      const L = bus && bus.layers.get(id);
      if (L) L.g.gain.setTargetAtTime(vol, ctx.currentTime, 0.05);
      emit();
    },
    addLayer(id) {
      if (state.mix.length >= MAX_LAYERS || state.mix.some(l => l.id === id)) return;
      state.mix.push({ id, vol: 0.4 });
      if (bus && state.playing) startLayer(bus, id, 0.4);
      emit();
    },
    removeLayer(id) {
      if (state.mix.length <= 1) return;
      state.mix = state.mix.filter(l => l.id !== id);
      if (bus) stopLayer(bus, id);
      emit();
    },
    resetMix() {
      const orig = state.place.layers.map(([id, vol]) => ({ id, vol }));
      state.mix.filter(l => !orig.some(o => o.id === l.id)).forEach(l => bus && stopLayer(bus, l.id));
      orig.forEach(o => {
        if (!state.mix.some(l => l.id === o.id) && bus && state.playing) startLayer(bus, o.id, o.vol);
        else { const L = bus && bus.layers.get(o.id); if (L) L.g.gain.setTargetAtTime(o.vol, ctx.currentTime, 0.1); }
      });
      state.mix = orig; emit();
    },
    MAX_LAYERS, PREVIEW,
  };
  // Preview clock: counts real listening time; fades and stops at PREVIEW seconds.
  function startClock() {
    clearInterval(clock);
    lastT = performance.now();
    clock = setInterval(() => {
      const now = performance.now();
      if (!state.loading) state.used = Math.min(PREVIEW, state.used + (now - lastT) / 1000);
      lastT = now;
      const left = PREVIEW - state.used;
      if (left <= FADE_OUT && !state.fading) {
        state.fading = true;
        master.gain.cancelScheduledValues(ctx.currentTime);
        master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
        master.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + Math.max(0.5, left));
      }
      if (left <= 0) {
        api.pause();
        state.capped = true; persist(); emit();
        document.dispatchEvent(new CustomEvent('hush:capped'));
        return;
      }
      emit();
    }, 250);
  }
  window.Hush = api;
})();

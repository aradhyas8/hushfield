import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { SOUNDS, getClientCatalog } from "../src/data/catalog.mjs";

function loadEngine({ fetchImpl, initialCtxState = "running" } = {}) {
  const engineCode = fs.readFileSync(path.resolve("dist/scripts/hush-engine.js"), "utf8");
  const catalog = getClientCatalog();
  const events = [];
  const listeners = new Map();
  const winListeners = new Map();
  const storage = new Map();
  const sources = [];
  const oscillators = [];
  const gainNodes = [];
  let ctxCount = 0;

  function makeParam(initial = 1) {
    const ops = [];
    return {
      value: initial,
      ops,
      setValueAtTime(v, t) {
        this.value = v;
        ops.push(["setValueAtTime", v, t]);
      },
      setTargetAtTime(v, t, tc) {
        this.value = v;
        ops.push(["setTargetAtTime", v, t, tc]);
      },
      linearRampToValueAtTime(v, t) {
        this.value = v;
        ops.push(["linearRampToValueAtTime", v, t]);
      },
      exponentialRampToValueAtTime(v, t) {
        this.value = v;
        ops.push(["exponentialRampToValueAtTime", v, t]);
      },
      cancelScheduledValues(t) {
        ops.push(["cancelScheduledValues", t]);
      }
    };
  }

  class MockAudioContext {
    constructor() {
      ctxCount++;
      this.state = initialCtxState;
      this.currentTime = 1.0;
      this.sampleRate = 48000;
      this.destination = { kind: "destination" };
      this.resumeCalls = 0;
      this.suspendCalls = 0;
    }
    createGain() {
      const node = {
        gain: makeParam(1),
        connect(dest) {
          return dest;
        },
        disconnect() {}
      };
      gainNodes.push(node);
      return node;
    }
    createAnalyser() {
      return {
        fftSize: 256,
        connect(dest) {
          return dest;
        }
      };
    }
    createBiquadFilter() {
      return {
        type: "lowpass",
        frequency: makeParam(18000),
        connect(dest) {
          return dest;
        }
      };
    }
    createBuffer(ch, len, sr) {
      return {
        numberOfChannels: ch,
        length: len,
        sampleRate: sr,
        duration: len / sr,
        getChannelData: () => new Float32Array(len)
      };
    }
    createBufferSource() {
      const src = {
        buffer: null,
        loop: false,
        loopStart: 0,
        loopEnd: 0,
        started: false,
        stopped: false,
        connect(dest) {
          return dest;
        },
        start() {
          this.started = true;
        },
        stop() {
          this.stopped = true;
        }
      };
      sources.push(src);
      return src;
    }
    createOscillator() {
      const osc = {
        type: "sine",
        frequency: makeParam(440),
        started: false,
        stopped: false,
        connect(dest) {
          return dest;
        },
        start() {
          this.started = true;
        },
        stop() {
          this.stopped = true;
        }
      };
      oscillators.push(osc);
      return osc;
    }
    decodeAudioData(_buf, res) {
      res({ duration: 20, sampleRate: 48000, numberOfChannels: 2 });
    }
    async resume() {
      this.resumeCalls++;
      this.state = "running";
    }
    async suspend() {
      this.suspendCalls++;
      this.state = "suspended";
    }
  }

  const document = {
    body: { dataset: {} },
    currentScript: { dataset: { assets: "/assets/" } },
    hidden: false,
    dispatchEvent(ev) {
      events.push(ev.type);
      const list = listeners.get(ev.type) || [];
      for (const fn of list) fn(ev);
    },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    }
  };

  const sandbox = {
    window: null,
    document,
    CustomEvent: class CustomEvent {
      constructor(type, init = {}) {
        this.type = type;
        this.detail = init.detail;
      }
    },
    AudioContext: MockAudioContext,
    localStorage: {
      getItem: (k) => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => storage.set(k, String(v)),
      removeItem: (k) => storage.delete(k)
    },
    location: { origin: "https://hushfield.xyz", search: "" },
    URL,
    URLSearchParams,
    performance,
    setTimeout,
    clearTimeout,
    setInterval: () => 1,
    clearInterval: () => {},
    console: { warn: () => {}, error: () => {}, log: () => {} },
    fetch:
      fetchImpl ||
      (async () => ({
        ok: true,
        status: 200,
        arrayBuffer: async () => new ArrayBuffer(16)
      }))
  };
  sandbox.window = sandbox;
  sandbox.window.HUSH_CATALOG = catalog;
  sandbox.window.addEventListener = (type, fn) => {
    if (!winListeners.has(type)) winListeners.set(type, []);
    winListeners.get(type).push(fn);
  };

  vm.runInNewContext(engineCode, sandbox);
  return {
    Hush: sandbox.window.Hush,
    events,
    sources,
    oscillators,
    gainNodes,
    getCtxCount: () => ctxCount,
    sandbox
  };
}

test("all 33 sounds in catalog have .m4a, .webp, and finite calDb matching mobile policy", () => {
  const client = getClientCatalog();
  const ids = Object.keys(SOUNDS);
  assert.equal(ids.length, 33, "Web catalog must match all 33 mobile sounds");
  for (const [id, sound] of Object.entries(SOUNDS)) {
    assert.ok(!sound.synth, `Sound ${id} must use its .m4a asset instead of synth`);
    assert.ok(Number.isFinite(sound.calDb), `Missing calDb for ${id}`);
    assert.equal(client.sounds[id].calDb, sound.calDb, `Client catalog missing calDb for ${id}`);
    assert.ok(fs.existsSync(path.resolve(`dist/assets/sounds/${id}.m4a`)), `Missing dist .m4a for ${id}`);
    assert.ok(fs.existsSync(path.resolve(`dist/assets/sounds/${id}.webp`)), `Missing dist .webp for ${id}`);
  }
});

test("engine applies calibrationGainDb and 1/sqrt(N) headroom scaling", async () => {
  const { Hush, gainNodes } = loadEngine();
  // below-the-falls: distant-waterfall (0.68, calDb -7.9), deep-brown-noise (0.30, calDb -9.9)
  await Hush.play("below-the-falls");
  assert.equal(Hush.state.playing, true);

  // Last 4 gain nodes: master, bus (headroom = 1/sqrt(2)), layer1, layer2
  const layerGains = gainNodes.filter((g) => g.gain.ops.some((op) => op[0] === "setTargetAtTime" && op[1] > 0 && op[1] < 0.7));
  assert.ok(layerGains.length >= 2, "Expected calibrated layer gains");

  const expectedWaterfall = 0.68 * Math.pow(10, -7.9 / 20);
  const expectedBrown = 0.3 * Math.pow(10, -9.9 / 20);
  const busHeadroom = gainNodes.find((g) =>
    g.gain.ops.some((op) => op[0] === "setTargetAtTime" && Math.abs(op[1] - 1 / Math.SQRT2) < 1e-6)
  );
  assert.ok(busHeadroom, "Expected 1/sqrt(2) mix bus headroom gain");
  assert.ok(
    layerGains.some((g) => Math.abs(g.gain.value - expectedWaterfall) < 1e-6),
    "Expected calibrated waterfall gain"
  );
  assert.ok(
    layerGains.some((g) => Math.abs(g.gain.value - expectedBrown) < 1e-6),
    "Expected calibrated brown noise gain"
  );
});

test("pause() during async loading aborts enter() and leaves playing=false", async () => {
  let resolveFetch;
  const pendingFetch = new Promise((res) => {
    resolveFetch = res;
  });
  const { Hush, sources } = loadEngine({
    fetchImpl: () => pendingFetch
  });

  const playPromise = Hush.play("below-the-falls");
  Hush.pause();
  resolveFetch({ ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(16) });
  await playPromise;

  assert.equal(Hush.state.playing, false, "Audio must remain paused if paused while loading");
  assert.equal(Hush.state.loading, false);
  for (const s of sources) {
    assert.equal(s.stopped, true, "Any late-started source must be stopped");
  }
});

test("rapid switching retires previous buses without leaving zombie sources", async () => {
  const resolvers = [];
  const { Hush, sources } = loadEngine({
    fetchImpl: () =>
      new Promise((res) => {
        resolvers.push(res);
      })
  });

  const p1 = Hush.play("apartment-after-midnight"); // 2 layers
  const p2 = Hush.play("below-the-falls"); // 2 layers
  while (resolvers.length < 4) await Promise.resolve();
  for (const r of resolvers) r({ ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(16) });
  await Promise.all([p1, p2]);

  const activeSources = sources.filter((s) => s.started && !s.stopped);
  assert.equal(activeSources.length, 2, "Only the final Place's 2 layers should remain active");
  assert.equal(Hush.state.place.id, "below-the-falls");
});

test("failed fetch evicts rejected cache entry, avoids silent playing state, and retries", async () => {
  let shouldFail = true;
  const { Hush, events } = loadEngine({
    fetchImpl: async () => {
      if (shouldFail) return { ok: false, status: 503 };
      return { ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(16) };
    }
  });

  await Hush.play("below-the-falls");
  assert.equal(Hush.state.playing, false, "Must not enter playing state when all layers fail");
  assert.ok(events.includes("hush:error"), "Must emit hush:error when all layers fail");

  shouldFail = false;
  await Hush.play("below-the-falls");
  assert.equal(Hush.state.playing, true, "Retry after transient failure must succeed");
});

test("resumes interrupted iOS AudioContext and reuses context for playChime()", async () => {
  const { Hush, oscillators, getCtxCount } = loadEngine({ initialCtxState: "interrupted" });
  await Hush.play("under-the-surface");
  assert.equal(Hush.state.playing, true);
  const countBeforeChime = getCtxCount();
  await Hush.playChime();
  assert.equal(getCtxCount(), countBeforeChime, "playChime() must reuse unlocked AudioContext");
  assert.equal(oscillators.length, 1);
  assert.equal(oscillators[0].started, true);
});

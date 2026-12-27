import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

test("sounds index: a name plays its single sound, the next replaces it, a second click pauses", () => {
  const button = (id) => {
    const attrs = {};
    let click;
    return {
      dataset: { soundPlay: id, name: id, art: "dunes-after-dark" },
      setAttribute: (key, value) => (attrs[key] = value),
      addEventListener: (_, fn) => (click = fn),
      pressed: () => attrs["aria-pressed"],
      click: () => click()
    };
  };
  const buttons = [button("heavy-rain"), button("box-fan")];
  let onChange;
  const state = { place: { id: "dunes-after-dark" }, mix: [], playing: false, loading: false };
  const emit = () => onChange({ detail: state });
  const Hush = {
    state,
    getSoundMeta: () => ({}),
    setVirtualPlace(id, name, layers) {
      Object.assign(state, { place: { id }, mix: layers.map(([lid, vol]) => ({ id: lid, vol })) });
    },
    play(_, mix) {
      for (const layer of mix) assert.equal(typeof layer.id, "string", "engine needs { id, vol } layers");
      Object.assign(state, { mix, playing: true });
      emit();
    },
    pause() {
      state.playing = false;
      emit();
    }
  };
  const document = { querySelectorAll: () => buttons, addEventListener: (_, fn) => (onChange = fn) };
  vm.runInNewContext(fs.readFileSync("src/scripts/sounds.js", "utf8"), { window: { Hush }, document });

  const pressed = () => buttons.map((b) => b.pressed());
  assert.deepEqual(pressed(), ["false", "false"]);
  buttons[0].click();
  assert.deepEqual(pressed(), ["true", "false"]);
  buttons[1].click();
  assert.deepEqual(pressed(), ["false", "true"]);
  assert.equal(state.mix.map((l) => l.id).join(), "box-fan");
  buttons[1].click();
  assert.deepEqual(pressed(), ["false", "false"]);
});

test("sounds pages: index lists every sound once in mockup groups, all detail pages keep the mixer link", async () => {
  const { SOUNDS } = await import("../src/data/catalog.mjs");
  const html = fs.readFileSync("dist/sounds/index.html", "utf8");
  const order = ["Rain and storms", "Nature and night", "Fire and warmth", "Indoor spaces", "Mechanical and room", "Water and coast", "Ambient and tonal", "Color noise"];
  const labels = [...html.matchAll(/<p class="label">([^<]+)<\/p>/g)].map((m) => m[1]);
  assert.deepEqual(labels, order, "category groups in mockup order");
  const plays = [...html.matchAll(/<button class="snd__btn"[^>]*data-sound-play="([^"]+)"[^>]*aria-pressed="false"[^>]*>.*?<span class="snd__name">([^<]+)<\/span><\/button>/g)];
  assert.equal(plays.length, 33, "all sound names are buttons in the HTML");
  for (const [, id, name] of plays) assert.equal(name, SOUNDS[id].name, `visible name for ${id}`);
  assert.equal(new Set(plays.map((m) => m[1])).size, 33);
  assert.equal((html.match(/class="snd__glyph"/g) || []).length, 33, "every name has a reserved play/pause slot before it");
  const abouts = [...html.matchAll(/<a class="snd__about" href="\/sounds\/([^/]+)\/" aria-label="About ([^"]+)"/g)];
  assert.equal(abouts.length, 33, "every sound has an About link in the HTML");
  for (const [, id, label] of abouts) assert.equal(label, SOUNDS[id].name);
  assert.ok(!html.includes("snd__about-icon"), "About links use text, not the old chain-link icon");
  assert.ok(html.includes('<h1 class="sound-title">Every sound, on its own.</h1>'), "index h1");
  assert.ok(html.includes('<p class="sounds-hint">Tap a name to hear it.</p>'), "index hint under the title");
  assert.ok(html.indexOf("Put four together.") > html.lastIndexOf('class="snd-rest"'), "mixer close sits after the noise group");
  assert.ok(/<a class="act" href="\/mix\/"[^>]*>.*?Open Sound Mixer<\/span><\/a>/.test(html), "mixer act");
  for (const [id, s] of Object.entries(SOUNDS)) {
    const page = fs.readFileSync(`dist/sounds/${id}/index.html`, "utf8");
    assert.ok(page.includes(`<h1 class="sound-title" id="sound-h">${s.name}</h1>`), `title on /sounds/${id}/`);
    assert.ok(page.includes(`href="/mix/?p=sound-${id}"`), `mixer link on /sounds/${id}/`);
    assert.ok(page.includes('class="first-view"') && page.includes("data-toggle-play"), `first view play on /sounds/${id}/`);
  }
});

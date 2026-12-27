import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { buildFocusTimerPages } from "../src/pages/focus-timer.mjs";
import { PLACES, SOUNDS } from "../src/data/catalog.mjs";

const pages = buildFocusTimerPages();
const page = pages.find((p) => p.path === "/focus-timer/");
const embed = pages.find((p) => p.path === "/embed/focus-timer/");

test("focus timer: drop slider replaces the wheel (same 5-30 range)", () => {
  assert.ok(page, "missing /focus-timer/");
  assert.match(page.html, /<input class="ft-slider" type="range" min="5" max="30" step="1" value="25"[^>]*aria-label="Focus session duration"[^>]*aria-valuetext="25 minutes"/);
  assert.match(page.html, /data-ft-dropcol/);
  assert.match(page.html, /<h1[^>]*>Ambient Focus Timer<\/h1>/);
  assert.match(page.html, /data-timer-display[^>]*>25:00</);
  assert.match(page.html, /data-timer-mode-btn="single"/);
  assert.match(page.html, /data-timer-mode-btn="pomodoro"[^>]*>Pomodoro 25\/5</);
  assert.match(page.html, /data-timer-start/);
  assert.match(page.html, /data-timer-skip-break/);
  assert.match(page.html, /data-timer-end/);
  assert.match(page.html, /data-focus-demo-done/);
  assert.match(page.html, />Go again</);
  assert.match(page.html, />Stay</);
  assert.match(page.html, /Done\./);
  assert.match(page.html, /data-focus-mode-toggle/);
  assert.match(page.html, /styles\/pages\/focus-timer\.css/);
  assert.ok(!page.html.includes("/styles/focus-timer.css"), "old stylesheet must not be linked");
  assert.ok(!fs.existsSync(path.resolve("src/styles/focus-timer.css")), "old stylesheet file must be deleted");
  assert.ok(fs.existsSync(path.resolve("src/styles/pages/focus-timer.css")), "page stylesheet must exist");
});

test("focus timer: place dialog lists every place and sound, sounds dialog has levels", () => {
  for (const p of PLACES) {
    assert.ok(page.html.includes(`data-ft-place-choice="place:${p.id}"`), `missing place choice ${p.id}`);
  }
  for (const id of Object.keys(SOUNDS)) {
    assert.ok(page.html.includes(`data-ft-place-choice="sound:${id}"`), `missing sound choice ${id}`);
  }
  assert.match(page.html, /<dialog[^>]*data-ft-place-dialog/);
  assert.match(page.html, /<dialog[^>]*data-ft-sounds-dialog/);
  assert.match(page.html, /data-level="quiet-office-room"/);
  assert.match(page.html, /data-level="city-rain-night"/);
  assert.match(page.html, /data-ft-remove="quiet-office-room"/);
  assert.match(page.html, /data-ft-add-sound="fireplace-crackle"/);
  assert.match(page.html, /data-copy-mix/);
  assert.match(page.html, /data-reset[ >]/);
});

test("focus timer: bed, about, embed instructions and FAQ survive below the stage", () => {
  assert.match(page.html, /id="get"/);
  assert.match(page.html, /Keep your focus room running screen-off\./);
  assert.match(page.html, /data-placement="focus_timer_bottom"/);
  assert.match(page.html, /data-ft-embed-code/);
  assert.match(page.html, /data-copy-ft-embed/);
  assert.match(page.html, /Add this focus room and countdown to Notion, Obsidian, or your site\./);
  assert.match(page.html, /Browser sessions run 5 to 30 minutes/);
  assert.match(page.html, /href="\/noise-generator\/"/);
  assert.match(page.html, /href="\/mix\/"/);
  assert.match(page.html, /href="\/places\/"/);
  assert.match(page.html, /href="\/for\/concentration\/"/);
  assert.match(page.html, /href="\/privacy\/"/);
});

test("embed focus timer: same drop slider component, no header/footer/about", () => {
  assert.ok(embed, "missing /embed/focus-timer/");

  assert.match(embed.html, /data-embed-focus-timer/);
  assert.match(embed.html, /<input class="ft-slider" type="range" min="5" max="30" step="1" value="25"/);
  assert.match(embed.html, /data-embed-ft-display/);
  assert.match(embed.html, /data-embed-ft-start/);
  assert.match(embed.html, /data-embed-ft-mute/);
  assert.match(embed.html, /data-embed-ft-reset/);
  assert.match(embed.html, /styles\/pages\/focus-timer\.css/);
  assert.ok(!embed.html.includes("site-head"), "embed must not carry the site header");
  assert.ok(!embed.html.includes("site-foot"), "embed must not carry the site footer");
  assert.ok(!embed.html.includes('class="about"'), "embed must not carry the about block");
});

test("focus timer script: session logic hooks are kept", () => {
  const js = fs.readFileSync(path.resolve("src/scripts/focus-timer.js"), "utf8");
  for (const hook of [
    "startFocusSession",
    "pauseFocusSession",
    "resumeFocusSession",
    "endFocusSession",
    "startBreakSession",
    "setFocusMode",
    "playChime",
    "hush:focus-end",
    "hush:focus-required",
    "focus_view_toggled",
    "focus_room_changed",
    "tool_used",
    "embed_focus_timer",
    "exportMixUrl",
    "hushfield.xyz/embed/focus-timer/"
  ]) {
    assert.ok(js.includes(hook), `script missing ${hook}`);
  }
});

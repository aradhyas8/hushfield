// Full-page screenshots with real device emulation, no dependencies.
// Usage: node scripts/screenshot.mjs <baseUrl> <outDir> <route> [route...]
// Writes <outDir>/<slug>-desktop.png (1440 wide) and <slug>-mobile.png (390 wide, DPR 2).
// Set BROWSER to a Chromium/Edge binary if auto-detection fails.
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const [base, outDir, ...routes] = process.argv.slice(2);
if (!base || !outDir || !routes.length) {
  console.error("usage: node scripts/screenshot.mjs <baseUrl> <outDir> <route> [route...]");
  process.exit(1);
}
const candidates = [
  process.env.BROWSER,
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/chromium",
  "/usr/bin/google-chrome"
].filter(Boolean);
const bin = candidates.find((p) => fs.existsSync(p));
if (!bin) throw new Error("No Chromium browser found; set BROWSER");

const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 900, deviceScaleFactor: 1, mobile: false },
  { name: "mobile", width: 390, height: 844, deviceScaleFactor: 2, mobile: true }
];
const port = 9300 + Math.floor(Math.random() * 500);
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "hf-shot-"));
const proc = spawn(bin, [
  "--headless=new", "--disable-gpu", "--hide-scrollbars", "--mute-audio",
  `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "about:blank"
], { stdio: "ignore" });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let target;
for (let i = 0; i < 50 && !target; i++) {
  await sleep(200);
  try {
    target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page");
  } catch {}
}
if (!target) throw new Error("Browser did not start");

const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let seq = 0;
const pending = new Map();
ws.addEventListener("message", (e) => {
  const msg = JSON.parse(e.data);
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id)(msg);
    pending.delete(msg.id);
  }
});
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, (m) => (m.error ? reject(new Error(`${method}: ${m.error.message}`)) : resolve(m.result)));
    ws.send(JSON.stringify({ id, method, params }));
  });
const evaluate = async (expression) =>
  (await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result.value;

await send("Page.enable");
fs.mkdirSync(outDir, { recursive: true });
let failed = false;
for (const route of routes) {
  const slug = route.replace(/^\/|\/$/g, "").replace(/[\/.]+/g, "-") || "home";
  for (const vp of VIEWPORTS) {
    await send("Emulation.setDeviceMetricsOverride", vp);
    await send("Emulation.setTouchEmulationEnabled", { enabled: vp.mobile });
    await send("Page.navigate", { url: new URL(route, base).href });
    await sleep(1500);
    // Walk the page so one-shot reveals and lazy images fire, then return to top.
    await evaluate(`(async () => {
      for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.6) {
        scrollTo(0, y); await new Promise(r => setTimeout(r, 140));
      }
      scrollTo(0, document.documentElement.scrollHeight); await new Promise(r => setTimeout(r, 900));
      scrollTo(0, 0); await new Promise(r => setTimeout(r, 1000));
    })()`);
    const overflow = await evaluate("document.documentElement.scrollWidth - innerWidth");
    const height = await evaluate("document.documentElement.scrollHeight");
    if (overflow > 0) {
      failed = true;
      console.warn(`OVERFLOW ${route} ${vp.name}: ${overflow}px horizontal`);
    }
    const { data } = await send("Page.captureScreenshot", {
      format: "png",
      captureBeyondViewport: true,
      clip: { x: 0, y: 0, width: vp.width, height: Math.min(height, 16000), scale: 1 }
    });
    const file = path.join(outDir, `${slug}-${vp.name}.png`);
    fs.writeFileSync(file, Buffer.from(data, "base64"));
    console.log(`${file} (${height}px)`);
  }
}
ws.close();
proc.kill();
process.exitCode = failed ? 2 : 0;

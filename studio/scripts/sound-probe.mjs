#!/usr/bin/env node
// Measures what the Play page really sends to the audio output, in a real Chrome. No dependencies: it serves studio/dist,
// starts Chrome and talks to it over the DevTools protocol (the same way scripts/studio-shot.mjs does).
//
//   pnpm build:studio
//   node studio/scripts/sound-probe.mjs                      # trusted input, Chrome's normal autoplay rules
//   node studio/scripts/sound-probe.mjs --autoplay           # also pass --autoplay-policy=no-user-gesture-required
//   node studio/scripts/sound-probe.mjs --muted-before       # start with the mute choice stored as "1", as after an earlier visit
//
// A script run before the page's own taps every connection to the audio destination with a script processor, and records the
// loudest sample in each block that is not silent. The probe then clicks the Sound button, walks, goes through the restaurant
// door and presses Enter, and prints the loudest peak (in dB below full scale) it heard for each step. It exits 1 when any of the
// footstep, the door or the season change is silent. It hears what is sent to the output, not the speakers: only a person can
// say whether it sounds right.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const argv = process.argv.slice(2);
const flag = (name) => argv.includes(`--${name}`);
const option = (name, fallback) => (argv.includes(`--${name}`) ? argv[argv.indexOf(`--${name}`) + 1] : fallback);
const WIDTH = Number(option("width", 1000));
const HEIGHT = Number(option("height", 800));
const ROUTE = option("route", "#/play");
const CHROME = option("chrome", [
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium"
].find(existsSync));
if (!CHROME) throw new Error("No Chrome found. Pass --chrome /path/to/chrome.");

const dist = resolve(fileURLToPath(new URL("../dist", import.meta.url)));
if (!existsSync(join(dist, "index.html"))) throw new Error("studio/dist is missing. Run `pnpm build:studio` first.");
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".json": "application/json" };
const server = createServer((req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname));
  let file = join(dist, path);
  if (!file.startsWith(dist)) return res.writeHead(403).end();
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
  if (!existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream" }).end(readFileSync(file));
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const url = `http://127.0.0.1:${server.address().port}/index.html`;

const profile = mkdtempSync(join(tmpdir(), "pixel-kit-probe-"));
const port = 9300 + Math.floor(Math.random() * 500);
const chrome = spawn(CHROME, [
  ...(flag("headed") ? [] : ["--headless=new"]), `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
  "--no-first-run", "--no-default-browser-check", "--disable-extensions", `--window-size=${WIDTH},${HEIGHT}`,
  ...(flag("autoplay") ? ["--autoplay-policy=no-user-gesture-required"] : []),
  "about:blank"
], { stdio: "ignore" });
const cleanup = () => {
  chrome.kill();
  server.close();
  try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* a temp folder */ }
};
process.on("exit", cleanup);

const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
let version;
for (let tries = 0; tries < 50 && !version; tries++) {
  try { version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { await sleep(200); }
}
if (!version) throw new Error("Chrome did not start");
const target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === "page");
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((ok) => ws.addEventListener("open", ok, { once: true }));
let id = 0;
const waiting = new Map();
ws.addEventListener("message", ({ data }) => {
  const message = JSON.parse(data);
  if (message.id && waiting.has(message.id)) waiting.get(message.id)(message);
});
const send = (method, params = {}) => new Promise((ok, fail) => {
  const mine = ++id;
  waiting.set(mine, (m) => (m.error ? fail(new Error(`${method}: ${m.error.message}`)) : ok(m.result)));
  ws.send(JSON.stringify({ id: mine, method, params }));
});
const evaluate = async (expression) => {
  const { result, exceptionDetails } = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
  return result.value;
};

// Runs before the page's scripts: every node connected to a context's destination is also sent to a script processor, which keeps the
// loudest sample of each block that is not silent, with the time it was heard and the state of the context.
const tap = `(() => {
  window.__heard = [];
  const connect = AudioNode.prototype.connect;
  const seen = new WeakSet();
  AudioNode.prototype.connect = function (target, ...rest) {
    const result = connect.call(this, target, ...rest);
    try {
      const context = this.context;
      if (target === context.destination && !seen.has(this)) {
        seen.add(this);
        const processor = context.createScriptProcessor(1024, 1, 1);
        processor.onaudioprocess = (e) => {
          const data = e.inputBuffer.getChannelData(0);
          let peak = 0;
          for (let i = 0; i < data.length; i++) peak = Math.max(peak, Math.abs(data[i]));
          if (peak > 0.00001) window.__heard.push({ at: performance.now(), peak });
        };
        connect.call(this, processor);
        connect.call(processor, context.destination);
      }
    } catch {}
    return result;
  };
})();`;

await send("Page.enable");
await send("Runtime.enable");
await send("Page.addScriptToEvaluateOnNewDocument", { source: tap });
await send("Emulation.setDeviceMetricsOverride", { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false });
await send("Page.navigate", { url: `${url}#/` });
await sleep(800);
if (flag("muted-before")) await evaluate(`localStorage.setItem("pixel-kit-muted", "1")`);
if (flag("sound-before")) await evaluate(`localStorage.setItem("pixel-kit-muted", "0")`);
await evaluate(`location.hash = ${JSON.stringify(ROUTE)}`);
await send("Page.reload");
for (let tries = 0; tries < 40; tries++) {
  await sleep(250);
  if (await evaluate(flag("effects") ? `!!document.querySelector("button[aria-label^='Play ']")` : `!!document.querySelector("canvas")`)) break;
}
await sleep(500);

const db = (peak) => (peak > 0 ? Math.round(20 * Math.log10(peak) * 10) / 10 : -Infinity);
let log = [];
const loudest = (since) => db(Math.max(0, ...log.filter((h) => h.at >= since).map((h) => h.peak)));
const heard = async () => (log = await evaluate("window.__heard.slice()"));
const state = () => evaluate(`(() => { const b = [...document.querySelectorAll("button")].find((e) => e.getAttribute("aria-label") === "Sound"); return b ? b.textContent : null; })()`);

const centre = async (selector) => evaluate(`(() => {
  const e = ${selector};
  if (!e) return null;
  const r = e.getBoundingClientRect();
  const x = r.left + r.width / 2, y = r.top + r.height / 2;
  const at = document.elementFromPoint(x, y);
  return { x, y, hit: !!at && (at === e || e.contains(at)), over: at && (at.className || at.tagName) };
})()`);
const click = async (point) => {
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: point.x, y: point.y });
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: point.x, y: point.y, button: "left", clickCount: 1 });
  await sleep(40);
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: point.x, y: point.y, button: "left", clickCount: 1 });
};
const keys = { ArrowLeft: 37, ArrowRight: 39, ArrowUp: 38, ArrowDown: 40, Enter: 13, x: 88 };
const hold = async (key, ms) => {
  const code = keys[key];
  const common = { key, code: key.length === 1 ? `Key${key.toUpperCase()}` : key, windowsVirtualKeyCode: code, nativeVirtualKeyCode: code };
  await send("Input.dispatchKeyEvent", { type: "rawKeyDown", ...common });
  await sleep(ms);
  await send("Input.dispatchKeyEvent", { type: "keyUp", ...common });
};

if (flag("overlay")) {
  // The same layout as desktop full screen (.gb-over) without needing the browser to grant full screen: a window short and wide
  // enough to be a phone held sideways. Ask what is at the centre of each control.
  let broken = false;
  for (const [name, selector] of [["Sound", `[...document.querySelectorAll("button")].find((e) => e.getAttribute("aria-label") === "Sound")`], ["Full screen", `[...document.querySelectorAll("button")].find((e) => /full screen/i.test(e.textContent))`], ["Exit", `[...document.querySelectorAll("a")].find((e) => /exit/i.test(e.textContent))`]]) {
    const where = await centre(selector);
    console.log(`${name}: ${JSON.stringify(where)}`);
    if (where && !where.hit) broken = true;
  }
  process.exit(broken ? 1 : 0);
}

if (flag("fullscreen")) {
  // A trusted click on the Full screen button, then ask what is at the centre of each control, as a pointer would find it.
  const full = await centre(`[...document.querySelectorAll("button")].find((e) => e.textContent.trim() === "Full screen")`);
  if (!full) throw new Error("No Full screen button on this page");
  await evaluate(`document.addEventListener("fullscreenerror", () => (window.__fullError = true)); window.__clicked = 0; document.addEventListener("click", () => window.__clicked++, true)`);
  await click(full);
  await sleep(1200);
  if (!(await evaluate("!!document.fullscreenElement"))) {
    // This Chrome refuses full screen to a script (a headless one always does), so say the page is in it: the page decides its layout
    // from document.fullscreenElement and the fullscreenchange event, so this puts it in the real full screen layout at this window size.
    console.log("Chrome refused full screen here; telling the page it is in full screen to get its layout");
    await evaluate(`Object.defineProperty(document, "fullscreenElement", { configurable: true, get: () => document.documentElement }); document.dispatchEvent(new Event("fullscreenchange"));`);
    await sleep(800);
  }
  console.log(`clicks seen: ${await evaluate("window.__clicked")}, fullscreenerror: ${await evaluate("!!window.__fullError")}, enabled: ${await evaluate("document.fullscreenEnabled")}`);
  console.log(`full screen: ${await evaluate("!!document.fullscreenElement")}`);
  let broken = false;
  for (const [name, selector] of [["Sound", `[...document.querySelectorAll("button")].find((e) => e.getAttribute("aria-label") === "Sound")`], ["Exit full screen", `[...document.querySelectorAll("button")].find((e) => e.textContent.trim() === "Exit full screen")`], ["canvas", `document.querySelector("canvas")`]]) {
    const where = await centre(selector);
    console.log(`${name}: ${JSON.stringify(where)}`);
    if (!where || !where.hit) broken = true;
  }
  const sound = await centre(`[...document.querySelectorAll("button")].find((e) => e.getAttribute("aria-label") === "Sound")`);
  if (sound?.hit) {
    const before = await state();
    await click(sound);
    await sleep(300);
    console.log(`Sound button: ${JSON.stringify(before)} -> ${JSON.stringify(await state())}`);
  }
  process.exit(broken ? 1 : 0);
}

const report = [];
const step = async (name, run) => {
  const since = await evaluate("performance.now()");
  await run();
  await sleep(500);
  await heard();
  const peak = loudest(since);
  report.push({ step: name, peak });
  console.log(`${name.padEnd(34)} ${peak === -Infinity ? "silent" : `${peak} dB`}`);
};

console.log(`Chrome ${version.Browser}, ${flag("autoplay") ? "autoplay allowed" : "normal autoplay rules"}, ${flag("muted-before") ? "mute stored as 1" : flag("sound-before") ? "sound stored as on" : "nothing stored"}`);
console.log(`Page visibility: ${await evaluate("document.visibilityState + (document.hasFocus() ? \", focused\" : \", not focused\")")}`);
console.log(`Sound button before anything: ${JSON.stringify(await state())}`);

if (flag("effects")) {
  // The peak of each sound the world uses, played from the Sounds page at full volume (a trusted click each), with what the world's volume makes of it.
  const volumes = { footstep: 0.8, thud: 1, whoosh: 1, pop: 0.7, success: 0.8, clink: 0.8, coin: 0.8, click: 0.7, hit: 0.5 };
  const out = {};
  for (const [name, volume] of Object.entries(volumes)) {
    const spot = await centre(`document.querySelector("button[aria-label='Play ${name}']")`);
    await step(`play ${name} at full volume`, async () => click(spot));
    const full = report.at(-1).peak;
    out[name] = Math.round((full + 20 * Math.log10(volume)) * 10) / 10;
    await click(spot);
    await sleep(300);
  }
  console.log(JSON.stringify({ atWorldVolume: out }));
  process.exit(0);
}
const toggle = await centre(`[...document.querySelectorAll("button")].find((e) => e.getAttribute("aria-label") === "Sound")`);
console.log(`Sound button centre: ${JSON.stringify(toggle)}`);
if (toggle && !toggle.hit) console.log("The Sound button is covered at its centre.");
// A person turns sound on by pressing the button when it says the sound is off; one that already says it is on is left alone.
const labelBefore = await state();
if (toggle && /off/i.test(labelBefore ?? "")) {
  await step("click the Sound button (turn on)", async () => click(toggle));
  console.log(`Sound button after the click: ${JSON.stringify(await state())}`);
}

// The town tune on its own, after the click's own sound has died away.
await sleep(700);
await step("town music alone", async () => sleep(1500));
// Focus the world, as a player would, then walk.
const canvas = await centre(`document.querySelector("canvas")`);
if (canvas) await click(canvas);
await sleep(300);
await step("walk (footsteps)", async () => {
  await hold("ArrowUp", 400);
});
await step("walk through the door (thud)", async () => {
  await hold("ArrowUp", 2200);
});
await step("house music alone (inside)", async () => sleep(1500));
await step("press Enter (season change)", async () => hold("Enter", 120));
const result = {
  footstep: report.find((r) => r.step.startsWith("walk (")).peak,
  door: report.find((r) => r.step.includes("door")).peak,
  season: report.find((r) => r.step.includes("season")).peak,
  musicTown: report.find((r) => r.step.startsWith("town music"))?.peak,
  musicHouse: report.find((r) => r.step.startsWith("house music"))?.peak
};
// The door step also holds the footsteps on the way to it: a peak louder than the footsteps alone is the thud.
console.log(JSON.stringify(result));
process.exit([result.footstep, result.door, result.season].some((p) => p === -Infinity) ? 1 : 0);

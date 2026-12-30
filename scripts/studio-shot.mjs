#!/usr/bin/env node
// Screenshots one route of the built studio, for a PR's evidence. No dependencies: it serves studio/dist, starts
// Chrome and talks to it over the DevTools protocol with Node's built-in WebSocket (the same way studio/scripts/perf.mjs does).
//
//   pnpm build:studio
//   node scripts/studio-shot.mjs --route "#/library/sounds" --width 900 --out evidence/sounds.png
//   node scripts/studio-shot.mjs --route "#/play" --width 360 --height 640 --click "Sound on" --out evidence/play-phone.png
//
// Options: --route (a hash route, default "#/"), --width (default 1000), --height (default 800), --full (the whole page,
// not only the window), --click "<button text>" (click the first button with this text, repeatable), --wait ms
// (default 1200, after loading and after each click), --out (default evidence/shot.png), --chrome /path.
//
// This takes a picture of what a headless Chrome draws. It cannot play or judge sound, and it does not emulate a touch
// screen (`pointer: coarse`), so a layout that depends on one needs a real device or an exact-width iframe.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const argv = process.argv.slice(2);
const option = (name, fallback) => (argv.includes(`--${name}`) ? argv[argv.indexOf(`--${name}`) + 1] : fallback);
const clicks = argv.flatMap((a, i) => (a === "--click" ? [argv[i + 1]] : []));
const ROUTE = option("route", "#/");
const WIDTH = Number(option("width", 1000));
const HEIGHT = Number(option("height", 800));
const WAIT = Number(option("wait", 1200));
const OUT = resolve(option("out", "evidence/shot.png"));
const FULL = argv.includes("--full");
const CHROME = option("chrome", [
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium"
].find(existsSync));
if (!CHROME) throw new Error("No Chrome found. Pass --chrome /path/to/chrome.");

const dist = resolve(fileURLToPath(new URL("../studio/dist", import.meta.url)));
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

const profile = mkdtempSync(join(tmpdir(), "pixel-kit-shot-"));
const port = 9300 + Math.floor(Math.random() * 500);
const chrome = spawn(CHROME, [
  "--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
  "--no-first-run", "--no-default-browser-check", "--disable-extensions", `--window-size=${WIDTH},${HEIGHT}`, "about:blank"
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

await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false });
await send("Page.navigate", { url: `${url}${ROUTE}` });
await sleep(WAIT);
for (const text of clicks) {
  const clicked = await evaluate(`(() => {
    const b = [...document.querySelectorAll("button, a, [role=button]")].find((e) => e.textContent.trim() === ${JSON.stringify(text)} || e.getAttribute("aria-label") === ${JSON.stringify(text)});
    if (!b) return false;
    b.click();
    return true;
  })()`);
  if (!clicked) throw new Error(`No button with the text "${text}" on ${ROUTE}`);
  await sleep(WAIT);
}
const clip = FULL
  ? await evaluate("({ width: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight })")
  : { width: WIDTH, height: HEIGHT };
const { data } = await send("Page.captureScreenshot", {
  format: "png",
  captureBeyondViewport: FULL,
  clip: { x: 0, y: 0, width: clip.width, height: clip.height, scale: 1 }
});
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, Buffer.from(data, "base64"));
console.log(`${OUT} (${clip.width}x${clip.height}, Chrome ${version.Browser}, ${new Date().toISOString().slice(0, 10)})`);
process.exit(0);

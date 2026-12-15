// Measures how the home page's world runs on a slowed-down CPU, using Chrome's own throttling (the one DevTools
// uses for "mobile" CPU emulation). It has no dependencies: it serves studio/dist, starts Chrome and talks to it over
// the DevTools protocol with Node's built-in WebSocket.
//
//   pnpm --filter ./studio build && node studio/scripts/perf.mjs [--seconds 10] [--rates 1,4,6] [--chrome /path/to/chrome]
//
// This is emulation on one machine, not a phone: it says how the work scales when the CPU is slower, and the numbers
// depend on the machine that ran it. Quote them with the machine, the Chrome version and the date (the script prints them).
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir, cpus } from "node:os";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const argv = process.argv.slice(2);
const option = (name, fallback) => (argv.includes(`--${name}`) ? argv[argv.indexOf(`--${name}`) + 1] : fallback);
const SECONDS = Number(option("seconds", 10));
const RATES = option("rates", "1,4,6").split(",").map(Number);
const CHROME = option("chrome", [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium"
].find(existsSync));
if (!CHROME) throw new Error("No Chrome found. Pass --chrome /path/to/chrome.");

const dist = resolve(fileURLToPath(new URL("../dist", import.meta.url)));
if (!existsSync(join(dist, "index.html"))) throw new Error("studio/dist is missing. Build the studio first.");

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

const profile = mkdtempSync(join(tmpdir(), "pixel-kit-perf-"));
const port = 9300 + Math.floor(Math.random() * 500);
const chrome = spawn(CHROME, [
    "--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
    "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--window-size=900,900", "about:blank"
], { stdio: "ignore" });

const cleanup = () => {
    chrome.kill();
    server.close();
    try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* a temp folder; the system clears it */ }
};
process.on("exit", cleanup);

const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
let version;
for (let tries = 0; tries < 50 && !version; tries++) {
    try { version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { await sleep(200); }
}
if (!version) throw new Error("Chrome did not start");
const page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === "page");
const ws = new WebSocket(page.webSocketDebuggerUrl);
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

const metrics = async () => Object.fromEntries((await send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]));
const KEYS = [["ArrowRight", 39], ["ArrowDown", 40], ["ArrowLeft", 37], ["ArrowUp", 38]];

// Holds a direction key for half a second at a time, turning clockwise, so the hero walks and the camera follows.
async function walk(ms) {
    const end = Date.now() + ms;
    for (let i = 0; Date.now() < end; i++) {
        const [code, keyCode] = KEYS[i % KEYS.length];
        const key = { key: code, code, windowsVirtualKeyCode: keyCode };
        await send("Input.dispatchKeyEvent", { type: "rawKeyDown", ...key });
        await sleep(500);
        await send("Input.dispatchKeyEvent", { type: "keyUp", ...key });
    }
}

const results = [];
await send("Page.enable");
await send("Performance.enable");
for (const rate of RATES) {
    await send("Emulation.setCPUThrottlingRate", { rate });
    // A blank page first, so each run is a fresh load (navigating to the same URL would only change the hash).
    await send("Page.navigate", { url: "about:blank" });
    await sleep(300);
    await send("Page.navigate", { url: `${url}#/` });
    await sleep(1500);
    await evaluate(`(() => { const c = document.querySelector("canvas"); c.focus(); return document.activeElement === c; })()`);
    await evaluate(`new Promise((ok) => {
        window.__frames = []; window.__long = 0;
        new PerformanceObserver((list) => { window.__long += list.getEntries().length; }).observe({ entryTypes: ["longtask"] });
        let last = performance.now();
        const tick = (now) => { window.__frames.push(now - last); last = now; requestAnimationFrame(tick); };
        requestAnimationFrame(tick);
        ok(true);
    })`);
    await sleep(500);
    const before = await metrics();
    await evaluate("window.__frames.length = 0; window.__long = 0; true");
    await walk(SECONDS * 1000);
    const after = await metrics();
    const { frames, long } = await evaluate("({ frames: window.__frames.slice(), long: window.__long })");
    frames.sort((a, b) => a - b);
    const pct = (p) => frames[Math.min(frames.length - 1, Math.floor((p / 100) * frames.length))];
    const busy = (after.TaskDuration - before.TaskDuration) * 1000; // ms of main-thread work in the window
    results.push({
        throttle: `${rate}x`,
        frames: frames.length,
        fps: +(frames.length / SECONDS).toFixed(1),
        meanFrameMs: +(frames.reduce((a, b) => a + b, 0) / frames.length).toFixed(2),
        p95FrameMs: +pct(95).toFixed(2),
        worstFrameMs: +frames[frames.length - 1].toFixed(2),
        framesOver20ms: +((100 * frames.filter((f) => f > 20).length) / frames.length).toFixed(1),
        workPerFrameMs: +(busy / frames.length).toFixed(2),
        longTasks: long
    });
}

console.log(JSON.stringify({
    browser: version.Browser,
    machine: `${cpus()[0].model}, ${cpus().length} cores`,
    date: new Date().toISOString().slice(0, 10),
    seconds: SECONDS,
    results
}, null, 2));
process.exit(0);

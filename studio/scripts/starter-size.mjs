// How much JavaScript the starter game ships: bundles and minifies packages/create-pixel-game/template/src/main.ts
// with esbuild (the bundler Vite uses to build), with the kit's packages taken from their source, and reports gzipped bytes.
// Run it from the repository root: node studio/scripts/starter-size.mjs
import { build } from "esbuild";
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const src = (pkg, file) => `${root}packages/${pkg}/src/${file}`;

const bundle = async (entry, label) => {
    const { outputFiles } = await build({
        entryPoints: [entry],
        bundle: true,
        minify: true,
        write: false,
        format: "esm",
        target: "es2022",
        alias: {
            "@ragtechdev/pixel-sprites/canvas": src("pixel-sprites", "canvas/index.ts"),
            "@ragtechdev/pixel-sprites": src("pixel-sprites", "index.ts"),
            "@ragtechdev/pixel-engine/dom": src("pixel-engine", "dom/index.ts"),
            "@ragtechdev/pixel-engine": src("pixel-engine", "index.ts")
        }
    });
    const bytes = outputFiles[0].contents;
    return { label, minifiedKB: +(bytes.length / 1024).toFixed(1), gzippedKB: +(gzipSync(bytes, { level: 9 }).length / 1024).toFixed(1) };
};

const starter = await bundle(`${root}packages/create-pixel-game/template/src/main.ts`, "starter game (engine + sprites + game code)");
const html = readFileSync(`${root}packages/create-pixel-game/template/index.html`);
console.log(JSON.stringify({ ...starter, pageGzippedKB: +(gzipSync(html, { level: 9 }).length / 1024).toFixed(2) }, null, 2));

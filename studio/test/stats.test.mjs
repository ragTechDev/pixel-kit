// The figures on the front page are quoted from measurements. They must agree with the places they come from.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
const stats = read("studio/src/stats.ts");
const number = (name) => Number(stats.match(new RegExp(`${name}: ([0-9.]+)`))?.[1]);

test("the engine size on the front page is the README's size for the core entry", () => {
    const readme = read("packages/pixel-engine/README.md");
    assert.ok(readme.includes(`| core | about ${number("engineGzipKB")} KB |`), "the engine README's Size table says the same");
});

test("the agent cost on the front page matches the scaffolding run on the Docs page", () => {
    const docs = read("studio/src/pages/Docs.tsx");
    assert.ok(docs.includes(`about <strong>$${number("agentCostUSD").toFixed(2)}</strong>`));
    assert.ok(docs.includes(`<strong>${number("agentModelSeconds")} seconds</strong>`));
});

test("the work per frame fits inside a 60 fps frame at the throttle the page quotes", () => {
    assert.ok(number("workPerFrameMs") < number("frameBudgetMs"));
    assert.ok(number("heavyWorkPerFrameMs") < number("frameBudgetMs"));
});

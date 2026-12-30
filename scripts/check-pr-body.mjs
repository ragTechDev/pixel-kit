#!/usr/bin/env node
// Fails a PR body that hands a human a step an agent could do itself.
//
// A "Still needs a human reviewer" section may hold only what an agent cannot do: judge by eye or ear, or use
// something it lacks (a phone, a speaker, another OS, an account). Each unchecked item there is judged in this order:
//
//   1. It names hardware, an OS, a browser the agent lacks or an account: allowed only with `Blocked by:`
//      (the command the agent tried and what stopped it).
//   2. It contains a runnable step anywhere (a project command, "and run ...", "after you build"): fails.
//   3. Otherwise it must open with a judgment verb (listen, watch, look, ...) and name a judgment (by eye, by ear,
//      looks, sounds, ...). A weaker verb (check, verify, confirm) needs "by eye", "by ear", "looks" or "sounds".
//      Unknown opening verbs fail on purpose: a new phrasing cannot slip past a blocklist, because there is none.
//
// It also fails a body that checks off a box in "Already verified by the agent" with no command or output beside it.
//
//   node scripts/check-pr-body.mjs <body.md>      or      ... | node scripts/check-pr-body.mjs -
//
// Prints each offending item to stderr and exits 1. No dependencies.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const SECTION = /needs (a )?human/i;
const HEADING = /^#{1,6}\s/;
const UNCHECKED = /^\s*(?:[-*]|\d+\.)\s+\[ \]\s/;
const UNCHECKED_PREFIX = /^(?:[-*]|\d+\.)\s+\[ \]\s+/;
const BLOCKED_BY = /blocked by:/i;

// What the agent's machine lacks: hardware, another OS, a browser, an account.
const CAPABILITY =
  /\b(gpu|linux|windows|ios|android|iphone|ipad|safari|firefox)\b(?!-(?:style|like|specific))|\b(hardware|credentials?|physical device|real device|an account|account access|log ?in to|speakers?|headphones?)\b/i;
// A step an agent can run, wherever it sits in the item: a project command, or a run-like verb joined on with
// "and", "then" or a comma. "The build" as a noun ("Play the build and listen") is not matched.
const RUNNABLE =
  /\b(pnpm \w+|node \S+|tsc|tsup|vite|gh \w+|git (push|merge|rebase|commit)|curl|npm \w+)\b|(?:\band|\bthen|,|\bafter|\bonce|\bwhen|\bbefore|\buntil)\s+(?:then\s+|you\s+)?(?:re-?)?(run|build|install|execute|merge|fetch|download|start|serve)\b/i;
// A judgment by eye or ear.
const SUBJECTIVE =
  /\b(listen|watch|look|looks|looking|by eye|by ear|sounds?|hear|heard|visual(ly)?|audibl[ey]|subjective|judge|sign[- ]?off|decide|say whether)\b/i;
// A judgment that can only be made with eyes or ears. Weak verbs need one. Bare "look at it" is an action, so
// "look" counts only before a judgment word.
const SENSE =
  /\b(by eye|by ear|looks|sounds|visually|audibly|look (right|good|bad|wrong|off|fine|correct|crisp|clean|natural|smooth|jarring|better|worse|ok|okay))\b/i;
// Verbs a human item may open with; anything else fails.
const STRONG_LEADS = new Set(
  "listen watch look view play open review read compare judge decide say eyeball skim scrub".split(" ")
);
const WEAK_LEADS = new Set("confirm verify check test ensure see examine inspect make".split(" "));
// Words that may come before the opening verb.
const FILLER = new Set("please then also next after finally".split(" "));

const lead = (item) => {
  const words = item.trim().replace(UNCHECKED_PREFIX, "").split(/\s+/);
  for (const word of words) {
    const bare = word.replace(/^[`*_:,.]+|[`*_:,.]+$/g, "").toLowerCase();
    if (bare && !FILLER.has(bare)) return bare;
  }
  return "";
};

/** Why an unchecked human item is not allowed, or null if it is. */
const problem = (item) => {
  if (CAPABILITY.test(item)) {
    return BLOCKED_BY.test(item)
      ? null
      : "hardware, OS, browser or account step with no `Blocked by:` (command tried, what stopped it)";
  }
  if (RUNNABLE.test(item)) {
    return 'contains a step an agent could run (a command, or "and run ..."); run it and keep only the judgment for the human';
  }
  const verb = lead(item);
  if (!STRONG_LEADS.has(verb) && !WEAK_LEADS.has(verb)) {
    return 'opens with a step an agent could run; run it, then ask the human to judge the result ("Listen to ...", "Watch ...")';
  }
  if (WEAK_LEADS.has(verb) && !SENSE.test(item)) return `"${verb}" with no judgment by eye or ear ("by eye", "looks")`;
  if (!SUBJECTIVE.test(item)) return "names no judgment by eye or ear";
  return null;
};

/** Each offending human item as "reason: first line". */
export const offendingItems = (body) => {
  const items = []; // an item is its first line plus the indented ones after it
  let inSection = false;
  for (const line of body.split("\n")) {
    if (HEADING.test(line)) inSection = SECTION.test(line);
    else if (!inSection && SECTION.test(line) && !UNCHECKED.test(line)) inSection = true; // a plain "Needs a human:" label
    else if (inSection && UNCHECKED.test(line)) items.push([line.trim()]);
    else if (inSection && items.length && /^[ \t]/.test(line) && line.trim()) items[items.length - 1].push(line.trim());
  }
  const found = [];
  for (const lines of items) {
    const reason = problem(lines.join(" "));
    if (reason) found.push(`${reason}: ${lines[0]}`);
  }
  return found;
};

/** Checked boxes in "Already verified by the agent" that show neither a command nor a result. */
export const bareChecks = (body) => {
  const found = [];
  let inSection = false;
  let item = null;
  const flush = () => {
    if (item && !/`|\d|\bPASS\b/.test(item.join(" "))) found.push(item[0]);
    item = null;
  };
  for (const line of body.split("\n")) {
    if (HEADING.test(line)) {
      flush();
      inSection = /already verified/i.test(line);
    } else if (inSection && /^\s*(?:[-*])\s+\[x\]\s/i.test(line)) {
      flush();
      item = [line.trim()];
    } else if (inSection && item && line.trim()) item.push(line.trim());
  }
  flush();
  return found;
};

const main = () => {
  const path = process.argv[2];
  if (!path) {
    console.error("usage: node scripts/check-pr-body.mjs <body.md | ->");
    return 2;
  }
  const body = path === "-" ? readFileSync(0, "utf8") : readFileSync(path, "utf8");
  const human = offendingItems(body);
  const bare = bareChecks(body);
  for (const item of human) console.error(item);
  for (const item of bare) console.error(`checked with no command or result beside it: ${item}`);
  if (human.length) {
    console.error(
      "Run these yourself (the build, the test, the script) and move them to the checked-off list with the real result."
    );
  }
  return human.length || bare.length ? 1 : 0;
};

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exit(main());

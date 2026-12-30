import assert from "node:assert/strict";
import { test } from "node:test";
import { bareChecks, offendingItems } from "../scripts/check-pr-body.mjs";

const human = (...items) => `### Still needs a human reviewer\n\n${items.map((i) => `- [ ] ${i}`).join("\n")}\n`;

test("a judgment by ear or eye is allowed", () => {
  assert.deepEqual(offendingItems(human("Listen to the coin sound: it sounds like a short bright blip, not a buzz.")), []);
  assert.deepEqual(offendingItems(human("Watch the clip: the door warp looks smooth, with no flash.")), []);
});

test("a step an agent can run is refused", () => {
  assert.equal(offendingItems(human("Run `pnpm test` and check it passes.")).length, 1);
  assert.equal(offendingItems(human("Build the studio and listen to the Sounds page.")).length, 1);
  assert.equal(offendingItems(human("Confirm the build passes.")).length, 1);
});

test("an unknown opening verb is refused, so new phrasing cannot slip through", () => {
  assert.equal(offendingItems(human("Execute the script, then it sounds fine.")).length, 1);
  assert.equal(offendingItems(human("Ponder whether it sounds right.")).length, 1);
});

test("a weak verb needs a judgment by eye or ear", () => {
  assert.equal(offendingItems(human("Check the Library page.")).length, 1);
  assert.deepEqual(offendingItems(human("Check by ear that the footsteps are quieter than the coin.")), []);
});

test("hardware, another browser or an account needs Blocked by", () => {
  assert.equal(offendingItems(human("Listen on a real device: iOS Safari keeps playing after a call.")).length, 1);
  assert.deepEqual(
    offendingItems(
      human(
        "Listen on iOS Safari after a phone call: sound comes back after a tap. Blocked by: no iOS device here (`open -a Simulator` is blocked in the sandbox)."
      )
    ),
    []
  );
});

test("only the human section is judged", () => {
  const body = "### Already verified by the agent\n\n- [ ] Run `pnpm test`\n\n### Still needs a human reviewer\n\n_None._\n";
  assert.deepEqual(offendingItems(body), []);
});

test("a checked box needs a command or a result", () => {
  const body = "### Already verified by the agent\n\n- [x] Tests pass\n- [x] `pnpm typecheck` passes\n";
  assert.deepEqual(bareChecks(body), ["- [x] Tests pass"]);
  assert.deepEqual(bareChecks("### Already verified by the agent\n\n- [x] Tests pass: 13 of 13\n"), []);
});

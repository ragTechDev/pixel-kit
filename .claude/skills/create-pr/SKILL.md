---
name: create-pr
description: Opens a pull request for pixel-kit with a body a reviewer can act on without asking anything. Splits the test plan into what the agent ran and confirmed (checked off, with the real command and result) and the few judgments only a human can make (what to see or hear, where, and what a failure is), attaches real screenshots or GIFs for anything that changes what is drawn, and states the public API and size change. Use when a branch's work is done and its tests pass, when rewriting an existing PR's description, or when asked to "open a PR".
argument-hint: "[issue number] [--base <branch>] [--rewrite <pr number>]"
allowed-tools: Bash, Read, Grep, Skill, Agent
---

You are opening, or rewriting, a pull request for pixel-kit. The reader is a maintainer who has not seen your session. They should know in one minute what changed, what you already proved, and exactly what is left for them to judge. Everything an agent can run, you run; the reviewer's time is for judgment.

The blank body is `.github/PULL_REQUEST_TEMPLATE.md`. Keep its sections and order. Delete the HTML comments and any block that does not apply. Write prose by [the writing rules](#writing-rules) below.

If you have not run the checks yet, run [`verify-pixel-kit`](../verify-pixel-kit/SKILL.md) first. Do not write "passes" for anything you did not run in this session.

## Step 1: Gather context

```sh
git branch --show-current
git fetch origin
git log --oneline origin/main..HEAD
git diff --name-only origin/main...HEAD
gh pr list --head "$(git branch --show-current)" --json number,url,state
```

- Nothing ahead of `origin/main`: report "Nothing to push" and stop.
- A PR already exists for the branch: with `--rewrite`, edit it (Step 5). Otherwise report its URL and stop.
- A stacked change (its base is another feature branch): note "Stacked on #N" and open the PR against that branch, not `main`.
- Find the issue: `$ARGUMENTS`, then `#N` in the commit messages, then the branch name. Never invent a number.

Read the package guidance for each package the diff touches: the root `CLAUDE.md`, then `packages/<package>/CLAUDE.md`.

## Step 2: Write the opening

**What and why**: 1-3 sentences on the effect for someone using the kit. Name the keyword link (`Closes #N`, `Part of #N`, `Stacked on #N`).

**Kind of change**: tick what is true.

**Changes**: one bullet per file or area, with the name of each new or changed export. Say what the file list does not: a new entry point, a changed default, a budget raised on purpose.

## Step 3: Public API and size

Per package and entry: exports added, changed or removed. Check the repo's hard rule: a changed export is named in the PR, the package README, the CHANGELOG, the studio Docs, and, for the engine, `test/api.test.mjs`. Say which of those you updated.

Size: run `pnpm size` and give the gzipped bytes before and after, against the baseline the package keeps (the README table for `pixel-sprites`, the budgets in `scripts/size.mjs` for `pixel-engine`). A raised budget says why. No size change: write "No change".

A new dependency needs its gzipped size and licence here, or the PR does not open.

## Step 4: Evidence and the test plan

### Evidence

If the change alters what is drawn, shown or heard, attach the real artifact. Follow [attach-evidence](reference/attach-evidence.md): `node scripts/studio-shot.mjs` for screens, a stamped GIF for motion, an mp4 clip for sound, a table of before and after at the widths that matter. A refactor says "Nothing should look different" and shows the same screen before and after.

### Already verified by the agent

Every automated check you ran in this session, checked, with the command and the real result: counts, byte sizes, a `PASS` line. An unchecked box here says what stopped you. Never claim a check you did not run, and never leave a check here for the reviewer to repeat.

For a change the agent cannot hear (sound), put the code-level proof here: with a mocked `AudioContext`, the nodes, frequencies and gains a sound produced, from a test that ran. Attach the real output as a short mp4 clip under Evidence (see [attach-evidence](reference/attach-evidence.md#sound)); the reviewer's "Listen to ..." box cites a time in it.

### Still needs a human reviewer

Only what blocks merge and an agent cannot do: a judgment by eye or ear, or a device, OS, browser or account the agent lacks. Every box:

- starts unchecked and opens with a judgment verb (Listen, Watch, Look);
- names what to see or hear and where (a route, a control, a clip time);
- says what a failure looks or sounds like;
- for a device or account step, carries `Blocked by:` (the command you tried, what stopped it).

Anything that can wait until after merge is a sentence ("After merge, not blocking: ..."), not a box. If every claim was verified above and nothing perceptible changed, write one sentence saying that instead of a checklist.

Do not hand the reviewer a step a script can run (a build, a test, a screenshot). Run it, attach the result, and keep only the judgment.

### Checklist

Tick only what is true for this diff. A box that does not apply says `n/a` and why.

## Step 5: Check, then open

Save the body to a scratch file and run:

```sh
pnpm check:pr-body "$TMPDIR/pr-body.md"
```

It fails a body that gives a human a runnable step, or checks a box with no command or result beside it. Fix what it names and run it again. Then:

```sh
git push -u origin "$(git branch --show-current)"      # never force-push unless asked
gh pr create --base <base> --title "<type>(<scope>): <subject>" --body-file "$TMPDIR/pr-body.md"
```

To rewrite an existing PR, use `gh pr edit <number> --body-file "$TMPDIR/pr-body.md"` and, if the base is wrong, `--base`.

The body ends with `🤖 Generated with [Claude Code](https://claude.com/claude-code)`. The title follows `type(scope): subject`, with `!` after the scope for a breaking change. Print the PR URL.

## Writing rules

- Second person, active voice, present tense. One idea per sentence.
- Say each fact once. Leave out a section that has nothing to say.
- Name the behaviour change, not the diff.
- Write for a reader who has none of your context: no "as discussed", no bare issue numbers as the only reason.
- Numerals for quantities. Spell out "for example" and "that is".
- Cut "simply", "just", "easily", "obviously".

## Guardrails

- Never claim a check you did not run, and never leave a runnable step to the reviewer.
- Never force-push without being asked.
- A PR with no linked issue says so in one line. It does not invent a number.
- Evidence files go on a throwaway `evidence/pr-<N>` branch, never in the PR's own diff.
- Confirm before pushing unless the user asked for the PR by name.

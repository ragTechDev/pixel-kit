---
name: review-pr
description: Reviews a pixel-kit pull request the way its description asks to be reviewed. Reads the PR's "Still needs a human reviewer" boxes, checks that the "Already verified by the agent" claims are real by re-running the cheap ones, and reviews the diff against the repo's hard rules. Use when asked to "review PR N" or when a PR is ready for review.
argument-hint: "<pr number>"
allowed-tools: Bash, Read, Grep, Skill
---

Review pull request `$ARGUMENTS`. A PR description is a claim; your job is to find out whether it holds.

## 1. Read the PR as its author wrote it

```sh
gh pr view <n> --json title,body,baseRefName,headRefName,files
gh pr diff <n>
```

Read the root `CLAUDE.md` and the guidance for each package the diff touches. Note the base branch: a stacked PR is reviewed against its base, not `main`.

## 2. Test the claims

- For each checked box under "Already verified by the agent", re-run the cheapest ones (typecheck, the package's tests, `pnpm size`) on the PR's branch, with [`verify-pixel-kit`](../verify-pixel-kit/SKILL.md). A claim you cannot reproduce is a finding.
- Open each attached screenshot or GIF. Does it show what the PR says?
- For each unchecked box under "Still needs a human reviewer", decide whether a script could settle it. If so, say so; it should not be a human step.

## 3. Review the diff against the hard rules

Constrained customisation (no user art, audio data or code; colours through `parseHex`); the core entry stays pure; no new dependency without size and licence; a changed export is in the README, CHANGELOG, studio Docs and `test/api.test.mjs`; new art files are in `LICENSE-ART.md`; kit versus game placement; no secrets. For correctness, use the `code-review` skill, or `dx-harness:dx-code-review` when posting inline comments.

## 4. Report

For each finding: the file and line, what is wrong, and what the failing input or state is. Mark a finding blocking only when it breaks a rule or a stated acceptance criterion. End with what you could not check (sound, a device) so the human knows what they still own. Do not edit, push or merge.

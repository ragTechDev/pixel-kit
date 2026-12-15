/**
 * The measured figures the front page quotes. Each one comes from a script or a run you can repeat, and the notes say
 * how, so a reader can check them. Update them together with the measurement, never by hand-waving.
 *
 * - Engine size: `pnpm size` in packages/pixel-engine (the README's Size table).
 * - Starter size: `node studio/scripts/starter-size.mjs`.
 * - Frame time: `node studio/scripts/perf.mjs` (builds on `pnpm build:studio`).
 * - Agent cost: one scaffolding run, shown on the Docs page under "What scaffolding costs".
 */
export const stats = {
    engineGzipKB: 3.4,
    starterGzipKB: 70,
    agentCostUSD: 0.1,
    agentModelSeconds: 51,
    perf: {
        throttle: 6,
        fps: 60,
        workPerFrameMs: 7.7,
        frameBudgetMs: 16.7,
        heavyThrottle: 8,
        heavyWorkPerFrameMs: 11.7,
        machine: "Apple M4 Pro",
        browser: "Chrome 159",
        date: "2026-12-15"
    }
} as const;

import assert from "node:assert/strict";
import test from "node:test";
import { fitTouchScreen, fitWindow, TARGET_HEIGHT } from "../dist/index.js";

test("the zoom is a whole number near the target height and the view fills the window", () => {
    for (const [width, height] of [[1280, 720], [1920, 1080], [390, 844], [320, 200], [800, 100]]) {
        const { scale, view } = fitWindow({ width, height });
        assert.ok(Number.isInteger(scale) && scale >= 1);
        assert.ok(view.width * scale <= width && width - view.width * scale < scale, "no more than a zoomed pixel left over across");
        assert.ok(view.height * scale <= height && height - view.height * scale < scale, "and down");
    }
    assert.equal(fitWindow({ width: 1344, height: 168 * 4 }).scale, 4);
    assert.equal(fitWindow({ width: 1000, height: 400 }, 100).scale, 4, "a different target");
    assert.equal(TARGET_HEIGHT, 168);
});

// Screens as a browser reports them, the same either way round; a window that fills the screen, upright or turned.
const PHONE = { width: 390, height: 844 };
const SMALL = { width: 375, height: 667 };
const SQUARE = { width: 466, height: 678 };
const TABLET = { width: 820, height: 1180 };
const whole = (s) => ({ width: s.width, height: s.height });
const turned = (s) => ({ width: s.height, height: s.width });
const up = (screen) => ({ screen, landscape: false });
const side = (screen) => ({ screen, landscape: true });
const fit = (win, touch) => fitTouchScreen(win, touch, { target: 256 });

test("a touch screen keeps its zoom when turned; a phone held sideways zooms further, never less than upright", () => {
    for (const s of [SQUARE, TABLET]) assert.equal(fit(turned(s), side(s)).scale, fit(whole(s), up(s)).scale);
    assert.equal(fit(whole(PHONE), up(PHONE)).scale, 3);
    assert.equal(fit(turned(PHONE), side(PHONE)).scale, 4);
    assert.equal(fit(turned(PHONE), side(PHONE)).short, true);
    assert.equal(fit(turned(SQUARE), side(SQUARE)).short, false);
    assert.equal(fit(turned(SMALL), side(SMALL)).scale, 3, "a small phone keeps its upright zoom");
    assert.equal(fitTouchScreen(whole(PHONE), up(PHONE)).scale, fitWindow(whole(PHONE)).scale, "upright, as fitWindow");
});

test("the zoom is read from the screen, so toolbars and an upright keyboard do not change it", () => {
    assert.equal(fit({ width: 844, height: 340 }, side(PHONE)).scale, 4);
    assert.equal(fit({ width: 678, height: 420 }, side(SQUARE)).scale, 3);
    assert.ok(fit({ width: 390, height: 420 }, up(PHONE)).scale <= 3, "a window left wider than tall upright is not doubled");
});

test("a window that is only part of its screen is fitted to itself and shows at least the least", () => {
    for (const [win, touch] of [
        [{ width: 320, height: 1180 }, up(TABLET)],
        [{ width: 820, height: 500 }, up(TABLET)],
        [{ width: 412, height: 450 }, up({ width: 412, height: 915 })],
        [{ width: 800, height: 600 }, side({ width: 1080, height: 1920 })]
    ]) {
        const { scale, view, short } = fit(win, touch);
        const tiles = [view.width / 16, view.height / 16];
        assert.ok(Math.min(...tiles) >= 6 && Math.max(...tiles) >= 13, `${win.width}x${win.height}: ${tiles}`);
        assert.ok(Number.isInteger(scale) && scale >= 1 && !short);
        assert.ok(view.width * scale <= win.width && win.width - view.width * scale < scale);
    }
    const custom = fitTouchScreen({ width: 320, height: 1180 }, up(TABLET), { target: 256, minTiles: { short: 2, long: 2 } });
    assert.ok(custom.scale > fit({ width: 320, height: 1180 }, up(TABLET)).scale, "the least is the caller's");
});

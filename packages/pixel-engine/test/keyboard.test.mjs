import assert from "node:assert/strict";
import test from "node:test";
import { scrollToShow, visibleArea } from "../dist/index.js";
import { watchVisibleArea } from "../dist/dom.js";

test("with no visual viewport the whole window is in view and no keyboard is open", () => {
    assert.deepEqual(visibleArea(800), { top: 0, height: 800, keyboard: false });
    assert.deepEqual(visibleArea(800, { height: 0, offsetTop: 0 }), { top: 0, height: 800, keyboard: false });
});

test("an on-screen keyboard leaves the view's height, from where the view starts", () => {
    assert.deepEqual(visibleArea(844, { height: 844, offsetTop: 0 }), { top: 0, height: 844, keyboard: false });
    assert.deepEqual(visibleArea(844, { height: 790, offsetTop: 0 }), { top: 0, height: 790, keyboard: false }, "a toolbar is not a keyboard");
    assert.deepEqual(visibleArea(844, { height: 508, offsetTop: 120 }), { top: 120, height: 508, keyboard: true });
    assert.deepEqual(visibleArea(390, { height: 180, offsetTop: 0 }), { top: 0, height: 180, keyboard: true }, "a phone held sideways");
    assert.equal(visibleArea(844, { height: 400, offsetTop: 0, scale: 2 }).keyboard, false, "a pinch zoom is not a keyboard");
    assert.equal(visibleArea(844, { height: 700, offsetTop: 0 }, 100).keyboard, true, "the threshold can be set");
    assert.equal(visibleArea(600, { height: 650, offsetTop: -4 }).height, 600, "never more than the layout, never above it");
    assert.equal(visibleArea(600, { height: 650, offsetTop: -4 }).top, 0);
});

test("scrollToShow leaves a target in view where it is, and scrolls only as far as needed", () => {
    const view = { top: 100, bottom: 400 };
    assert.equal(scrollToShow(view, { top: 150, bottom: 200 }, 30), 30, "in view: no jump");
    assert.equal(scrollToShow(view, { top: 380, bottom: 440 }, 30, 10), 80, "below: up by the overflow and the margin");
    assert.equal(scrollToShow(view, { top: 60, bottom: 120 }, 30, 10), 0, "above: down, never past the top");
    assert.equal(scrollToShow(view, { top: 90, bottom: 130 }, 50), 40);
    assert.equal(scrollToShow(view, { top: 300, bottom: 700 }, 0), 200, "taller than the view: from its top");
});

const fakeWindow = (innerHeight, viewport) => {
    const win = Object.assign(new EventTarget(), { innerHeight, scrolled: [], scrollTo: (x, y) => win.scrolled.push([x, y]) });
    if (viewport) win.visualViewport = Object.assign(new EventTarget(), viewport);
    return win;
};

test("watchVisibleArea says the area now and when it changes, and puts a pinned page back when the keyboard closes", () => {
    const win = fakeWindow(844, { height: 844, offsetTop: 0 });
    const seen = [];
    const stop = watchVisibleArea((area) => seen.push(area), { window: win });
    assert.deepEqual(seen, [{ top: 0, height: 844, keyboard: false }]);
    Object.assign(win.visualViewport, { height: 508, offsetTop: 0 });
    win.visualViewport.dispatchEvent(new Event("resize"));
    win.visualViewport.dispatchEvent(new Event("resize"));
    assert.equal(seen.length, 2, "only a change is told");
    win.visualViewport.offsetTop = 90;
    win.visualViewport.dispatchEvent(new Event("scroll"));
    assert.deepEqual(seen.at(-1), { top: 90, height: 508, keyboard: true });
    assert.deepEqual(win.scrolled, []);
    Object.assign(win.visualViewport, { height: 844, offsetTop: 0 });
    win.dispatchEvent(new Event("orientationchange"));
    assert.deepEqual(seen.at(-1), { top: 0, height: 844, keyboard: false });
    assert.deepEqual(win.scrolled, [[0, 0]], "the page is scrolled back to its top");
    stop();
    win.visualViewport.height = 400;
    win.visualViewport.dispatchEvent(new Event("resize"));
    assert.equal(seen.length, 4, "stopped");
});

test("watchVisibleArea works without a visual viewport, and can leave the scroll alone", () => {
    const win = fakeWindow(700);
    const seen = [];
    watchVisibleArea((area) => seen.push(area), { window: win });
    win.innerHeight = 500;
    win.dispatchEvent(new Event("resize"));
    assert.deepEqual(seen, [
        { top: 0, height: 700, keyboard: false },
        { top: 0, height: 500, keyboard: false }
    ]);
    const other = fakeWindow(844, { height: 400, offsetTop: 0 });
    watchVisibleArea(() => {}, { window: other, resetScroll: false });
    other.visualViewport.height = 844;
    other.visualViewport.dispatchEvent(new Event("resize"));
    assert.deepEqual(other.scrolled, []);
});

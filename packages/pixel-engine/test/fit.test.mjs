import assert from "node:assert/strict";
import test from "node:test";
import { fitWindow, TARGET_HEIGHT } from "../dist/index.js";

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

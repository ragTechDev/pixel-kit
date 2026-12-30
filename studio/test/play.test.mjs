// Plays the demo world headlessly: bundles studio/src/play/game.ts with the same source aliases the
// studio uses, then drives it with a fake canvas. This is what checks that the sprites and the engine
// agree: collision comes from the library's map data, movement and scenes from the engine.
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import test, { afterEach, before, beforeEach } from "node:test";
import { build } from "esbuild";

const src = (pkg, file) => fileURLToPath(new URL(`../../packages/${pkg}/src/${file}`, import.meta.url));
const aliases = {
    "@ragtechdev/pixel-sprites": src("pixel-sprites", "index.ts"),
    "@ragtechdev/pixel-sprites/canvas": src("pixel-sprites", "canvas/index.ts"),
    "@ragtechdev/pixel-engine": src("pixel-engine", "index.ts")
};

class FakeOffscreenCanvas {
    constructor(width, height) {
        this.width = width;
        this.height = height;
    }
    getContext() {
        return { createImageData: (w, h) => ({ data: { set() {} }, width: w, height: h }), putImageData() {} };
    }
}

let play;
let maps;

before(async () => {
    globalThis.OffscreenCanvas = FakeOffscreenCanvas;
    const bundle = await build({
        stdin: {
            contents: `export * from "./src/play/game"; export * from "./src/play/maps"; import { paintRaster } from "@ragtechdev/pixel-sprites/canvas"; export { paintRaster }; export { animalInk, drinkCycle, buildIcon, toVariant, buildObject, buildAnimal, doorBoxes, mapDrawables, solidBoxes } from "@ragtechdev/pixel-sprites";`,
            resolveDir: fileURLToPath(new URL("..", import.meta.url)),
            loader: "ts"
        },
        bundle: true,
        write: false,
        format: "esm",
        platform: "node",
        logLevel: "silent",
        plugins: [{
            name: "source-aliases",
            setup(b) {
                b.onResolve({ filter: /^@ragtechdev\// }, (args) => (aliases[args.path] ? { path: aliases[args.path] } : undefined));
            }
        }]
    });
    const code = bundle.outputFiles[0].text;
    const loaded = await import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`);
    play = loaded.createPlay;
    maps = loaded;
});

const frame = 1 / 60;
const hold = (p, direction, seconds) => {
    p.game.input.press(direction);
    for (let i = 0; i < Math.round(seconds / frame); i += 1) p.game.advance(frame);
    p.game.input.release(direction);
    p.game.advance(frame);
};
// The tile the hero's feet are on.
// Holds a direction until the hero goes through a door, then lets go at once.
const holdThroughDoor = (p, direction, seconds = 3) => {
    const from = p.place();
    p.game.input.press(direction);
    for (let i = 0; i < Math.round(seconds / frame) && p.place() === from; i += 1) p.game.advance(frame);
    p.game.input.release(direction);
    p.game.advance(frame);
};
const at = (p) => [Math.floor((p.hero.feet.x + p.hero.feet.width / 2) / 16), Math.floor((p.hero.feet.y + p.hero.feet.height / 2) / 16)];
// Puts the hero in the top-left of a tile, as the world's doors and spawns do.
const put = (p, tx, ty, facing) => p.hero.teleport(tx * 16, ty * 16, facing);

test("the hero starts on the path in the town, facing the viewer", () => {
    const p = play();
    assert.equal(p.place(), "town");
    assert.deepEqual(at(p), [7, 8]);
    assert.equal(p.hero.facing, "down");
});

test("walking up the path to the door goes inside, and walking down out of the door comes back", () => {
    const p = play();
    hold(p, "up", 0.5);
    assert.equal(p.place(), "town", "still short of the door");
    holdThroughDoor(p, "up"); // onto the door at (7,5)
    assert.equal(p.place(), "restaurant", "the door warps");
    assert.deepEqual(at(p), [7, 10], "arriving just inside the gap in the near wall");
    assert.equal(p.hero.facing, "up");
    holdThroughDoor(p, "down"); // through the gap in the near wall, at (7,11)
    assert.equal(p.place(), "town");
    assert.deepEqual(at(p), [7, 6], "back in front of the house door");
    assert.equal(p.hero.facing, "down");
});

test("a grocer's stands on the pavement: its door leads in, and the way out puts the hero back in front of it", () => {
    const p = play();
    put(p, 12, 13, "up");
    holdThroughDoor(p, "up"); // onto the grocer door at (12,12)
    assert.equal(p.place(), "grocer");
    assert.deepEqual(at(p), [7, 10], "arriving just inside the gap in the near wall");
    holdThroughDoor(p, "down");
    assert.equal(p.place(), "town");
    assert.deepEqual(at(p), [12, 13], "on the pavement in front of the grocer door, not at the restaurant");
    assert.equal(p.hero.facing, "down");
});

test("the walls beside a door block the way, right up to the foot of the wall, even though the door itself is open", () => {
    const p = play();
    put(p, 6, 6, "up");
    hold(p, "up", 0.5);
    assert.equal(p.place(), "town");
    assert.deepEqual(at(p), [6, 6]);
    assert.equal(p.hero.feet.y, 96, "the feet are on the line the wall stands on, not a tile away");
});

test("a building can be walked right up to, and its wall stopped at the drawn edge, not at the edge of its tiles", () => {
    const p = play();
    const town = maps.places.town.map;
    const walls = maps.solidBoxes(town).filter((box) => box.width >= 16 && box.height >= 32);
    const wall = walls.reduce((a, b) => (b.x < a.x ? b : a));
    p.hero.teleport(wall.x - 30, wall.y + 16 - 12, "right");
    hold(p, "right", 1);
    assert.equal(p.hero.feet.x + p.hero.feet.width, wall.x, "flush with the wall");
    assert.equal(wall.x % 16, 4, "which is inset from the tile edge by the roof's overhang, so it is closer than a tile");
});

test("a hero behind a building is covered by it, and one in front covers it", () => {
    const p = play();
    const town = maps.places.town.map;
    const building = maps.mapDrawables(town, "summer").standing.find((d) => d.raster.height >= 48);
    const walls = maps.solidBoxes(town).filter((box) => box.width >= 16 && box.height >= 32);
    const wall = walls.reduce((a, b) => (b.x < a.x ? b : a));
    const order = () => {
        p.game.advance(frame);
        const ctx = fakeContext();
        p.game.render(ctx);
        const hero = ctx.draws.indexOf(heroDraw(p, ctx));
        const built = ctx.draws.findIndex(([, x, y]) => x === building.x - p.camera.x && y === building.y - p.camera.y);
        return { hero, built };
    };
    // Up in the roof rows, behind the wall: the hero's feet end on the top of the wall, under the roof.
    p.hero.teleport(wall.x + 10, wall.y - 40, "down");
    hold(p, "down", 1);
    assert.equal(p.hero.feet.y + p.hero.feet.height, wall.y, "stopped at the top of the wall");
    let { hero, built } = order();
    assert.ok(hero >= 0 && built > hero, "the building is drawn after the hero, so it covers them");
    // In front of the building.
    p.hero.teleport(wall.x + 10, wall.y + wall.height + 20, "up");
    ({ hero, built } = order());
    assert.ok(hero > built, "the hero is drawn after the building");
});

// The animals, the looks and the fruit are chosen at random, so a test that waits for them to do something would run differently every time (and
// fail now and then on a slow or lucky run). Every test therefore runs with a seeded source in place of Math.random; `seeded` picks another seed
// for one test that wants it.
const source = (seed) => {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
};
const seeded = (seed, run) => {
    const original = Math.random;
    Math.random = source(seed);
    try {
        return run();
    } finally {
        Math.random = original;
    }
};
let unseeded;
beforeEach(() => {
    unseeded = Math.random;
    Math.random = source(Number(process.env.PLAY_SEED ?? 1));
});
afterEach(() => {
    Math.random = unseeded;
});

// The ducks wander along the shore and could be in the hero's way: a test of the shore and the water takes them out of it, as a hen in the hen house is.
const withoutDucks = (p) => {
    for (const duck of p.critters().filter((a) => a.config.species === "duck")) duck.inside = true;
    return p;
};

test("the hero cannot walk onto the water part of the shore, only the grass and sand above it", () => {
    const p = withoutDucks(play());
    // The shore row at y = 14 is grass, then sand, then water from its pixel row 8.
    put(p, 9, 12, "down"); // grass beside the grocer
    hold(p, "down", 2);
    assert.equal(p.hero.feet.y + p.hero.feet.height, 14 * 16 + 8, "stopped at the edge of the water, on the sand");
    hold(p, "right", 1);
    assert.equal(p.hero.feet.y + p.hero.feet.height, 14 * 16 + 8, "and can walk along the shore");
});

test("water blocks the hero but turns them to face it", () => {
    const p = withoutDucks(play());
    put(p, 7, 16, "down");
    hold(p, "right", 0.5);
    assert.deepEqual(at(p), [7, 16], "(8,16) is water");
    assert.equal(p.hero.feet.x + p.hero.feet.width, 8 * 16, "right up to its edge");
    assert.equal(p.hero.facing, "right");
});

test("a tree trunk blocks, but its canopy does not", () => {
    const p = play();
    // The trunk is drawn 8 px wide and ends 3 px above its tile's bottom edge, and it blocks where it is drawn. The hero's cell
    // starts 4 px higher than the tile, so its feet are well inside the trunk's rows (a hero that only grazes the base is nudged past).
    p.hero.teleport(17 * 16, 11 * 16 - 4, "left");
    hold(p, "left", 0.5);
    assert.equal(p.hero.feet.x, 16 * 16 + 12, "the trunk at (16,11) blocks, right up to its drawn edge, 4 px inside the tile");
    put(p, 17, 10, "left");
    hold(p, "left", 0.5);
    assert.ok(p.hero.feet.x < 16 * 16, "the canopy at (16,10) is open: the hero walks under it");
});

test("a fruit tree blocks only its foot, and a row of a field can be walked along", () => {
    const p = play();
    // The apple tree at (0,0) is 2 by 3 tiles: its crown rows are open and its bottom row, (0,2) and (1,2), is solid.
    put(p, 3, 0, "left");
    hold(p, "left", 0.5);
    assert.ok(p.hero.feet.x < 2 * 16 && p.hero.feet.x >= 0, "the crown at (2,0) is open");
    p.hero.teleport(3 * 16, 5 * 16 - 4, "left");
    hold(p, "left", 0.5);
    assert.ok(p.hero.feet.x >= 2 * 16, "the foot of the tree at (2,3) blocks");
    // The tilled row between the crops is open, so the hero walks along the field.
    put(p, 5, 11, "left");
    hold(p, "left", 2);
    assert.deepEqual(at(p), [0, 11], "along the whole open row");
});

test("crops block only their base: the hero walks in behind a tomato's leaves, between plants and along the back of the row", () => {
    const p = play();
    // The tomato at (1,12): the hero walks in under its leaves and stops flush against its base.
    put(p, 1, 11, "down");
    hold(p, "down", 1);
    const base = maps.solidBoxes(p.map()).find((b) => b.x >= 16 && b.x < 32 && b.y >= 12 * 16 && b.y < 13 * 16);
    assert.ok(base && base.height <= 8, "the box is just the foot of the plant");
    assert.equal(p.hero.feet.y + p.hero.feet.height, base.y, "right up to where its base is drawn");
    assert.ok(p.hero.feet.y > 12 * 16 - 8, "which is inside the plant's own tile, behind its leaves");
    // The empty tile at (3,12) between the tomatoes and the corn is a way through.
    put(p, 3, 11, "down");
    hold(p, "down", 1.5);
    assert.ok(p.hero.y >= 13 * 16 - 4, "walked between the tomatoes and the corn and out the other side, to the water's edge");
    // Behind the row, the whole way along it.
    p.hero.teleport(5 * 16, 12 * 16 - 8, "left");
    hold(p, "left", 2);
    assert.equal(p.hero.feet.x, 0, "behind carrot, tomatoes and corn alike, all the way to the map edge");
});

const tap = (p, action) => {
    p.game.input.press(action);
    p.game.advance(frame);
    p.game.input.release(action);
    p.game.advance(frame);
};
const wait = (p, seconds) => {
    for (let i = 0; i < Math.round(seconds / frame); i += 1) p.game.advance(frame);
};

test("A in front of a crop picks it: the hero holds the vegetable, and the crop is gone from the field", () => {
    const p = play();
    put(p, 0, 9, "down");
    assert.equal(p.carrying(), undefined);
    tap(p, "a");
    assert.equal(p.carrying(), "veg_carrot", "the carrot at (0,10) is picked");
    assert.equal(p.map().objects.some((o) => o.id === "crop_carrot" && o.x === 0 && o.y === 10), false, "and is gone from the soil");
    // The hero stands still while picking it up, then walks off holding it.
    const before = p.hero.x;
    p.game.input.press("right");
    for (let i = 0; i < 20; i += 1) p.game.advance(frame);
    assert.equal(p.hero.x, before, "still bending down");
    wait(p, 1);
    hold(p, "right", 0.2);
    assert.ok(p.hero.x > before, "free to walk once it is held");
    assert.equal(p.carrying(), "veg_carrot");
});

test("picking from a tomato or corn plant takes one, and the bare plant stays when none are left", () => {
    const p = play();
    const plant = (id, x) => p.map().objects.find((o) => o.id === id && o.x === x && o.y === 12);
    // The tomato at (1,12) carries 3. Each pick takes one; put it down to pick again.
    const pick = () => {
        put(p, 1, 11, "down");
        hold(p, "down", 1);
        tap(p, "a");
        wait(p, 1.2);
    };
    const putDown = () => {
        put(p, 8, 14, "right");
        tap(p, "a");
    };
    assert.equal(plant("crop_tomato", 1).count, 3);
    pick();
    assert.equal(p.carrying(), "veg_tomato", "a tomato is picked");
    assert.equal(plant("crop_tomato", 1).count, 2, "and two are left");
    assert.notEqual(plant("crop_tomato", 1).bearing, "none");
    putDown();
    pick();
    assert.equal(plant("crop_tomato", 1).count, 1);
    putDown();
    pick();
    assert.ok(plant("crop_tomato", 1), "the plant is still there");
    assert.deepEqual([plant("crop_tomato", 1).count, plant("crop_tomato", 1).bearing], [0, "none"], "bare once the last is gone");
    putDown();
    assert.equal(p.carrying(), undefined);
    put(p, 1, 11, "down");
    hold(p, "down", 1);
    tap(p, "a");
    assert.equal(p.carrying(), undefined, "a bare plant gives nothing");
    // Corn is the same: the plant at (4,12) carries 2 cobs.
    put(p, 4, 11, "down");
    hold(p, "down", 1);
    tap(p, "a");
    assert.equal(p.carrying(), "veg_corn");
    assert.equal(plant("crop_corn", 4).count, 1);
    assert.notEqual(plant("crop_corn", 4).bearing, "none");
    // A carrot is taken up whole.
    put(p, 0, 9, "down");
    wait(p, 1.2);
    tap(p, "a");
    assert.equal(p.map().objects.some((o) => o.id === "crop_carrot" && o.x === 0 && o.y === 10), true, "hands are full, so the carrot stays");
});

test("a held vegetable is drawn with the hero, over its head while it is lifted", () => {
    const p = play();
    put(p, 0, 9, "down");
    tap(p, "a");
    const carrot = maps.buildObject("veg_carrot");
    const picture = maps.paintRaster(carrot);
    const drawn = () => {
        const ctx = fakeContext();
        p.game.render(ctx);
        return { hero: heroDraw(p, ctx), item: ctx.draws.find(([canvas]) => canvas === picture) };
    };
    wait(p, 0.7);
    let { hero, item } = drawn();
    assert.ok(item[2] + carrot.height <= hero[2] + 4, "the vegetable is above the avatar's head");
    wait(p, 1);
    ({ hero, item } = drawn());
    assert.ok(item[2] > hero[2], "and is then carried lower, in front of the body");
});

test("hands full: A does not pick up a second thing, and A with nothing in front puts it down", () => {
    const p = play();
    put(p, 0, 9, "down");
    tap(p, "a");
    wait(p, 1.2);
    put(p, 1, 9, "down");
    tap(p, "a");
    assert.equal(p.carrying(), "veg_carrot", "still holding the carrot");
    assert.equal(p.map().objects.some((o) => o.id === "crop_radish"), true, "the radish stays in the field");
    put(p, 8, 14, "right");
    tap(p, "a");
    assert.equal(p.carrying(), undefined, "put down");
});

test("A under a tree that bears fruit picks one, and the tree carries one fewer", () => {
    const p = play();
    put(p, 0, 7, "up");
    hold(p, "up", 1);
    const orange = () => p.map().objects.find((o) => o.id === "fruit_tree" && o.x === 0 && o.y === 3);
    assert.equal(orange().count, 5, "the orange tree carries five");
    tap(p, "a");
    assert.equal(p.carrying(), "fruit_orange", "the orange tree at (0,3) is bearing fruit");
    assert.deepEqual([orange().bearing, orange().count, orange().crop], ["fruit", 4, "orange"]);
    wait(p, 1.2);
    tap(p, "a");
    assert.equal(orange().count, 4, "hands are full, so it keeps its four");
    // Put the orange down, then pick the rest: the tree is bare after the last.
    for (let left = 4; left > 0; left -= 1) {
        put(p, 8, 14, "right");
        tap(p, "a");
        put(p, 0, 7, "up");
        hold(p, "up", 1);
        tap(p, "a");
        wait(p, 1.2);
        assert.equal(orange().count, left - 1);
    }
    assert.equal(orange().bearing, "none", "bare once the last is picked");
    put(p, 8, 14, "right");
    tap(p, "a");
    put(p, 0, 7, "up");
    hold(p, "up", 1);
    tap(p, "a");
    assert.equal(p.carrying(), undefined, "and it gives nothing more");
});

test("a tree in blossom or still young gives nothing", () => {
    const p = play();
    // The cherry at (2,0) is in flower: stand under its crown with its trunk in front.
    p.hero.teleport(2 * 16, 45, "up");
    tap(p, "a");
    assert.equal(p.carrying(), undefined, "blossom is not fruit");
    // The pear at (2,3) is young.
    put(p, 2, 7, "up");
    hold(p, "up", 1);
    tap(p, "a");
    assert.equal(p.carrying(), undefined, "a young tree bears nothing");
});

test("speaking to a character puts a comment over them for a moment, and a heart (giving what the hero holds) if they are holding something", () => {
    const p = play();
    const npc = maps.places.town.npcs[0];
    const small = (icon) => maps.paintRaster(maps.toVariant(icon, { size: 16 }));
    const comment = small(maps.buildIcon("comment"));
    const heart = small(maps.buildIcon("heart", { color: "red" }));
    const drawn = (canvas) => {
        const ctx = fakeContext();
        p.game.render(ctx);
        return ctx.draws.find(([c]) => c === canvas);
    };
    put(p, npc.x - 1, npc.y, "right");
    p.game.advance(frame);
    assert.equal(drawn(comment), undefined, "nothing before they are spoken to");
    tap(p, "a");
    const popup = drawn(comment);
    assert.ok(popup, "a comment appears");
    assert.equal(drawn(heart), undefined, "and not a heart");
    // It sits over the character: centred on them and above their head.
    const spot = (npc.x + 0.5) * 16 - p.camera.x;
    assert.ok(Math.abs(popup[1] + popup[3] / 2 - spot) <= 6, "centred over the character");
    assert.ok(popup[2] + popup[4] <= npc.y * 16 - p.camera.y - 8 + 6, "above their head");
    // Speaking again restarts it rather than adding another.
    tap(p, "a");
    const ctx = fakeContext();
    p.game.render(ctx);
    assert.equal(ctx.draws.filter(([c]) => c === comment).length, 1);
    wait(p, 1.5);
    assert.equal(drawn(comment), undefined, "gone after a moment");
    // Holding a vegetable, the same press shows a heart.
    put(p, 0, 9, "down");
    tap(p, "a");
    wait(p, 1.2);
    assert.equal(p.carrying(), "veg_carrot");
    put(p, npc.x - 1, npc.y, "right");
    tap(p, "a");
    assert.ok(drawn(heart), "a heart appears");
    assert.equal(drawn(comment), undefined, "instead of the comment");
    assert.equal(p.carrying(), undefined, "and the carrot is given away: it is gone from their hands");
    wait(p, 1.5);
    assert.equal(drawn(heart), undefined, "gone after a moment");
});

test("a popup does not follow the hero through a door", () => {
    const p = play();
    const npc = maps.places.town.npcs[0];
    put(p, npc.x - 1, npc.y, "right");
    tap(p, "a");
    holdThroughDoor(p, "up");
    p.hero.teleport(7 * 16, 5 * 16);
    const comment = maps.paintRaster(maps.toVariant(maps.buildIcon("comment"), { size: 16 }));
    const ctx = fakeContext();
    p.game.render(ctx);
    assert.equal(ctx.draws.filter(([c]) => c === comment).length, 0);
});

test("a character in the way blocks the hero", () => {
    const p = play();
    const npc = maps.places.town.npcs[0];
    put(p, npc.x - 1, npc.y, "right");
    hold(p, "right", 0.5);
    assert.deepEqual(at(p), [npc.x - 1, npc.y]);
    assert.equal(p.hero.feet.x + p.hero.feet.width, npc.x * 16, "right up to them");
    put(p, npc.x - 1, npc.y + 1, "right");
    hold(p, "right", 0.25);
    assert.deepEqual(at(p), [npc.x, npc.y + 1], "and the way around is open");
});

test("the hero cannot walk off the map", () => {
    const p = play();
    put(p, 0, 0, "left");
    hold(p, "left", 0.5);
    hold(p, "up", 0.5);
    assert.deepEqual(at(p), [0, 0]);
    assert.deepEqual([p.hero.feet.x, p.hero.feet.y], [0, 0], "right up to the edge");
});

test("the camera stays inside the world wherever the hero is", () => {
    const p = play();
    for (const [x, y] of [[0, 0], [27, 17], [10, 9], [0, 17], [27, 0]]) {
        put(p, x, y, "down");
        p.game.advance(frame);
        assert.ok(p.camera.x >= 0 && p.camera.x <= 448 - 240, `x at ${x},${y}: ${p.camera.x}`);
        assert.ok(p.camera.y >= 0 && p.camera.y <= 288 - 144, `y at ${x},${y}: ${p.camera.y}`);
    }
    put(p, 7, 7, "up");
    hold(p, "up", 0.6); // up to the door at (7,5)
    assert.equal(p.place(), "restaurant");
    p.game.advance(frame);
    assert.ok(p.camera.x >= 0 && p.camera.x <= 256 - 240 && p.camera.y >= 0 && p.camera.y <= 192 - 144, "inside, too");
});

// The hero's draw call: drawn on their tile, centred, and lifted by the height above it.
// What is drawn as a character, as against the ground (always first) and the things that stand on it.
// A raster is drawn as a canvas, so what stands on the ground is told apart from a character by where it is drawn.
const standing = (p, place = "town") => maps.mapDrawables(maps.places[place].map, "summer").standing;
const avatars = (p, ctx, place) => {
    const spots = new Set(standing(p, place).map((d) => `${d.x - p.camera.x},${d.y - p.camera.y}`));
    // The animals in a pen are scenery too: they are not characters.
    for (const c of p.critters()) spots.add(`${Math.round(c.x) - p.camera.x},${Math.round(c.y) - p.camera.y}`);
    return ctx.draws.slice(1).filter(([, x, y]) => !spots.has(`${x},${y}`));
};
const heroDraw = (p, ctx) => ctx.draws.find(([raster, x, y]) => x === p.hero.x - p.camera.x + Math.floor((16 - raster.width) / 2) && y === p.hero.y - p.camera.y - 8);

function fakeContext() {
    const draws = [];
    return { draws, imageSmoothingEnabled: true, fillStyle: "", fillRect() {}, drawImage: (...a) => draws.push(a) };
}

test("a frame draws the ground, then what stands on it and the characters, with the hero among them in the right place", () => {
    const p = play();
    const ctx = fakeContext();
    p.game.advance(1);
    p.game.render(ctx);
    assert.equal(avatars(p, ctx).length, 2, "one character and the hero");
    const [, mx, my] = ctx.draws[0];
    assert.deepEqual([mx, my], [-p.camera.x, -p.camera.y]);
    assert.ok(ctx.draws.slice(1).every(([, x, y]) => Number.isInteger(x) && Number.isInteger(y)), "whole pixels");
    assert.ok(heroDraw(p, ctx), "the hero stands centred on their tile, lifted by the height above it");
});

test("whoever is further down the screen is drawn last", () => {
    const p = play();
    const npc = maps.places.town.npcs[0]; // (9, 8)
    put(p, npc.x, npc.y - 1, "down"); // just above the character
    p.game.advance(1);
    const ctx = fakeContext();
    p.game.render(ctx);
    const ys = avatars(p, ctx).map(([, , y]) => y);
    assert.deepEqual(ys, [...ys].sort((a, b) => a - b), "back to front");
    assert.equal(avatars(p, ctx).at(-1)[2], npc.y * 16 - p.camera.y - 8, "the character in front is last");
});

test("changing the season recolours the map without recreating the game", () => {
    const p = play({ theme: "summer" });
    p.game.advance(1);
    const summer = fakeContext();
    p.game.render(summer);
    p.options.theme = "autumn";
    const autumn = fakeContext();
    p.game.render(autumn);
    assert.notEqual(summer.draws[0][0], autumn.draws[0][0], "a different raster is drawn");
    p.options.theme = "summer";
    const again = fakeContext();
    p.game.render(again);
    assert.equal(again.draws[0][0], summer.draws[0][0], "and summer comes from the cache");
});

test("walking alternates two leg poses within a step, one of them the standing pose", () => {
    const p = play();
    const rasterAt = () => {
        const ctx = fakeContext();
        p.game.render(ctx);
        return heroDraw(p, ctx)[0];
    };
    p.game.advance(1);
    put(p, 7, 8, "up"); // the hero starts facing down, and the walk is up
    p.game.advance(1);
    const standing = rasterAt();
    p.game.input.press("up");
    const seen = new Set();
    for (let i = 0; i < 14; i += 1) {
        p.game.advance(frame); // 14 frames is about half a stride
        seen.add(rasterAt());
    }
    p.game.input.release("up");
    assert.equal(seen.size, 2, "two poses in one step");
    assert.ok(seen.has(standing), "one of them is standing still");
});

test("characters of different widths are centred on their tile", () => {
    const p = play();
    p.game.advance(1);
    // The looks are random, so draw new ones until the characters on screen are not all the same width.
    let ctx = fakeContext();
    p.game.render(ctx);
    for (let tries = 0; tries < 200 && new Set(avatars(p, ctx).map(([raster]) => raster.width)).size < 2; tries += 1) {
        p.randomize();
        ctx = fakeContext();
        p.game.render(ctx);
    }
    assert.ok(new Set(avatars(p, ctx).map(([raster]) => raster.width)).size >= 2, "the hero and a character are not the same width");
    for (const [raster, x] of avatars(p, ctx)) {
        const tileLeft = x - Math.floor((16 - raster.width) / 2);
        assert.equal(tileLeft % 16, (p.camera.x * -1) % 16 === 0 ? 0 : tileLeft % 16, "drawn relative to a tile edge");
        assert.ok(x + raster.width / 2 - tileLeft - 8 <= 1, "centred within a pixel");
    }
});

test("a tap shorter than one update still moves the hero, and turns them", () => {
    const p = play();
    const before = p.hero.y;
    p.game.input.press("down");
    p.game.input.release("down"); // lifted before the game ran
    for (let i = 0; i < 20; i += 1) p.game.advance(frame);
    assert.ok(p.hero.y > before && p.hero.y < before + 4, "a pixel or two down the path");
    assert.equal(p.hero.facing, "down");
});

test("A makes the character in front turn to face the hero", () => {
    const p = play();
    const npc = maps.places.town.npcs[0];
    assert.equal(p.facing(npc), "down", "characters start facing down");
    put(p, npc.x - 1, npc.y, "right"); // to the left of them, looking at them
    p.game.input.press("a");
    p.game.advance(frame);
    p.game.input.release("a");
    assert.equal(p.facing(npc), "left", "they turn toward the hero");
    put(p, npc.x + 1, npc.y, "left");
    p.game.input.press("a");
    p.game.advance(frame);
    p.game.input.release("a");
    p.game.advance(frame);
    assert.equal(p.facing(npc), "right", "and again from the other side");
});

test("A does nothing when nobody is in front", () => {
    const p = play();
    const npc = maps.places.town.npcs[0];
    put(p, npc.x - 1, npc.y, "left"); // looking away from them
    p.game.input.press("a");
    p.game.advance(frame);
    p.game.input.release("a");
    assert.equal(p.facing(npc), "down");
});

test("holding B runs: twice as far in the same time", () => {
    const distance = (running) => {
        const p = play();
        put(p, 12, 1, "right");
        const from = p.hero.x;
        if (running) p.game.input.press("b");
        p.game.input.press("right");
        for (let i = 0; i < 30; i += 1) p.game.advance(frame);
        return p.hero.x - from;
    };
    const walking = distance(false);
    const running = distance(true);
    assert.ok(walking >= 31 && walking <= 33, `walked ${walking}px in half a second: 64 a second`);
    assert.ok(running >= 62 && running <= 66, `ran ${running}px`);
});

test("START changes the season in order, wraps round, and tells the page", () => {
    const told = [];
    const p = play({ theme: "winter", onTheme: (theme) => told.push(theme) });
    const press = () => {
        p.game.input.press("start");
        p.game.advance(frame);
        p.game.input.release("start");
        p.game.advance(frame);
    };
    press();
    assert.equal(p.options.theme, "spring", "winter wraps to spring");
    press();
    press();
    assert.equal(p.options.theme, "autumn");
    assert.deepEqual(told, ["spring", "summer", "autumn"]);
    const q = play({ theme: "summer" });
    q.game.input.press("start");
    q.game.advance(frame);
    assert.equal(q.options.theme, "autumn", "no callback is needed");
    // The war-torn palette is not a season: START never lands on it, and leaves it for spring.
    const r = play({ theme: "ash" });
    r.game.input.press("start");
    r.game.advance(frame);
    assert.equal(r.options.theme, "spring");
    for (let i = 0; i < 8; i += 1) {
        r.game.input.release("start");
        r.game.advance(frame);
        r.game.input.press("start");
        r.game.advance(frame);
        assert.notEqual(r.options.theme, "ash");
    }
});

test("the handheld view is 160 by 144, a classic handheld's screen, and the world still fits it", () => {
    assert.deepEqual({ ...maps.HANDHELD_VIEW }, { width: 160, height: 144 });
    assert.deepEqual({ ...maps.DESKTOP_VIEW }, { width: 240, height: 144 });
    const p = play({ theme: "summer" }, maps.HANDHELD_VIEW);
    assert.deepEqual({ ...p.view }, { width: 160, height: 144 });
    assert.equal(p.camera.width, 160);
    for (const [x, y] of [[0, 0], [27, 17], [10, 9]]) {
        put(p, x, y, "down");
        p.game.advance(frame);
        assert.ok(p.camera.x >= 0 && p.camera.x <= 448 - 160, `x at ${x},${y}: ${p.camera.x}`);
        assert.ok(p.camera.y >= 0 && p.camera.y <= 288 - 144, `y at ${x},${y}: ${p.camera.y}`);
    }
    const ctx = fakeContext();
    p.game.render(ctx);
    assert.equal(avatars(p, ctx).length, 2, "the same character and hero");
});

test("the world works at any view width a phone produces, not only whole tiles", () => {
    // 2x zoom fills 360, 390, 412, 430 and 480 px; 3x fills 540 to 720 px. Both keep the view at 240 px or less.
    for (const screen of [360, 390, 412, 430, 480]) {
        const view = { width: Math.floor(screen / 2), height: 144 };
        const p = play({ theme: "summer" }, view);
        assert.equal(p.camera.width, view.width);
        for (const [x, y] of [[0, 0], [27, 17], [10, 9], [0, 17], [27, 0]]) {
            put(p, x, y, "down");
            p.game.advance(frame);
            assert.ok(p.camera.x >= 0 && p.camera.x <= 448 - view.width, `${screen}px, x at ${x},${y}: ${p.camera.x}`);
        }
        put(p, 7, 7, "up");
        hold(p, "up", 0.6); // through the door
        assert.equal(p.place(), "restaurant");
        p.game.advance(frame);
        assert.ok(p.camera.x >= 0 && p.camera.x <= 256 - view.width, `${screen}px inside: ${p.camera.x}`);
        const ctx = fakeContext();
        p.game.render(ctx);
        assert.ok(ctx.draws.length >= 2, "it draws");
    }
    for (const screen of [540, 600, 720]) {
        const view = { width: Math.floor(screen / 3), height: 144 };
        assert.ok(view.width <= 240 && view.width >= 160, `${screen}px gives a ${view.width}px view`);
    }
});

test("randomizing the looks leaves the world playable", () => {
    const p = play();
    p.randomize();
    p.randomize();
    put(p, 7, 8, "up");
    hold(p, "up", 0.25);
    assert.deepEqual(at(p), [7, 7], "the hero still walks");
});

test("every character stands on open floor, and every door has open floor in front of it, in each place", () => {
    for (const place of Object.values(maps.places)) {
        const solid = maps.solidBoxes(place.map);
        const blocked = (tx, ty) => solid.some((b) => 16 * tx + 8 >= b.x && 16 * tx + 8 < b.x + b.width && 16 * ty + 8 >= b.y && 16 * ty + 8 < b.y + b.height);
        for (const npc of place.npcs) assert.equal(blocked(npc.x, npc.y), false, `${place.id}: a character at (${npc.x}, ${npc.y}) is inside something`);
        assert.equal(blocked(place.arrive.x, place.arrive.y), false, `${place.id}: arriving at (${place.arrive.x}, ${place.arrive.y})`);
    }
});

test("the hero can walk behind the counter, into the kitchen and to the grocer's shelves behind the till", () => {
    // A search over the tiles the hero's feet fit on, from where it arrives: whatever it reaches, a player can walk to.
    for (const [id, behind] of [["restaurant", [[6, 3], [4, 3]]], ["grocer", [[5, 4], [6, 4], [8, 4], [8, 3]]]]) {
        const place = maps.places[id];
        const p = play();
        const solid = maps.solidBoxes(place.map);
        const free = (tx, ty) => {
            p.hero.teleport(tx * 16, ty * 16, "down");
            const f = p.hero.feet;
            const hit = (b) => f.x < b.x + b.width && f.x + f.width > b.x && f.y < b.y + b.height && f.y + f.height > b.y;
            return tx >= 0 && ty >= 0 && tx < 16 && ty < 12 && !solid.some(hit) && !place.npcs.some((n) => n.x === tx && n.y === ty);
        };
        const seen = new Set([`${place.arrive.x},${place.arrive.y}`]);
        const queue = [[place.arrive.x, place.arrive.y]];
        for (let i = 0; i < queue.length; i += 1) {
            const [x, y] = queue[i];
            for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                const key = `${x + dx},${y + dy}`;
                if (!seen.has(key) && free(x + dx, y + dy)) {
                    seen.add(key);
                    queue.push([x + dx, y + dy]);
                }
            }
        }
        for (const [x, y] of behind) assert.ok(seen.has(`${x},${y}`), `${id}: (${x}, ${y}) can be reached on foot`);
    }
});

test("a room's walls: thin at the sides, a little thicker along the front, and a gap in the front wall is the way out", () => {
    const p = play();
    put(p, 7, 6, "up");
    holdThroughDoor(p, "up");
    assert.equal(p.place(), "restaurant");
    // The side walls are 8 pixels thick, seen from above: the hero walks right up to them, not a whole tile away.
    put(p, 5, 10, "left");
    hold(p, "left", 2);
    assert.equal(p.hero.feet.x, 8, "against the left wall");
    put(p, 5, 10, "right");
    hold(p, "right", 4);
    assert.equal(p.hero.feet.x + p.hero.feet.width, 16 * 16 - 8, "against the right wall");
    // The near wall's top starts 2 pixels into its tile, so the hero stops just in front of it.
    put(p, 3, 10, "down");
    hold(p, "down", 1);
    assert.equal(p.place(), "restaurant");
    assert.equal(p.hero.feet.y + p.hero.feet.height, 11 * 16 + 2, "against the near wall");
    // Through the gap, there is no door: the hero just walks out.
    put(p, 7, 10, "down");
    holdThroughDoor(p, "down");
    assert.equal(p.place(), "town");
});

test("at the restaurant's till the cashier takes an order from a menu, hands over the plate, and it can be eaten", () => {
    const p = play();
    put(p, 7, 6, "up");
    holdThroughDoor(p, "up");
    assert.equal(p.place(), "restaurant");
    // Standing in front of the till, facing it, with the cashier behind.
    put(p, 10, 5, "up");
    hold(p, "up", 1);
    assert.equal(p.ordering(), undefined);
    tap(p, "a");
    assert.equal(p.ordering(), 0, "A at the till opens the menu");
    // The world waits behind the menu: walking does nothing.
    const before = [p.hero.x, p.hero.y];
    hold(p, "left", 0.3);
    assert.deepEqual([p.hero.x, p.hero.y], before);
    // B backs out, and nothing is ordered.
    tap(p, "b");
    assert.equal(p.ordering(), undefined);
    assert.equal(p.carrying(), undefined);
    // Up and down choose (and wrap), A orders.
    tap(p, "a");
    tap(p, "up");
    assert.equal(p.ordering(), 4, "up from the first dish wraps to the last");
    tap(p, "down");
    tap(p, "down");
    assert.equal(p.ordering(), 1);
    tap(p, "a");
    assert.equal(p.ordering(), undefined);
    assert.equal(p.carrying(), "serve_pizza", "the second dish on the menu is handed over");
    wait(p, 1.2);
    // Holding food, A at the till does not order again: it eats. Two bites, then an empty plate.
    tap(p, "a");
    assert.equal(p.ordering(), undefined);
    assert.equal(p.carrying(), "serve_pizza", "one bite and there is still pizza");
    wait(p, 0.5);
    tap(p, "a");
    assert.equal(p.carrying(), "plate", "the second bite finishes it");
    wait(p, 0.5);
    // The empty plate is put down, and then another can be ordered.
    tap(p, "a");
    assert.equal(p.carrying(), undefined, "an empty plate is not food, so A puts it down");
    // Eating anywhere: not just at the till.
    tap(p, "a");
    assert.equal(p.ordering(), 0);
    tap(p, "a");
    assert.equal(p.carrying(), "serve_burger");
});

test("the animals keep to their own areas: hens in the fenced run, a cow and a sheep, with a calf and a lamb, in the pen round the barn, a dog and a puppy on the open ground in front, and ducks at the water", () => {
    const p = play();
    const pens = maps.places.town.pens;
    const animals = p.critters();
    assert.deepEqual(animals.map((a) => a.config.species), ["chicken", "chicken", "chicken", "chicken", "chicken", "chicken", "chicken", "cow", "sheep", "cow", "sheep", "dog", "dog", "duck", "duck", "duck", "duck", "duck", "duck", "duck"]);
    // Which pen each animal belongs to, in order.
    const areaOf = [];
    pens.forEach((pen) => pen.animals.forEach(() => areaOf.push({ x: pen.area.x * 16, y: pen.area.y * 16, width: pen.area.width * 16, height: pen.area.height * 16 })));
    const start = animals.map((a) => [a.x, a.y]);
    const moved = animals.map(() => false);
    for (let i = 0; i < 60 * 150; i += 1) {
        p.game.advance(frame);
        animals.forEach((a, k) => {
            const area = areaOf[k];
            // A cow going to the water, or drinking, or coming back, is out of her area, over by the trough.
            if (a.goal || a.drinking || a.inside) return;
            assert.ok(a.x >= area.x && a.x + a.width <= area.x + area.width && a.y >= area.y && a.y + a.height <= area.y + area.height, `${a.config.species} ${k} stays in its area`);
            if (a.x !== start[k][0] || a.y !== start[k][1]) moved[k] = true;
        });
    }
    assert.ok(moved.every(Boolean), "every one of them walks around");
    // The hero cannot walk in through the hens' fence.
    put(p, 13, 7, "up");
    hold(p, "up", 1);
    assert.ok(p.hero.y > 5 * 16, "the fence stops the hero south of its bottom row");
    // Nor into the pen round the barn, except by its gate: a gap two tiles wide in its west fence, which faces the grocer.
    put(p, 19, 10, "right");
    hold(p, "right", 1);
    assert.ok(p.hero.x < 20 * 16, "the west fence stops the hero");
    put(p, 19, 15, "right");
    hold(p, "right", 1);
    assert.ok(p.hero.x < 20 * 16, "and below the gate");
    put(p, 22, 17, "up");
    hold(p, "up", 1);
    assert.ok(p.hero.y > 16 * 16, "the fence stops the hero south of the pen");
    for (const row of [12, 13]) {
        put(p, 19, row, "right");
        hold(p, "right", 1.5);
        assert.ok(p.hero.x > 21 * 16, `the gate lets the hero into the pen at row ${row}`);
    }
});

test("a hen goes up the ramp and in to the hen house now and then, is out of sight and out of the way while she is in, and comes out again to her run", () => seeded(1, () => {
    const p = play();
    const pen = maps.places.town.pens[0];
    // Only the grown hens use the hen house: the chicks and the juveniles are too small for its ramp.
    const hens = p.critters().filter((a) => a.config.species === "chicken" && (a.config.chickenStage ?? "adult") === "adult");
    assert.equal(hens.length, 3, "three hens");
    const young = p.critters().filter((a) => a.config.species === "chicken" && (a.config.chickenStage ?? "adult") !== "adult");
    assert.equal(young.length, 4, "and two juveniles and two chicks");
    const coop = p.map().objects.find((o) => o.id === "chicken_coop");
    assert.ok(coop && coop.x === 17 && coop.y === 1, "the hen house stands with its base on the top fence line");
    assert.ok(!p.map().objects.some((o) => o.id === "fence" && o.y === 2 && o.x >= 17 && o.x <= 18), "with no fence in front of its back");
    const went = hens.map(() => ({ in: 0, out: 0, was: false }));
    for (let i = 0; i < 60 * 400; i += 1) {
        p.game.advance(frame);
        for (const chick of young) assert.ok(!chick.inside && !(chick.goal && chick.goal.then !== "rest"), "the young ones stay in the run");
        hens.forEach((hen, k) => {
            if (hen.inside && !went[k].was) went[k].in += 1;
            if (!hen.inside && went[k].was) {
                went[k].out += 1;
                // She comes out at the top of the ramp, and is walking down it.
                assert.ok(hen.goal && hen.goal.then === "leave", "she walks down the ramp");
            }
            went[k].was = hen.inside;
            if (hen.inside) {
                assert.ok(hens.filter((o) => o.inside).length === 1, "one hen at a time");
            }
        });
    }
    hens.forEach((hen, k) => {
        assert.ok(went[k].in >= 2 && went[k].out >= 2, `hen ${k} went in ${went[k].in} times and came out ${went[k].out}`);
        assert.ok(hen.x >= 0 && hen.y >= 0, "and is somewhere sensible");
    });
    assert.ok(pen.coop, "the pen knows its hen house");
}));

test("the hero can go in at the gate: animals block them and turn to be petted", () => {
    const p = play();
    const animals = p.critters();
    const dog = animals.find((a) => a.config.species === "chicken");
    // Still, and not on the way anywhere (a hen in the hen house blocks nobody), and everyone but the hen well out of the way of the gate:
    // wherever the random walk had taken them, so the walk in and the hen in front are the same on every run.
    for (const a of animals) {
        a.heading = undefined;
        a.timer = 1000;
        a.goal = undefined;
        a.inside = false;
        if (a !== dog) [a.x, a.y] = [13 * 16, 3 * 16];
    }
    // Through the gap in the fence at (15,5), between the front fences.
    put(p, 15, 7, "up");
    hold(p, "up", 1);
    assert.ok(p.hero.y < 5 * 16, "in through the gate");
    // Put the hen right in the hero's way: it stops them.
    dog.x = p.hero.x;
    dog.y = p.hero.y - dog.height + 8;
    const before = p.hero.y;
    hold(p, "up", 0.5);
    assert.ok(before - p.hero.y < 8, "the hen blocks the way");
    // A pets it: it stops and turns to the hero, and nothing is dropped from empty hands.
    dog.facing = "left";
    tap(p, "a");
    assert.equal(dog.facing, "down", "the hen turns to face the hero, who faces up");
    assert.equal(p.carrying(), undefined);
});

test("the icon over an animal that is petted is over what is drawn of it: close above the head of a calf and a lamb too, not above the empty canvas of a cow and a sheep", () => {
    const small = (icon) => maps.paintRaster(maps.toVariant(icon, { size: 16 }));
    const heart = small(maps.buildIcon("heart", { color: "red" }));
    const whom = {
        "a cow": (a) => a.config.species === "cow" && !a.config.stage,
        "a sheep": (a) => a.config.species === "sheep" && !a.config.sheepStage,
        "a calf": (a) => a.config.stage === "calf",
        "a lamb": (a) => a.config.sheepStage === "lamb"
    };
    const gaps = [];
    for (const [name, which] of Object.entries(whom)) {
        const p = play();
        const animal = p.critters().find(which);
        assert.ok(animal, `${name} is in the pen`);
        for (const a of p.critters()) {
            a.heading = undefined;
            a.timer = 1000;
            // The others a long way off, so it is this one that the hero pets.
            if (a !== animal) [a.x, a.y] = [1 * 16, 15 * 16];
        }
        p.hero.teleport(14 * 16, 4 * 16, "up");
        animal.x = p.hero.x - 4;
        animal.y = p.hero.y - animal.height + 8;
        p.game.advance(frame);
        tap(p, "a");
        const ctx = fakeContext();
        p.game.render(ctx);
        const popup = ctx.draws.find(([c]) => c === heart);
        assert.ok(popup, `${name}: a heart appears`);
        // Where the top of her head is, in the picture that is drawn now (she has turned to the hero and lifted her head).
        const picture = maps.buildAnimal({ ...animal.config, headOrientation: "front", legPose: "neutral", headPose: animal.headPose });
        let top = picture.height;
        for (let y = 0; y < picture.height && top === picture.height; y += 1) for (let x = 0; x < picture.width; x += 1) if (picture.px[y * picture.width + x]) top = y;
        const gap = animal.y + top - (popup[2] + popup[4] + p.camera.y);
        gaps.push([name, gap]);
    }
    // Close above the head of each, and the same for all of them: how big the animal is does not change how far above it the icon is.
    for (const [name, gap] of gaps) assert.ok(gap >= -2 && gap <= 3, `${name}: the icon is ${gap} pixels above the top of what is drawn`);
    assert.ok(Math.max(...gaps.map((g) => g[1])) - Math.min(...gaps.map((g) => g[1])) <= 1, `the gaps differ: ${JSON.stringify(gaps)}`);
});

test("a vegetable held is fed to an animal, and it takes it; other things it turns down", () => {
    const p = play();
    // A carrot from the field.
    put(p, 0, 9, "down");
    wait(p, 1.2);
    tap(p, "a");
    wait(p, 1.2);
    assert.equal(p.carrying(), "veg_carrot");
    const cow = p.critters().find((a) => a.config.species === "cow");
    for (const a of p.critters()) {
        a.heading = undefined;
        a.timer = 1000;
        if (a !== cow) [a.x, a.y] = [13 * 16, 3 * 16];
    }
    p.hero.teleport(14 * 16, 4 * 16, "up");
    cow.x = p.hero.x - 4;
    cow.y = p.hero.y - cow.height + 8;
    p.game.advance(frame);
    tap(p, "a");
    assert.equal(p.carrying(), undefined, "the cow takes the carrot");
    assert.equal(cow.facing, "down");
});

test("the hero can walk right up to a cow's outline, seen from the front: the block is the cow as drawn, not the whole canvas", () => {
    const p = play();
    const cow = p.critters().find((a) => a.config.species === "cow");
    for (const a of p.critters()) {
        a.heading = undefined;
        a.timer = 1000;
        if (a !== cow) [a.x, a.y] = [13 * 16, 3 * 16];
    }
    cow.facing = "down";
    cow.headPose = "level";
    // In the middle of her pen, with room to walk up to her from the left.
    [cow.x, cow.y] = [23 * 16, 11 * 16];
    // Where the cow's feet are, in the picture it is drawn from (the bottom 6 rows of what is visible).
    const r = maps.buildAnimal({ ...cow.config, headOrientation: "front", legPose: "neutral", headPose: "level" });
    let bottom = 0;
    let left = r.width;
    for (let y = 0; y < r.height; y += 1) for (let x = 0; x < r.width; x += 1) if (r.px[y * r.width + x]) bottom = Math.max(bottom, y + 1);
    for (let y = bottom - 6; y < bottom; y += 1) for (let x = 0; x < r.width; x += 1) if (r.px[y * r.width + x]) left = Math.min(left, x);
    assert.ok(left > 0, "the front view has empty canvas to the left of the cow");
    // Stand to the left of the cow, level with its feet, and walk right until blocked.
    // (level with the middle of her feet, so the hero is not nudged round the corner of them.)
    p.hero.teleport(cow.x - 20, cow.y + bottom - 6 - 11, "right");
    hold(p, "right", 3);
    const gap = cow.x + left - (p.hero.feet.x + p.hero.feet.width);
    assert.ok(gap >= 0 && gap <= 2, `the hero stops ${gap}px from the cow's outline`);
});

test("a cow standing still swishes her tail, and the picture of a walking one is driven by her steps instead", () => {
    const p = play();
    const cow = p.critters().find((a) => a.config.species === "cow");
    // Keep her standing (and looking away from the camera, so the tail shows): the picture changes as the clock runs.
    cow.heading = undefined;
    cow.timer = 1000;
    cow.facing = "left";
    const seen = new Set();
    for (let i = 0; i < 60 * 3; i += 1) {
        p.game.advance(frame);
        const r = maps.buildAnimal({ ...cow.config, headOrientation: "left", legPose: "neutral", headPose: cow.headPose, tailPose: ["left", "level", "right", "level"][Math.floor(cow.idle / 0.5) % 4] });
        seen.add([...r.px].join(""));
    }
    assert.ok(cow.idle > 2, "her idle clock runs while she stands");
    assert.ok(seen.size >= 3, `her tail takes ${seen.size} different shapes in three seconds`);
});

test("in the play demo a cow wiggles her ears every few seconds, and they are still the rest of the time", () => {
    const p = play();
    const cow = p.critters().find((a) => a.config.species === "cow");
    cow.heading = undefined;
    cow.timer = 1000;
    let bursts = 0;
    let moving = false;
    let atRest = 0;
    for (let i = 0; i < 60 * 40; i += 1) {
        p.game.advance(frame);
        if (cow.wiggle > 0 && !moving) bursts += 1;
        moving = cow.wiggle > 0;
        if (cow.wiggle === 0) atRest += 1;
    }
    assert.ok(bursts >= 4, `she wiggled ${bursts} times in 40 seconds`);
    assert.ok(atRest > 60 * 40 * 0.5, "and the ears are at rest most of the time");
});

test("a cow that stops grazes: she eats grass in a cycle, and not while she walks or is petted", () => {
    const p = play();
    const cow = p.critters().find((a) => a.config.species === "cow");
    cow.heading = undefined;
    cow.timer = 1000;
    cow.grazing = true;
    cow.idle = 0;
    // The pictures she is drawn from while grazing differ from one another through the cycle.
    const poses = new Set();
    for (let i = 0; i < 60 * 3; i += 1) {
        p.game.advance(frame);
        poses.add(["reach", "chew", "chew2", "chew", "chew2"][Math.floor(cow.idle / 0.3) % 5]);
    }
    assert.ok(poses.size === 3, "she bites and chews both ways");
    // Over a long time she grazes when she stops and does not otherwise.
    const fresh = play();
    const c2 = fresh.critters().find((a) => a.config.species === "cow");
    let ate = 0;
    let walkingAndEating = 0;
    for (let i = 0; i < 60 * 400; i += 1) {
        fresh.game.advance(frame);
        if (c2.grazing && !c2.heading) ate += 1;
        if (c2.grazing && c2.heading) walkingAndEating += 1;
    }
    assert.ok(ate > 60 * 5, `she grazed for ${Math.round(ate / 60)} seconds`);
    assert.equal(walkingAndEating, 0, "she never eats while walking");
});

test("a cow dozes off where she stands: eyes shut, a snot bubble, not moving, and she wakes when someone comes close", () => {
    const p = play();
    const cow = p.critters().find((a) => a.config.species === "cow");
    for (const a of p.critters()) if (a !== cow) [a.x, a.y] = [13 * 16, 3 * 16];
    cow.heading = undefined;
    cow.timer = 1e6;
    cow.sleeping = true;
    cow.sleepFor = 100;
    cow.sleepClock = 0;
    const [x, y] = [cow.x, cow.y];
    for (let i = 0; i < 60 * 6; i += 1) p.game.advance(frame);
    assert.deepEqual([cow.x, cow.y], [x, y], "she does not move in her sleep");
    assert.ok(cow.sleeping && cow.sleepClock > 5, "and sleeps on");
    // Someone comes close: the hero stands beside her.
    p.hero.teleport(cow.x - 6, cow.y + cow.height - 12, "right");
    p.game.advance(frame);
    assert.equal(cow.sleeping, false, "she wakes");
});

test("over a few minutes the cow blinks, naps and walks to the trough to drink, and drinks with her head down at the water", () => {
    const p = play();
    const cow = p.critters().find((a) => a.config.species === "cow");
    // Keep the hero away from her pen. The sheep shares the trough, which has a place for each of them.
    p.hero.teleport(2 * 16, 12 * 16, "down");
    let blinks = 0;
    let wasBlinking = false;
    let sawSleep = false;
    let sawDrink = false;
    let walkedToWater = false;
    for (let i = 0; i < 60 * 600; i += 1) {
        p.game.advance(frame);
        if (cow.blink > 0 && !wasBlinking) blinks += 1;
        wasBlinking = cow.blink > 0;
        if (cow.sleeping) sawSleep = true;
        if (cow.goal && cow.goal.then === "drink") walkedToWater = true;
        if (cow.drinking) {
            sawDrink = true;
            assert.ok(cow.facing === "right" || cow.facing === "down", "she drinks facing the water, in profile or facing us");
            assert.ok(cow.x > 23 * 16, "at the trough end of her pen");
        }
    }
    assert.ok(blinks > 50, `she blinked ${blinks} times in ten minutes`);
    assert.ok(sawSleep, "she napped");
    assert.ok(walkedToWater && sawDrink, "she went to the water and drank");
});

test("an animal drinking at the trough touches the water with her tongue and no more: from every place, whatever the size of her head", () => {
    const p = play();
    p.hero.teleport(2 * 16, 12 * 16, "down");
    // The water of the trough is three rows (tiles 12, rows 7 to 9 of its picture) and the wood of its front is below it.
    const WATER = { top: 12 * 16 + 7, bottom: 12 * 16 + 9, left: 25 * 16 + 3, right: 25 * 16 + 28 };
    const tongue = maps.animalInk.tongue.toLowerCase();
    const orientation = { right: "right", down: "front", left: "left", up: "back" };
    const critters = p.critters().filter((a) => a.config.species === "cow" || a.config.species === "sheep");
    assert.equal(critters.length, 4, "a cow and a sheep, a calf and a lamb");
    const seen = new Map();
    for (let i = 0; i < 60 * 900; i += 1) {
        p.game.advance(frame);
        for (const a of critters) {
            if (!a.drinking) continue;
            const frames = maps.drinkCycle;
            const r = maps.buildAnimal({ ...a.config, headOrientation: orientation[a.facing], legPose: "neutral", ...frames[Math.floor(a.drinkClock / 0.2) % frames.length] });
            const spot = [];
            for (let y = 0; y < r.height; y += 1) for (let x = 0; x < r.width; x += 1) if (r.colors[r.px[y * r.width + x]]?.toLowerCase() === tongue) spot.push([Math.round(a.x) + x, Math.round(a.y) + y]);
            if (spot.length === 0) continue;
            const [lowest, left, right] = [Math.max(...spot.map((q) => q[1])), Math.min(...spot.map((q) => q[0])), Math.max(...spot.map((q) => q[0]))];
            const who = `${a.config.stage ?? a.config.sheepStage ?? "adult"} ${a.config.species} at place ${a.spot}`;
            assert.ok(lowest <= WATER.bottom, `${who}: the tongue goes down to row ${lowest}, past the water, which ends at ${WATER.bottom}`);
            assert.ok(left >= WATER.left && right <= WATER.right, `${who}: the tongue is over the water across (${left} to ${right}, the water is ${WATER.left} to ${WATER.right})`);
            // At its longest the tip is in the water, so she is not drinking from the air above it.
            if (spot.length >= 4 && frames[Math.floor(a.drinkClock / 0.2) % frames.length].tonguePose === "half") assert.ok(lowest >= WATER.top, `${who}: the tip of the tongue (${lowest}) reaches the water (from ${WATER.top})`);
            seen.set(who, (seen.get(who) ?? 0) + 1);
        }
    }
    const species = new Set([...seen.keys()].map((k) => k.split(" ").slice(0, 2).join(" ")));
    assert.ok(species.size >= 3, `drinkers seen: ${[...seen.keys()].join("; ")}`);
});

test("in the play demo each hen goes through her motions in turn: pecking at the ground, shaking her tail, then opening her wings, flapping and folding them, scratching and dozing off with a snot bubble, and so on round", () => {
    const p = play();
    p.hero.teleport(2 * 16, 12 * 16, "down");
    const hens = p.critters().filter((a) => a.config.species === "chicken");
    assert.equal(hens.length, 7, "three hens, two juveniles and two chicks");
    const order = ["peck", "shake", "flap", "scratch", "sleep"];
    const seen = hens.map(() => []);
    const lengths = hens.map(() => ({ peck: [], shake: [], flap: [], scratch: [], sleep: [] }));
    const phases = hens.map(() => new Set());
    const run = hens.map(() => ({ motion: "none", frames: 0 }));
    for (let i = 0; i < 60 * 400; i += 1) {
        p.game.advance(frame);
        hens.forEach((hen, k) => {
            const now = hen.motion;
            if (now !== run[k].motion) {
                // A motion has just ended: how long it went on, and which one it was.
                if (run[k].motion !== "none") lengths[k][run[k].motion].push(run[k].frames / 60);
                if (now !== "none") seen[k].push(now);
                run[k] = { motion: now, frames: 0 };
            }
            run[k].frames += 1;
            // A hen that walks is not pecking, shaking or flapping, and one that does these does not walk.
            if (hen.heading) assert.equal(hen.motion, "none", "she does not walk and peck at once");
            // Her wings are only out while she flaps.
            if (hen.motion !== "flap") assert.equal(hen.wings.phase, "rest", `her wings are folded while she ${hen.motion === "none" ? "stands" : hen.motion + "s"}`);
            else phases[k].add(hen.wings.phase);
        });
    }
    hens.forEach((hen, k) => {
        assert.ok(seen[k].length >= 8, `hen ${k} did something ${seen[k].length} times in a few minutes`);
        for (const motion of order) assert.ok(seen[k].includes(motion), `hen ${k} does ${motion}`);
        // In turn: each is the one after the last, round and round.
        for (let n = 1; n < seen[k].length; n += 1) assert.equal(seen[k][n], order[(order.indexOf(seen[k][n - 1]) + 1) % order.length], `hen ${k}: ${seen[k].join(", ")}`);
        // Each goes on for a moment: a peck for a second or two, a shake for about one, a flap for a few seconds, with her wings opening, flapping and folding.
        for (const d of lengths[k].peck) assert.ok(d >= 1 && d <= 3.5, `a peck of ${d} seconds`);
        for (const d of lengths[k].shake) assert.ok(d >= 0.5 && d <= 2, `a shake of ${d} seconds`);
        for (const d of lengths[k].scratch) assert.ok(d >= 0.8 && d <= 3, `a scratch of ${d} seconds`);
        // Dozing goes on for a whole round of the sleep cycle, and a little more.
        for (const d of lengths[k].sleep) assert.ok(d >= 3.8 && d <= 6.5, `a doze of ${d} seconds`);
        for (const d of lengths[k].flap) assert.ok(d >= 1.2 && d <= 4, `a flap of ${d} seconds`);
        for (const phase of ["opening", "flapping", "finishing", "closing"]) assert.ok(phases[k].has(phase), `hen ${k}'s wings are ${phase}`);
    });
});

test("a hen the hero speaks to flaps her wings at them, opening, flapping and folding them, whether they pet her or feed her", () => {
    for (const feed of [false, true]) {
        const p = play();
        if (feed) {
            put(p, 0, 9, "down");
            wait(p, 1.2);
            tap(p, "a");
            wait(p, 1.2);
            assert.equal(p.carrying(), "veg_carrot");
        }
        const hen = p.critters().find((a) => a.config.species === "chicken");
        for (const a of p.critters()) {
            a.heading = undefined;
            a.timer = 1e6;
            // None of them is in the middle of a motion of her own.
            a.motion = "none";
            a.wings = { phase: "rest" };
            // The others a long way off, so it is this hen that the hero speaks to.
            if (a !== hen) [a.x, a.y] = [1 * 16, 15 * 16];
        }
        p.hero.teleport(14 * 16, 4 * 16, "up");
        hen.x = p.hero.x - 2;
        hen.y = p.hero.y - hen.height + 8;
        p.game.advance(frame);
        assert.equal(hen.wings.phase, "rest", "her wings are folded");
        tap(p, "a");
        assert.equal(hen.motion, "flap", `she flaps (${feed ? "fed" : "petted"})`);
        assert.equal(hen.wings.phase, "opening", "her wings open");
        assert.equal(hen.facing, "down", "facing the hero");
        const phases = new Set();
        for (let i = 0; i < 60 * 8 && hen.motion === "flap"; i += 1) {
            p.game.advance(frame);
            phases.add(hen.wings.phase);
            assert.ok(!hen.heading, "she does not walk away while she flaps");
        }
        for (const phase of ["opening", "flapping", "closing"]) assert.ok(phases.has(phase), `her wings are ${phase}`);
        assert.equal(hen.motion, "none", "and she stops");
        assert.equal(hen.wings.phase, "rest", "with her wings folded");
    }
});

test("the hero dozes off when left alone, and any button wakes them", () => {
    const p = play();
    assert.equal(p.mood(), "awake");
    wait(p, 10);
    assert.equal(p.mood(), "awake", "not yet");
    wait(p, 12);
    assert.equal(p.mood(), "napping", "left alone for 20 seconds");
    tap(p, "b");
    assert.equal(p.mood(), "awake", "a button wakes them");
    wait(p, 15);
    assert.equal(p.mood(), "awake", "and the wait starts again");
});

test("the hero chews with an open mouth for each bite they take of the food they ordered", () => {
    const p = play();
    put(p, 7, 6, "up");
    holdThroughDoor(p, "up");
    put(p, 10, 5, "up");
    hold(p, "up", 1);
    tap(p, "a");
    tap(p, "a");
    assert.equal(p.ordering(), undefined);
    wait(p, 1.2);
    assert.ok(p.carrying()?.startsWith("serve_"), "a plate is handed over");
    assert.equal(p.mood(), "awake");
    tap(p, "a");
    assert.equal(p.mood(), "eating", "a bite: the mouth is open and closing");
    wait(p, 0.5);
    assert.equal(p.mood(), "awake", "and then they are done with it");
});

test("the cow's legs change pose every two pixels she walks, so her steps keep up with the distance, as in a full step for 8 pixels", () => {
    const p = play();
    const cow = p.critters().find((a) => a.config.species === "cow");
    for (const a of p.critters()) if (a !== cow) [a.x, a.y] = [13 * 16, 3 * 16];
    // Walk her left along her pen for a while, and watch her legs: how far she goes for each change of pose.
    [cow.x, cow.y] = [22 * 16 + 6, 11 * 16];
    cow.heading = "left";
    cow.facing = "left";
    cow.timer = 1e6;
    cow.grazing = false;
    cow.sleeping = false;
    const start = cow.x;
    const key = () => cow.travelled;
    const poses = new Set();
    let last = -1;
    let changes = 0;
    for (let i = 0; i < 60 * 8 && cow.heading === "left"; i += 1) {
        p.game.advance(frame);
        const pose = Math.floor(key() / 2);
        poses.add(pose % 4);
        if (pose !== last) changes += 1;
        last = pose;
    }
    const walked = start - cow.x;
    assert.ok(walked > 20, `she walked ${Math.round(walked)} pixels`);
    // A pose for every 2 pixels, within a pose or so.
    assert.ok(Math.abs(changes - walked / 2) <= 2, `${changes} poses for ${Math.round(walked)} pixels`);
    assert.equal(poses.size, 4, "all four poses of the step");
});

test("the ducks swim on the water and walk on the land, and go through their motions in both: floating, dabbling, shaking their tails, flapping their wings and dozing afloat, eating and scratching ashore", () => seeded(7, () => {
    const p = play();
    const pen = maps.places.town.pens.find((q) => q.animals.some((a) => a.species === "duck"));
    assert.ok(pen && pen.water, "a pen of ducks with water");
    const ducks = p.critters().filter((a) => a.config.species === "duck");
    assert.equal(ducks.length, 7, "four ducks, two ducklings and a juvenile");
    const area = { x: pen.area.x * 16, y: pen.area.y * 16, right: (pen.area.x + pen.area.width) * 16, bottom: (pen.area.y + pen.area.height) * 16 };
    const water = new Set();
    const land = new Set();
    let swam = 0;
    let walked = 0;
    let flappingAfloat = 0;
    for (let i = 0; i < 60 * 600; i += 1) {
        p.game.advance(frame);
        for (const d of ducks) {
            assert.ok(d.x >= area.x - 1 && d.x + d.width <= area.right + 1 && d.y >= area.y - 1 && d.y + d.height <= area.bottom + 1, "a duck stays at the water");
            (d.swimming ? water : land).add(d.motion);
            if (d.swimming && d.heading) swam += 1;
            if (!d.swimming && d.heading) walked += 1;
            if (d.swimming && d.motion === "flap" && d.wings.phase !== "rest") flappingAfloat += 1;
        }
    }
    assert.ok(swam > 100 && walked > 100, `they swim (${swam}) and walk (${walked})`);
    for (const motion of ["float", "shake", "dabble", "flap", "sleep"]) assert.ok(water.has(motion), `afloat they ${motion}`);
    for (const motion of ["eat", "shake", "flap", "scratch", "sleep"]) assert.ok(land.has(motion), `ashore they ${motion}`);
    assert.ok(flappingAfloat > 20, "and flap their wings on the water");
}));

test("a dog and its puppy roam the open ground in front of the house and the pens: they trot about, doze, wag and perk their ears, and the puppy is the smaller", () => seeded(3, () => {
    const p = play();
    const dogs = p.critters().filter((a) => a.config.species === "dog");
    assert.equal(dogs.length, 2);
    const [dog, puppy] = dogs;
    assert.equal(dog.config.dogStage ?? "adult", "adult");
    assert.equal(puppy.config.dogStage, "puppy");
    assert.ok(puppy.height <= dog.height && puppy.width <= dog.width);
    const pen = maps.places.town.pens.find((pen) => pen.animals.some((a) => a.species === "dog"));
    // Open ground, with no fence, in front of the house and the hens' run: above the field and the shop, and short of the cows' pen.
    assert.ok(pen.area.y >= 6 && pen.area.x + pen.area.width <= 20, "in front of the house and the pens");
    const area = { x: pen.area.x * 16, y: pen.area.y * 16, width: pen.area.width * 16, height: pen.area.height * 16 };
    const moved = [false, false];
    const seen = { slept: false, perked: false, wagged: false };
    const start = dogs.map((a) => [a.x, a.y]);
    for (let i = 0; i < 60 * 120; i += 1) {
        p.game.advance(frame);
        dogs.forEach((a, k) => {
            assert.ok(a.x >= area.x && a.x + a.width <= area.x + area.width && a.y >= area.y && a.y + a.height <= area.y + area.height, `${k ? "the puppy" : "the dog"} stays on its ground`);
            if (a.x !== start[k][0] || a.y !== start[k][1]) moved[k] = true;
            if (a.sleeping) seen.slept = true;
            if (a.wiggle > 0) seen.perked = true;
            if (!a.heading && !a.sleeping && a.idle > 0.2) seen.wagged = true;
        });
    }
    assert.ok(moved.every(Boolean), "both walk around");
    assert.ok(seen.slept && seen.perked && seen.wagged, `the dogs doze, perk their ears and wag: ${JSON.stringify(seen)}`);
}));

test("the world reports footsteps, a door and a change of season through onSound, and works without it", () => {
    const heard = [];
    const p = play({ theme: "summer", onSound: (event) => heard.push(event) });
    hold(p, "up", 0.5);
    const steps = heard.filter((event) => event === "step").length;
    assert.ok(steps >= 2, `walking makes footsteps (${steps})`);
    const before = heard.length;
    p.game.advance(frame * 30);
    assert.equal(heard.length, before, "standing still makes none");
    p.game.input.press("start");
    p.game.advance(frame);
    p.game.input.release("start");
    p.game.advance(frame);
    assert.equal(heard.filter((event) => event === "season").length, 1);
    holdThroughDoor(p, "up");
    assert.equal(p.place(), "restaurant");
    assert.equal(heard.filter((event) => event === "door").length, 1, "a door thuds once");
    // No callback is no sound, and nothing breaks.
    const quiet = play();
    hold(quiet, "up", 0.25);
    assert.equal(quiet.place(), "town");
});

test("running makes footsteps faster than walking", () => {
    const count = (run) => {
        let n = 0;
        const p = play({ theme: "summer", onSound: (event) => { if (event === "step") n += 1; } });
        if (run) p.game.input.press("b");
        hold(p, "up", 0.5);
        return n;
    };
    assert.ok(count(true) > count(false));
});

// What the world reports through onSound, in order, with the frame it came on.
const listen = (options = {}) => {
    const heard = [];
    let at = 0;
    const p = play({ theme: "summer", ...options, onSound: (event, detail) => heard.push({ event, detail, frame: at }) });
    return { p, heard, tick: () => { at += 1; p.game.advance(frame); } };
};
// Which of the four leg frames of a walk the hero's position is in: 0 contactLeft, 1 neutral, 2 contactRight, 3 neutral. Left and up count down.
const legFrame = (p) => {
    const travelled = p.hero.facing === "left" || p.hero.facing === "up" ? -(p.hero.x + p.hero.y) : p.hero.x + p.hero.y;
    return Math.floor((((travelled % 32) + 32) % 32) / 8);
};

test("a footstep sounds on the frame a foot lands, once per foot, left then right, and running steps faster", () => {
    for (const [direction, start] of [["right", [1, 8]], ["up", [7, 8]], ["left", [7, 8]]]) {
        const { p, heard, tick } = listen();
        put(p, start[0], start[1], direction);
        tick();
        heard.length = 0;
        p.game.input.press(direction);
        const expected = [];
        let last;
        for (let i = 0; i < 40; i += 1) {
            const before = [p.hero.x, p.hero.y];
            tick();
            if ([p.hero.x, p.hero.y].join() === before.join()) continue;
            const leg = legFrame(p);
            if (leg !== last && (leg === 0 || leg === 2) && last !== undefined) expected.push({ frame: i + 2, foot: leg === 0 ? "left" : "right" });
            else if (last === undefined && (leg === 0 || leg === 2)) expected.push({ frame: i + 2, foot: leg === 0 ? "left" : "right" });
            last = leg;
        }
        p.game.input.release(direction);
        const steps = heard.filter((h) => h.event === "step");
        assert.ok(steps.length >= 3, `${direction}: walking 40 frames lands several feet (${steps.length})`);
        assert.deepEqual(steps.map((h) => ({ frame: h.frame, foot: h.detail.foot })), expected.map((e) => ({ frame: e.frame, foot: e.foot })), `${direction}: the steps are the foot-down frames`);
        for (let i = 1; i < steps.length; i += 1) assert.notEqual(steps[i].detail.foot, steps[i - 1].detail.foot, `${direction}: the feet alternate`);
    }
    const count = (run) => {
        const { p, heard, tick } = listen();
        if (run) p.game.input.press("b");
        p.game.input.press("up");
        for (let i = 0; i < 30; i += 1) tick();
        return heard.filter((h) => h.event === "step").length;
    };
    assert.ok(count(true) >= 1.6 * count(false), "holding B makes the feet land about twice as often");
});

test("no footstep while standing still, while blocked, or while bending down to pick something up", () => {
    const { p, heard, tick } = listen();
    for (let i = 0; i < 60; i += 1) tick();
    assert.deepEqual(heard.filter((h) => h.event !== "place"), [], "standing still sounds nothing");
    // Against water: pressing a direction that goes nowhere makes no step.
    put(p, 7, 16, "down");
    p.game.input.press("right");
    for (let i = 0; i < 40; i += 1) tick();
    heard.length = 0;
    for (let i = 0; i < 120; i += 1) tick();
    assert.equal(heard.filter((h) => h.event === "step").length, 0, "water stops the hero, so no foot lands");
    p.game.input.release("right");
    // Bending to pick up a crop, with a key held, moves nothing.
    put(p, 0, 9, "down");
    tick();
    heard.length = 0;
    p.game.input.press("a");
    tick();
    p.game.input.release("a");
    p.game.input.press("right");
    for (let i = 0; i < 20; i += 1) tick();
    assert.equal(heard.filter((h) => h.event === "step").length, 0, "no footstep while the hero is busy");
});

test("walking into something solid bumps, once at first and then no faster than every 0.6 seconds", () => {
    const { p, heard, tick } = listen();
    put(p, 7, 16, "down");
    p.game.input.press("right");
    for (let i = 0; i < 40; i += 1) tick();
    const arrived = heard.filter((h) => h.event === "bump").length;
    assert.ok(arrived <= 2, `walking up to the water bumps only on arriving (${arrived})`);
    heard.length = 0;
    for (let i = 0; i < 180; i += 1) tick();
    const bumps = heard.filter((h) => h.event === "bump");
    assert.ok(bumps.length >= 4 && bumps.length <= 6, `three seconds of pushing bumps about every 0.6 s (${bumps.length})`);
    for (let i = 1; i < bumps.length; i += 1) assert.ok(bumps[i].frame - bumps[i - 1].frame >= 36 - 1, "at least 0.6 s apart");
    // Walking into a character and the edge of the map bump too, and walking free does not.
    const free = listen();
    put(free.p, 7, 8, "up");
    free.tick();
    free.heard.length = 0;
    free.p.game.input.press("up");
    for (let i = 0; i < 20; i += 1) free.tick();
    assert.equal(free.heard.filter((h) => h.event === "bump").length, 0, "no bump while walking free");
    const edge = listen();
    put(edge.p, 0, 9, "left");
    edge.tick();
    edge.heard.length = 0;
    edge.p.game.input.press("left");
    for (let i = 0; i < 30; i += 1) edge.tick();
    assert.ok(edge.heard.some((h) => h.event === "bump"), "the edge of the map bumps");
    const npc = maps.places.town.npcs[0];
    const talkers = listen();
    put(talkers.p, npc.x - 1, npc.y, "right");
    talkers.tick();
    talkers.heard.length = 0;
    talkers.p.game.input.press("right");
    for (let i = 0; i < 30; i += 1) talkers.tick();
    assert.ok(talkers.heard.some((h) => h.event === "bump"), "a character bumps");
});

test("what the hero does with things and characters is reported: talk, give, pick up, put down, the till and a bite", () => {
    const { p, heard, tick } = listen();
    const names = () => heard.map((h) => h.event).filter((e) => e !== "step" && e !== "bump" && e !== "place");
    const press = (button) => { p.game.input.press(button); tick(); p.game.input.release(button); tick(); };
    const rest = (seconds) => { for (let i = 0; i < Math.round(seconds / frame); i += 1) tick(); };
    // Pick a crop, then put it down.
    put(p, 0, 9, "down");
    tick();
    press("a");
    rest(1.2);
    assert.deepEqual(names(), ["pickup"]);
    put(p, 8, 14, "right");
    tick();
    press("a");
    assert.deepEqual(names(), ["pickup", "putdown"]);
    // Nothing held and nothing in front: nothing sounds.
    press("a");
    assert.deepEqual(names(), ["pickup", "putdown"], "an empty A is silent");
    // Speak to a character, then give them something.
    const npc = maps.places.town.npcs[0];
    heard.length = 0;
    put(p, npc.x - 1, npc.y, "right");
    tick();
    press("a");
    assert.deepEqual(names(), ["talk"]);
    rest(1);
    put(p, 1, 9, "down");
    tick();
    press("a");
    rest(1.2);
    put(p, npc.x - 1, npc.y, "right");
    tick();
    heard.length = 0;
    press("a");
    assert.deepEqual(names(), ["give"], "handing over what is held");
    // The till: the menu, the order and two bites.
    heard.length = 0;
    put(p, 7, 6, "up");
    holdThroughDoor(p, "up");
    heard.length = 0;
    put(p, 10, 5, "up");
    hold(p, "up", 1);
    press("a");
    press("a");
    rest(1.2);
    press("a");
    rest(0.5);
    press("a");
    rest(0.5);
    assert.deepEqual(names().filter((e) => e !== "door"), ["menu", "order", "eat", "eat"]);
});

test("petting an animal sounds a pet", () => {
    const { p, heard, tick } = listen();
    const hen = p.critters().find((a) => a.config.species === "chicken");
    for (const a of p.critters()) {
        a.heading = undefined;
        a.timer = 1000;
        a.goal = undefined;
        a.inside = false;
        if (a !== hen) [a.x, a.y] = [13 * 16, 3 * 16];
    }
    put(p, 15, 7, "up");
    p.game.input.press("up");
    for (let i = 0; i < 60; i += 1) tick();
    p.game.input.release("up");
    hen.x = p.hero.x;
    hen.y = p.hero.y - hen.height + 8;
    tick();
    heard.length = 0;
    p.game.input.press("a");
    tick();
    p.game.input.release("a");
    tick();
    assert.deepEqual(heard.map((h) => h.event).filter((e) => e !== "step" && e !== "bump"), ["pet"]);
});

test("the world reports the map the hero is in at the start and after every door, so a page can change the music", () => {
    const { p, heard, tick } = listen();
    tick();
    const places = () => heard.filter((h) => h.event === "place").map((h) => h.detail.place);
    assert.deepEqual(places(), ["town"], "the town at the start");
    holdThroughDoor(p, "up");
    assert.equal(p.place(), "restaurant");
    holdThroughDoor(p, "down");
    assert.equal(p.place(), "town");
    put(p, 12, 13, "up");
    holdThroughDoor(p, "up");
    assert.equal(p.place(), "grocer");
    assert.deepEqual(places(), ["town", "restaurant", "town", "grocer"], "once for each arrival, outdoors or in");
    // The id is what the page maps to a tune: only the town is outdoors.
    assert.deepEqual(Object.keys(maps.places).sort(), ["grocer", "restaurant", "town"]);
});

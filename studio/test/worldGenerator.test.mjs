// The world generator must repeat itself for the same name, ignore a bad link, make valid maps at the smallest and largest sizes, and always
// leave the walker on a free tile, with water, trees, walls and the map edge still in the way.
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import test, { before } from "node:test";
import { build } from "esbuild";

const src = (pkg, file) => fileURLToPath(new URL(`../../packages/${pkg}/src/${file}`, import.meta.url));
const aliases = { "@ragtechdev/pixel-sprites": src("pixel-sprites", "index.ts") };

let gen;
let lib;

before(async () => {
    const bundle = await build({
        stdin: {
            contents: `export * from "./src/worldGenerator"; export { buildMap, tileThemes, queryCell, mapTileSize, defineMap, townTileset, houseTileset, resolveBuildingConfig as resolve } from "@ragtechdev/pixel-sprites"; export { href } from "./src/router";`,
            resolveDir: fileURLToPath(new URL("..", import.meta.url)),
            loader: "ts"
        },
        bundle: true,
        write: false,
        format: "esm",
        platform: "node",
        logLevel: "silent",
        plugins: [{ name: "source-aliases", setup(b) { b.onResolve({ filter: /^@ragtechdev\// }, (args) => (aliases[args.path] ? { path: aliases[args.path] } : undefined)); } }]
    });
    gen = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString("base64")}`);
    lib = gen;
});

const names = ["amber-fox-lantern", "x", "teal-owl-kettle", "0", "jade-hare-pier", "plum-newt-bell", "rose-wren-gate", "navy-yak-cart", "sage-goat-well", "ivory-lark-mill"];
const make = (name, kind = "town", size = "medium") => gen.generateWorld({ name, kind, size });
const snapshot = (w) => JSON.stringify({ rows: w.map.rows, objects: w.map.objects, buildings: w.map.buildings, start: w.start });

test("the same name, kind and size give the same map, and another name gives another", () => {
    for (const kind of gen.worldKinds) for (const size of gen.worldSizes) {
        assert.equal(snapshot(make("amber-fox-lantern", kind, size)), snapshot(make("amber-fox-lantern", kind, size)));
        assert.equal(snapshot(make("Amber Fox, Lantern!", kind, size)), snapshot(make("amber-fox-lantern", kind, size)), "a name is compared in its clean form");
    }
    assert.notEqual(snapshot(make("amber-fox-lantern")), snapshot(make("teal-owl-kettle")));
});

test("a name with nothing in it, or a setting that is not offered, makes no world", () => {
    assert.equal(make(""), undefined);
    assert.equal(make("!!!"), undefined);
    assert.equal(gen.generateWorld({ name: "ok", kind: "castle", size: "medium" }), undefined);
    assert.equal(gen.generateWorld({ name: "ok", kind: "town", size: "huge" }), undefined);
});

test("a bad seed in the address is ignored, and a good one reads back what was written", () => {
    const read = (q) => gen.worldFromQuery(new URLSearchParams(q));
    for (const bad of ["", "world=", "world=%20", "world=Amber-Fox", "world=a%20b", "world=a--b", "world=-a", "world=a-", `world=${"a".repeat(41)}`, "world=%3Cscript%3E", "world=a;b", "world=%E2%98%83", "world=a&kind=castle", "world=a&span=huge", "world=a&kind=", "world=a&kind=Town"]) {
        assert.equal(read(bad), undefined, bad);
    }
    assert.deepEqual(read("world=amber-fox-lantern"), { name: "amber-fox-lantern", kind: "town", size: "medium" });
    for (const kind of gen.worldKinds) for (const size of gen.worldSizes) {
        const settings = { name: "teal-owl-kettle", kind, size };
        assert.deepEqual(read(new URLSearchParams(gen.worldQuery(settings)).toString()), settings);
    }
    assert.equal(read(`world=${"a".repeat(40)}`)?.name, "a".repeat(40));
});

test("the smallest and largest worlds are valid maps of the promised size, every block in the tileset, in every palette", () => {
    for (const kind of gen.worldKinds) for (const size of ["small", "large"]) {
        for (const name of names) {
            const world = make(name, kind, size);
            const { width, height } = gen.blocksOf[kind][size];
            assert.equal(world.map.width, width);
            assert.equal(world.map.height, height);
            for (const row of world.map.rows) for (const ch of row) assert.ok(world.map.tileset.blocks[ch], `${kind} ${size} ${name}: block ${ch}`);
            for (const theme of lib.tileThemes) assert.equal(lib.buildMap(world.map, theme).width, width * 2 * 16);
        }
    }
    assert.ok(gen.blocksOf.town.large.width * 2 * 16 > 360, "the largest town is wider than a phone, so the page pans it");
});

test("the walker starts on a free tile and can reach all of the open ground", () => {
    for (const kind of gen.worldKinds) for (const size of gen.worldSizes) for (let i = 0; i < 300; i += 1) {
        const world = make(i % 2 ? `seed-${i}` : `n${i}-zq`, kind, size);
        const { x, y } = world.start;
        const cell = lib.queryCell(world.map, x, y);
        assert.ok(cell, `${kind} ${size} ${i}: start is inside the map`);
        assert.equal(cell.solid, false, `${kind} ${size} ${i}: start is free`);
        assert.equal(cell.object, undefined, `${kind} ${size} ${i}: nothing stands on the start`);
        assert.equal(cell.building, undefined);
        const tiles = lib.mapTileSize(world.map);
        let open = 0;
        for (let ty = 0; ty < tiles.height; ty += 1) for (let tx = 0; tx < tiles.width; tx += 1) if (!lib.queryCell(world.map, tx, ty).solid) open += 1;
        const seen = gen.reachable(world.map, world.start);
        // A flood fill of its own, so the test does not trust the generator's helper.
        const alone = new Set([`${x},${y}`]);
        for (const todo = [[x, y]]; todo.length;) {
            const [cx, cy] = todo.pop();
            for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                const c = lib.queryCell(world.map, cx + dx, cy + dy);
                if (c && !c.solid && !alone.has(`${cx + dx},${cy + dy}`)) { alone.add(`${cx + dx},${cy + dy}`); todo.push([cx + dx, cy + dy]); }
            }
        }
        const reached = alone.size;
        assert.equal(seen.size, reached);
        for (const o of world.map.objects) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            // No object may stand between the ground the walker can reach and a patch it cannot.
            const a = lib.queryCell(world.map, o.x + dx, o.y + dy);
            if (a && !a.solid && !seen.has(`${o.x + dx},${o.y + dy}`)) assert.ok(![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([ex, ey]) => seen.has(`${o.x + ex},${o.y + ey}`)), `${kind} ${size} ${i}: ${o.id} at ${o.x},${o.y} shuts off ground`);
        }
        assert.ok(reached === open, `${kind} ${size} ${i}: reaches ${reached} of ${open} open tiles`);
    }
});

test("water, trees, walls and the map edge still stop a walker, and a town has a street across it", () => {
    let water = 0;
    let trees = 0;
    let buildings = 0;
    for (let i = 0; i < 40; i += 1) {
        const town = make(`stop-${i}`, "town", "large");
        const tiles = lib.mapTileSize(town.map);
        for (let ty = 0; ty < tiles.height; ty += 1) for (let tx = 0; tx < tiles.width; tx += 1) {
            const cell = lib.queryCell(town.map, tx, ty);
            if (cell.water) { water += 1; assert.equal(cell.solid, true, "water blocks"); }
        }
        for (const o of town.map.objects) if (o.id === "tree") { trees += 1; assert.equal(lib.queryCell(town.map, o.x, o.y + 1).solid, true, "a tree's foot blocks"); }
        for (const b of town.map.buildings) { buildings += 1; assert.equal(lib.queryCell(town.map, b.x, b.y).solid, true, "a building's roof blocks"); }
        assert.equal(lib.queryCell(town.map, -1, town.start.y), undefined, "off the left edge");
        assert.equal(lib.queryCell(town.map, tiles.width, town.start.y), undefined, "off the right edge");
        // The street is open along its whole width.
        for (let tx = 0; tx < tiles.width; tx += 1) assert.equal(lib.queryCell(town.map, tx, town.start.y).solid, false, `street at ${tx}`);
        assert.ok(gen.reachable(town.map, town.start).has(`${tiles.width - 1},${town.start.y}`), "the street leads to the far edge");
    }
    assert.ok(water > 0 && trees > 0 && buildings > 0, "across many seeds there are ponds, trees and buildings");
    for (let i = 0; i < 20; i += 1) {
        const room = make(`room-${i}`, "house", "medium");
        const tiles = lib.mapTileSize(room.map);
        assert.equal(lib.queryCell(room.map, 0, 0).solid, true, "the far wall blocks");
        assert.equal(lib.queryCell(room.map, room.start.x, room.start.y + 1).solid, false, "the doorway is open");
        for (let tx = 0; tx < tiles.width; tx += 1) if (tx !== room.start.x && tx !== room.start.x + 1) assert.equal(lib.queryCell(room.map, tx, tiles.height - 1).solid, true, `near wall at ${tx}`);
    }
});

test("the code for a generated map is what defineMap needs, with only real exports", () => {
    for (const kind of gen.worldKinds) {
        const code = gen.worldCode(make("amber-fox-lantern", kind, "small"));
        assert.match(code, new RegExp(`import \\{ defineMap, ${kind}Tileset \\} from "@ragtechdev/pixel-sprites";`));
        assert.match(code, /defineMap\(/);
        assert.match(code, /A walker can start on tile \(\d+, \d+\)\./);
    }
});

test("the code leaves out what is the library's default", () => {
    const world = make("amber-fox-lantern", "town", "large");
    const code = gen.worldCode(world);
    assert.ok(!code.includes('wing: "none"') && !code.includes('damage: "none"'));
    assert.ok(world.map.buildings.length > 0);
});

test("a world's name, kind and size stay in links on the Worlds page only", () => {
    const route = { path: ["worlds"], query: new URLSearchParams("world=amber-fox-lantern&kind=house&span=small&palette=autumn") };
    const link = (path, from = route) => lib.href(path, from);
    assert.equal(link(["worlds"]), "#/worlds?palette=autumn&world=amber-fox-lantern&kind=house&span=small");
    for (const page of ["icons", "tiles", "docs", "play", "sounds"]) assert.equal(link([page]), `#/${page}?palette=autumn`);
    assert.equal(lib.href(["worlds"], route, { world: undefined, kind: undefined, span: undefined }), "#/worlds?palette=autumn");
});

test("the code for a generated map, run as written, makes the map on the page", () => {
    for (const kind of gen.worldKinds) for (const size of gen.worldSizes) for (let i = 0; i < 20; i += 1) {
        const world = make(`code-${i}`, kind, size);
        const body = gen.worldCode(world).replace(/^import .*$/m, "").replace(/^const map = /m, "return ").replace(/\/\/ A walker.*$/m, "");
        const made = new Function("defineMap", "townTileset", "houseTileset", body)(lib.defineMap, lib.townTileset, lib.houseTileset);
        assert.deepEqual(made.rows, world.map.rows);
        assert.deepEqual(made.objects, world.map.objects);
        assert.deepEqual(made.buildings.map((b) => ({ ...b, config: lib.resolve(b.config) })), world.map.buildings.map((b) => ({ ...b, config: lib.resolve(b.config) })));
    }
});

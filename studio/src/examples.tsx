import { buildObject, buildTile, objectInfoOf, type ColorName, type HexColor, type ObjectId, type ObjectParams, type TileId, type TileTheme } from "@ragtechdev/pixel-sprites";
import { PixelImage } from "@ragtechdev/pixel-sprites/react";
import { objectGroup, objectLabel } from "./labels";
import { CopyButton } from "./ui";

/**
 * Example usage: scenes that put the selected object together with others, so someone browsing the library can see how standalone items combine. Every
 * item in the library is one thing; a pot on a stove, a mattress on a rug and washing on a line are the game's doing, by drawing one item a few pixels
 * from another. Each scene lists its pieces back to front with a pixel offset, and the selected item is drawn in whatever form is picked above, so
 * changing a rug's pattern or a palm's species changes the scene. A tile is 16 pixels.
 */

const T = 16;

interface Piece {
    id: ObjectId;
    params?: ObjectParams;
    x: number;
    y: number;
    /** The selected item: drawn with the picked form, colour and season. */
    self?: true;
}

interface Scene {
    title: string;
    note: string;
    cols: number;
    rows: number;
    ground?: TileId;
    pieces: Piece[];
}

/** The size in pixels of the selected item in its picked form. */
interface Size {
    w: number;
    h: number;
}

const sizeOf = (id: ObjectId, params?: ObjectParams): Size => {
    const info = objectInfoOf(id, params);
    return { w: info.width * T, h: info.height * T };
};

/** Where to put `other` so that it is centred over a base at (x, y). */
const centred = (base: Size, other: Size, x: number, y: number, lift = 0) => ({ x: Math.round(x + (base.w - other.w) / 2), y: Math.round(y + (base.h - other.h) / 2 - lift) });

const piece = (id: ObjectId, x: number, y: number, params?: ObjectParams): Piece => ({ id, x, y, params });

type Make = (self: Size) => Scene[];

/** The little stove with its pot or kettle on the net: the pot is drawn 7 pixels up so that it sits on the wire. */
const onStove = (id: ObjectId, x: number, y: number): Piece => piece(id, x, y - 7);

const tea = (cups: number, x = 0): Piece[] => Array.from({ length: cups }, (_, n) => piece("cup", x + n * 8, 0, { style: n % 2 ? "glass" : "mug" }));

/** A Japanese living room on a plain floor: one scene, with the selected item in its place. Put a tatami floor under it when the kit has one. */
const japaneseRoom = (selected: ObjectId): Scene[] => {
    const items: Piece[] = [
        piece("tokonoma", T * 5, 0),
        piece("tansu", 0, T),
        piece("futon", 0, T * 3, { size: "single" }),
        piece("chabudai", T * 3, T * 3 + 8),
        piece("zabuton", T * 2 + 2, T * 3 + 2),
        piece("zabuton", T * 5 - 2, T * 3 + 2),
        piece("kotatsu", T * 3, T * 4 + 8),
        piece("paper_lantern", T * 6, T * 3 + 8)
    ];
    const first = items.findIndex((p) => p.id === selected);
    return [{ title: "A Japanese living room", note: "Standalone items set on a floor: the futon and cushions lie on it, the tables, chest, alcove and lantern stand.", cols: 8, rows: 6, ground: "floor", pieces: items.map((p, i) => (i === first ? { ...p, self: true as const } : p)) }];
};

const examples: Partial<Record<ObjectId, Make>> = {
    ...Object.fromEntries((["futon", "zabuton", "chabudai", "kotatsu", "tansu", "tokonoma", "paper_lantern"] as const).map((id) => [id, () => japaneseRoom(id)])),
    // Every dish is served the same way, so each shows the burger's scene with itself in its place.
    ...Object.fromEntries(["pizza", "noodles", "salad", "cake"].map((id) => [id, () => [{ title: "Served on a plate", note: "A dish drawn over a plate. Any food works the same way.", cols: 5, rows: 3, ground: "path" as const, pieces: [piece("camp_table", T * 2, T), piece("plate", T * 2 + 8, T - 8), { id: id as ObjectId, x: T * 2 + 8, y: T - 8, self: true as const }, piece("cup", T * 2 + 24, T - 6)] }]])),
    rug: (self) => {
        const mattress = sizeOf("mattress", { size: "single" });
        const mat = sizeOf("prayer_mat");
        const at = centred(self, mattress, T, T);
        const rug = { ...piece("rug", T, T), self: true as const };
        const pray = centred(self, mat, T, T);
        const scenes: Scene[] = [
            { title: "Under a mattress", note: "The mattress is drawn on top of the rug, centred over it.", cols: 5, rows: 4, ground: "path", pieces: [rug, piece("mattress", at.x, at.y, { size: "single" })] },
            { title: "A prayer corner", note: "A prayer mat drawn centred on the rug.", cols: 5, rows: 4, ground: "path", pieces: [{ ...rug }, piece("prayer_mat", pray.x, pray.y)] }
        ];
        return scenes;
    },
    mattress: (self) => {
        const rug = { size: "large", pattern: "stripe" };
        const base = sizeOf("rug", rug);
        const at = centred(base, self, T, T);
        return [{ title: "On a rug", note: "A larger rug under it, and a lantern on the floor beside.", cols: 6, rows: 4, ground: "path", pieces: [piece("rug", T, T, rug), { id: "mattress", x: at.x, y: at.y, self: true }, piece("lantern", T + base.w + 4, T + 4)] }];
    },
    stool: (self) => [{ title: "Beside a table", note: "Two stools drawn either side of a camp table.", cols: 5, rows: 3, ground: "path", pieces: [piece("camp_table", T, T), piece("cup", T + 4, T - 4), { id: "stool", x: 0, y: T + 6, self: true }, piece("stool", T * 3 - 2, T + 6)] }],
    camp_table: (self) => [{ title: "Laid for tea", note: "Cups, a teapot and bread sit a few pixels above the table's top.", cols: 6, rows: 3, ground: "path", pieces: [{ id: "camp_table", x: T * 2, y: T, self: true }, piece("stool", T, T + 6), piece("stool", T * 2 + self.w - 4, T + 6), piece("teapot", T * 2 + 4, T - 8), piece("cup", T * 2 + 20, T - 6), piece("bread", T * 2 + 26, T - 10, { kind: "loaf" })] }],
    prayer_mat: (self) => {
        const base = sizeOf("rug", { size: "medium", pattern: "border" });
        const at = centred(base, self, T, T);
        return [{ title: "On a rug", note: "Drawn centred over a rug, which makes a prayer corner.", cols: 5, rows: 4, ground: "path", pieces: [piece("rug", T, T, { size: "medium", pattern: "border" }), { id: "prayer_mat", x: at.x, y: at.y, self: true }] }];
    },
    brick_stove: () => [
        { title: "Cooking", note: "The pot is drawn 7 pixels above the stove, so it rests on the wire net.", cols: 5, rows: 3, ground: "path", pieces: [{ id: "brick_stove", x: T * 2, y: T, self: true }, onStove("cooking_pot", T * 2, T), piece("pail", T, T + 4), piece("gas_cylinder", T * 3 + 2, T)] },
        { title: "Making tea", note: "A teapot on the net and a cup on the ground beside it.", cols: 5, rows: 3, ground: "path", pieces: [{ id: "brick_stove", x: T * 2, y: T, self: true }, onStove("teapot", T * 2, T), piece("cup", T * 3 + 2, T + 6, { style: "glass" }), piece("stool", T, T + 4)] }
    ],
    cooking_pot: () => [{ title: "On a lit stove", note: "Drawn 7 pixels above the stove so it rests on the net.", cols: 5, rows: 3, ground: "path", pieces: [piece("brick_stove", T * 2, T, { fire: "lit" }), { id: "cooking_pot", x: T * 2, y: T - 7, self: true }, piece("bowl", T, T + 4)] }],
    teapot: () => [{ title: "On a lit stove", note: "Drawn 7 pixels above the stove so it rests on the net.", cols: 5, rows: 3, ground: "path", pieces: [piece("brick_stove", T * 2, T, { fire: "lit" }), { id: "teapot", x: T * 2, y: T - 7, self: true }, piece("cup", T, T + 6, { style: "glass" }), piece("cup", T + 8, T + 6, { style: "glass" })] }],
    cup: () => [
        { title: "On a table", note: "Cups sit a few pixels above the table's top, among the other things on it.", cols: 5, rows: 3, ground: "path", pieces: [piece("camp_table", T * 2, T), piece("teapot", T * 2 + 3, T - 8), { id: "cup", x: T * 2 + 18, y: T - 7, self: true }, piece("bread", T * 2 + 22, T - 11, { kind: "loaf" })] },
        { title: "Beside a stove", note: "A cup on the ground next to a stove with a teapot on it.", cols: 5, rows: 3, ground: "path", pieces: [piece("brick_stove", T * 2, T, { fire: "lit" }), piece("teapot", T * 2, T - 7), { id: "cup", x: T * 3 + 2, y: T + 6, self: true }] }
    ],
    bowl: () => [{ title: "On a table", note: "A bowl and a tray of bread sit on a camp table.", cols: 5, rows: 3, ground: "path", pieces: [piece("camp_table", T * 2, T), { id: "bowl", x: T * 2 + 4, y: T - 7, self: true }, piece("bread", T * 2 + 20, T - 9, { kind: "loaf" }), piece("stool", T, T + 6)] }],
    shelf: () => {
        const level = (floor: number) => floor - 14;
        const pantry: Piece[] = [
            { id: "shelf", x: T * 2, y: T, self: true },
            piece("jar", T * 2 - 3, T + level(10), { contents: "jam" }), piece("jar", T * 2 + 3, T + level(10), { contents: "honey" }),
            piece("can", T * 2 - 3, T + level(19)), piece("packet", T * 2 + 3, T + level(19)),
            piece("packet", T * 2 - 3, T + level(28)), piece("jar", T * 2 + 3, T + level(28), { contents: "olives" })
        ];
        const books: Piece[] = [
            { id: "shelf", x: T * 2, y: T, self: true },
            piece("book", T * 2 - 1, T + level(10)), piece("book", T * 2 - 1, T + level(19)), piece("book", T * 2 - 1, T + level(28))
        ];
        return [
            { title: "A grocery shelf", note: "Jars, cans and packets drawn on each level: a level's floor is at pixel 10, 19 or 28 of the shelf, and each item's base is at pixel 14 of its tile.", cols: 5, rows: 4, ground: "path", pieces: pantry },
            { title: "A bookshelf", note: "The same shelf with books on its levels.", cols: 5, rows: 4, ground: "path", pieces: books }
        ];
    },
    crate: () => [{ title: "A crate of fruit", note: "Fruit is the library's own picked-produce item, drawn a few pixels above the crate's rim.", cols: 5, rows: 3, ground: "path", pieces: [{ id: "crate", x: T * 2, y: T, self: true }, piece("fruit_pear", T * 2 + 1, T - 9), piece("fruit_apple", T * 2 - 4, T - 6), piece("fruit_orange", T * 2 + 4, T - 6)] }],
    market_table: () => [{ title: "A market stall", note: "Fruit and bread drawn on the stall's top, with a crate beside it.", cols: 6, rows: 3, ground: "path", pieces: [{ id: "market_table", x: T * 2, y: T, self: true }, piece("fruit_orange", T * 2 - 3, T - 7), piece("bread", T * 2 + 8, T - 6, { kind: "loaf" }), piece("fruit_apple", T * 2 + 19, T - 7), piece("crate", T * 4 + 2, T)] }],
    workbench: () => [{ title: "At work", note: "Tools, a circuit board, a laptop and a kettle sit on the bench top, drawn about 8 pixels above the bench.", cols: 6, rows: 3, ground: "path", pieces: [{ id: "workbench", x: T * 2, y: T, self: true }, piece("tools", T * 2 - 1, T - 8), piece("circuit_board", T * 2 + 5, T - 8), piece("laptop", T * 2 + 16, T - 9, { state: "off" }), piece("stool", T * 4 + 6, T + 4)] }],
    desk: () => [
        { title: "A desk to work at", note: "A laptop drawn on the desk top, 6 pixels above the desk, with a book beside it.", cols: 6, rows: 3, ground: "path", pieces: [{ id: "desk", x: T * 2, y: T, self: true }, piece("laptop", T * 2 + 9, T - 6, { state: "on" }), piece("book", T * 2 + 19, T - 7), piece("stool", T * 2 + 8, T + 8)] }
    ],
    laptop: () => [{ title: "On a desk", note: "Switch the state above between on and off. Drawn a few pixels above the desk top.", cols: 6, rows: 3, ground: "path", pieces: [piece("desk", T * 2, T), { id: "laptop", x: T * 2 + 9, y: T - 6, self: true }, piece("stool", T * 2 + 8, T + 8)] }],
    wall_shelf: () => [{ title: "A shelf on the wall", note: "A jar and a can drawn on the plank, 8 pixels above its top.", cols: 4, rows: 3, ground: "floor", pieces: [{ id: "wall_shelf", x: T * 1, y: T, self: true }, piece("jar", T - 1, T - 8, { contents: "honey" }), piece("can", T + 4, T - 8)] }],
    table: () => [{ title: "Laid for a meal", note: "Plates with food drawn on the cloth. The table itself is bare.", cols: 6, rows: 3, ground: "floor", pieces: [{ id: "table", x: T * 2, y: T, self: true }, piece("plate", T * 2 - 1, T - 5), piece("burger", T * 2 - 1, T - 5), piece("plate", T * 2 + 17, T - 5), piece("pizza", T * 2 + 17, T - 5), piece("chair", T, T)] }],
    jar: () => [{ title: "On a shelf", note: "Switch what is in the jar above.", cols: 5, rows: 4, ground: "path", pieces: [piece("shelf", T * 2, T), { id: "jar", x: T * 2 - 3, y: T - 4, self: true }, piece("can", T * 2 + 3, T - 4), piece("packet", T * 2 - 3, T + 5), piece("jar", T * 2 + 3, T + 5, { contents: "olives" })] }],
    can: () => [{ title: "On a shelf", note: "Drawn on a shelf level beside a jar.", cols: 5, rows: 4, ground: "path", pieces: [piece("shelf", T * 2, T), piece("jar", T * 2 - 3, T - 4, { contents: "jam" }), { id: "can", x: T * 2 + 3, y: T - 4, self: true }, piece("packet", T * 2 - 3, T + 5)] }],
    packet: () => [{ title: "On a shelf", note: "Drawn on a shelf level among other goods.", cols: 5, rows: 4, ground: "path", pieces: [piece("shelf", T * 2, T), piece("jar", T * 2 - 3, T - 4), { id: "packet", x: T * 2 + 3, y: T - 4, self: true }, piece("can", T * 2 - 3, T + 5)] }],
    tools: () => [{ title: "On a workbench", note: "Drawn on the bench top, 8 pixels above the bench.", cols: 6, rows: 3, ground: "path", pieces: [piece("workbench", T * 2, T), { id: "tools", x: T * 2 + 2, y: T - 8, self: true }, piece("circuit_board", T * 2 + 5, T - 8)] }],
    circuit_board: () => [{ title: "On a workbench", note: "A part being repaired, with a laptop beside it.", cols: 6, rows: 3, ground: "path", pieces: [piece("workbench", T * 2, T), piece("tools", T * 2 - 1, T - 8), { id: "circuit_board", x: T * 2 + 12, y: T - 8, self: true }, piece("laptop", T * 2 + 16, T - 9, { state: "off" })] }],
    cash_register: () => [{ title: "At the till", note: "A register on a counter, with goods beside it.", cols: 6, rows: 3, ground: "floor", pieces: [piece("counter", T * 2, T), { id: "cash_register", x: T * 2 + 2, y: T - 9, self: true }, piece("jar", T * 2 + 18, T - 9, { contents: "jam" }), piece("packet", T * 2 + 24, T - 9)] }],
    plate: () => [{ title: "Served", note: "Food is drawn over the plate, a few pixels from its top. The plate and the food stay separate items.", cols: 5, rows: 3, ground: "path", pieces: [piece("camp_table", T * 2, T), { id: "plate", x: T * 2 + 8, y: T - 8, self: true }, piece("burger", T * 2 + 8, T - 8), piece("stool", T, T + 6)] }],
    tray: () => [{ title: "Carrying bread and tea", note: "Bread and cups are drawn on the tray, a few pixels up.", cols: 5, rows: 3, ground: "path", pieces: [{ id: "tray", x: T * 2, y: T, self: true }, piece("bread", T * 2, T - 4, { kind: "buns" }), piece("cup", T * 2 + 4, T + 2, { style: "glass" })] }],
    bread: () => [{ title: "On a tray", note: "Bread drawn over a tray. Switch the kind above to change the loaf.", cols: 5, rows: 3, ground: "path", pieces: [piece("tray", T * 2, T), { id: "bread", x: T * 2, y: T - 4, self: true }, piece("cup", T * 2 + 6, T + 4, { style: "mug" })] }],
    burger: () => [{ title: "Served on a plate", note: "A dish drawn over a plate. Any food works the same way.", cols: 5, rows: 3, ground: "path", pieces: [piece("camp_table", T * 2, T), piece("plate", T * 2 + 8, T - 8), { id: "burger", x: T * 2 + 8, y: T - 8, self: true }, piece("cup", T * 2 + 24, T - 6)] }],
    clothesline: () => [
        {
            title: "A washing line",
            note: "Two posts and tiles of line between them, with washing drawn on the same tiles. Walkers pass under the washing.",
            cols: 6,
            rows: 3,
            ground: "path",
            pieces: [
                piece("clothesline", T, 0, { piece: "post_left" }),
                piece("clothesline", T * 2, 0, { piece: "line" }), piece("laundry", T * 2, 0, { garment: "shirt" }),
                piece("clothesline", T * 3, 0, { piece: "line" }), piece("laundry", T * 3, 0, { garment: "towel" }),
                piece("clothesline", T * 4, 0, { piece: "post_right" })
            ].map((p) => (p.id === "clothesline" && p.x === T * 2 ? { ...p, self: true as const } : p))
        }
    ],
    laundry: () => [
        {
            title: "On the line",
            note: "Washing is drawn on the same tile as a stretch of line. Posts end the line; a walker passes under it.",
            cols: 6,
            rows: 3,
            ground: "path",
            pieces: [
                piece("clothesline", T, 0, { piece: "post_left" }),
                piece("clothesline", T * 2, 0, { piece: "line" }), { id: "laundry", x: T * 2, y: 0, self: true },
                piece("clothesline", T * 3, 0, { piece: "line" }), piece("laundry", T * 3, 0, { garment: "towel" }),
                piece("clothesline", T * 4, 0, { piece: "post_right" })
            ]
        }
    ]
};

/** The scene for an item that has none of its own: it among a few other things that make sense with it. */
function fallback(id: ObjectId, self: Size): Scene {
    const group = objectGroup(id);
    const outdoors = group === "plants" || group === "farm" || group === "ruins" || group === "structures";
    const cols = Math.max(5, self.w / T + 3);
    const rows = Math.max(3, self.h / T + 2);
    const x = Math.round((cols * T - self.w) / 2);
    const y = (rows - 1) * T - self.h + T / 2;
    const side = group === "plants" ? [piece("flower", x - T, y + self.h - T), piece("rock", x + self.w, y + self.h - T)] : outdoors ? [] : [piece("stool", x - T - 4, y + self.h - T), piece("lantern", x + self.w + 4, y + self.h - T)];
    return { title: "In a scene", note: "Standing on the ground, drawn at its own pixel position. Other items are drawn a few pixels from it to combine them.", cols, rows, ground: outdoors ? "grass" : "path", pieces: [...side.slice(0, 1), { id, x, y, self: true }, ...side.slice(1)] };
}

const scale = 4;

/** What a scene piece is built as: the selected item in its picked form, anything else in its own. */
function raster(p: Piece, selected: { params?: ObjectParams; color?: ColorName | HexColor; theme: TileTheme }) {
    return p.self ? buildObject(p.id, selected.theme, selected.color, undefined, undefined, selected.params) : buildObject(p.id, selected.theme, undefined, undefined, undefined, p.params);
}

function code(scene: Scene, id: string, selected: { params?: ObjectParams; color?: ColorName | HexColor; theme: TileTheme }): string {
    const lit = (v: unknown) => JSON.stringify(v).replace(/"(\w+)":/g, "$1: ").replace(/,/g, ", ").replace(/^\{/, "{ ").replace(/\}$/, " }");
    const lines = scene.pieces.map((p) => {
        const params = p.self ? selected.params : p.params;
        const color = p.self && selected.color ? `"${selected.color}"` : "undefined";
        const theme = selected.theme === "summer" ? "undefined" : `"${selected.theme}"`;
        const call = params || color !== "undefined" || theme !== "undefined" ? `buildObject("${p.id}", ${theme}, ${color}, undefined, undefined, ${params ? lit(params) : "undefined"})` : `buildObject("${p.id}")`;
        return `    [${call}, ${p.x}, ${p.y}]${p.self ? ` // ${id}, the item you picked` : ""}`;
    });
    return [
        `import { buildObject${scene.ground ? ", buildTile" : ""} } from "@ragtechdev/pixel-sprites";`,
        `import { drawRaster } from "@ragtechdev/pixel-sprites/canvas";`,
        "",
        scene.ground ? `// Ground first: one ${scene.ground} tile every 16 pixels, ${scene.cols} across and ${scene.rows} down.\nconst ground = buildTile("${scene.ground}");\nfor (let row = 0; row < ${scene.rows}; row += 1) for (let col = 0; col < ${scene.cols}; col += 1) drawRaster(ctx, ground, col * 16, row * 16);\n` : "",
        "// Then each item, back to front, at its pixel position (a tile is 16 pixels).",
        "const pieces = [",
        lines.join(",\n"),
        "];",
        "for (const [raster, x, y] of pieces) drawRaster(ctx, raster, x, y);"
    ].filter((l) => l !== "").join("\n");
}

/** The scenes for one item, each drawn at 4 times size with the code that makes it. */
export function Examples({ id, params, color, theme }: { id: ObjectId; params?: ObjectParams; color?: ColorName | HexColor; theme: TileTheme }) {
    const self = sizeOf(id, params);
    const scenes = examples[id]?.(self) ?? [fallback(id, self)];
    const selected = { params, color, theme };
    return (
        <div className="stack" style={{ gap: 12 }}>
            <div className="h" style={{ marginTop: 6 }}>Example usage</div>
            <p className="muted" style={{ margin: 0 }}>Every item stands alone. These show how a game can combine {objectLabel[id].toLowerCase()} with others by drawing them a few pixels apart. Change the options above and the scene follows.</p>
            {scenes.map((scene) => (
                <div key={scene.title} className="stack" style={{ gap: 6 }}>
                    <span className="muted">{scene.title}</span>
                    <div className="scene" style={{ width: scene.cols * T * scale, height: scene.rows * T * scale }} role="img" aria-label={`${scene.title}: ${scene.note}`}>
                        {scene.ground && Array.from({ length: scene.rows * scene.cols }, (_, n) => (
                            <div key={n} style={{ position: "absolute", left: (n % scene.cols) * T * scale, top: Math.floor(n / scene.cols) * T * scale }}>
                                <PixelImage raster={buildTile(scene.ground!, theme)} pixelSize={scale} />
                            </div>
                        ))}
                        {scene.pieces.map((p, n) => (
                            <div key={n} style={{ position: "absolute", left: p.x * scale, top: p.y * scale }}>
                                <PixelImage raster={raster(p, selected)} pixelSize={scale} />
                            </div>
                        ))}
                    </div>
                    <span className="muted" style={{ fontSize: 12 }}>{scene.note}</span>
                    <div className="row"><CopyButton text={() => code(scene, id, selected)} label="Copy code" /></div>
                </div>
            ))}
        </div>
    );
}

import type { Raster } from "../../core/compose";
import { resolveTentConfig, canvas, type TentColor } from "./tent";
import { rampOf } from "./shapes";

/**
 * The inside of a tent: the tarp walls round a room, as two pictures for a game to draw either side of whoever is in it. The size is in pixels, the
 * floor under the walls is the game's own. No input but numbers and a colour.
 */
export interface TentRoom {
    /** Width and height of the room in pixels. */
    readonly width: number;
    readonly height: number;
    /** How tall the rear wall is, and how wide each side wall. */
    readonly wall: number;
    readonly side: number;
    /** The gap in the near wall, the way out, from this pixel column to that one. */
    readonly gapFrom: number;
    readonly gapTo: number;
    /** The tarp's colour: `"canvas"` (the default), a common colour name or a hex colour. */
    readonly color?: TentColor;
}

export interface TentWalls {
    /** The rear wall, the two side walls and the rope along the ridge overhead: draw it first, under whoever is in the room. */
    readonly back: Raster;
    /** The near wall with its gap: draw it over everyone. */
    readonly front: Raster;
}

const cache = new Map<string, TentWalls>();

/** The height of the near wall, in pixels. */
export const TENT_NEAR_WALL = 9;

/**
 * The tarp walls of a tent room, drawn in rectangles with creases so they read as cloth and not masonry, in the same canvas or dye as the tent seen
 * from outside (`buildTent`). Both pictures are the size of the room, with nothing painted where the floor shows.
 */
export function buildTentWalls(room: TentRoom): TentWalls {
    const { width: w, height: h, wall, side, gapFrom, gapTo } = room;
    const color = resolveTentConfig({ color: room.color }).color;
    const key = [w, h, wall, side, gapFrom, gapTo, color].join("|");
    const found = cache.get(key);
    if (found) return found;
    const ramp = color === "canvas" ? canvas : rampOf(color);
    // Slot 1 to 5: the cloth, its shade, its light, a seam and the rope (a dark brown, the same for every tarp).
    const colors = ["", ramp.base, ramp.shadow, ramp.highlight, ramp.outline, "#4A3F2C"];
    const [BASE, DARK, LIGHT, SEAM, ROPE] = [1, 2, 3, 4, 5];
    const paint = () => {
        const px = new Uint8Array(w * h);
        const fill = (slot: number, x: number, y: number, fw: number, fh: number) => {
            for (let yy = Math.max(0, Math.round(y)); yy < Math.min(h, Math.round(y + fh)); yy += 1) {
                for (let xx = Math.max(0, Math.round(x)); xx < Math.min(w, Math.round(x + fw)); xx += 1) px[yy * w + xx] = slot;
            }
        };
        return { px, fill };
    };

    const back = paint();
    back.fill(BASE, 0, 0, w, wall);
    for (let x = 8; x < w; x += 17) back.fill(DARK, x, 0, 1, wall);
    for (let x = 15; x < w; x += 17) back.fill(LIGHT, x, 2, 1, wall - 3);
    back.fill(DARK, 0, 0, w, 3);
    back.fill(SEAM, 0, wall - 1, w, 1);
    for (const left of [true, false]) {
        const edge = left ? 0 : w - side;
        back.fill(DARK, edge, 0, side, h);
        // Rectangles of cloth that run the whole width of the wall, flush with the seam at one side and the room's edge at the other, one the
        // mirror of the other, with dark rows between them, however thin the wall.
        const cloth = Math.max(1, side - 1);
        for (let row = 0; row < h; row += 7) back.fill(BASE, left ? edge : edge + 1, row, cloth, 4);
        back.fill(SEAM, left ? edge + side - 1 : edge, 0, 1, h);
        back.fill(LIGHT, left ? edge + side - 3 : edge + 2, wall, 1, h - wall);
    }
    back.fill(ROPE, 0, 0, w, 1);
    for (const x of [w * 0.25, w * 0.75]) back.fill(ROPE, x, 0, 1, 6);

    const front = paint();
    const top = h - TENT_NEAR_WALL;
    for (const [from, to] of [[0, gapFrom], [gapTo, w]] as const) {
        front.fill(BASE, from, top, to - from, TENT_NEAR_WALL);
        front.fill(DARK, from, top, to - from, 2);
        front.fill(SEAM, from, h - 1, to - from, 1);
    }
    for (const edge of [gapFrom - 3, gapTo]) {
        front.fill(LIGHT, edge, top, 3, TENT_NEAR_WALL);
        front.fill(DARK, edge + (edge < w / 2 ? 2 : 0), top, 1, TENT_NEAR_WALL);
    }

    const walls = { back: { width: w, height: h, colors, px: back.px }, front: { width: w, height: h, colors, px: front.px } };
    if (cache.size > 64) cache.clear();
    cache.set(key, walls);
    return walls;
}

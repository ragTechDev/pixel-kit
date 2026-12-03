import type { Raster } from "../core/compose";
import { TILE_SIZE } from "./size";
import type { TileSet } from "./tileset";
import { tileBaseColor } from "./tiles";
import type { TileId } from "./types";

/**
 * How the border between two kinds of ground is drawn. `hard` is the straight tile edge. `dither` mixes the two colours in a
 * checkerboard band a few pixels deep. `round` cuts the outer corner of a patch of ground. `soft` does both.
 */
export const tileEdges = ["hard", "dither", "round", "soft"] as const;
export type TileEdges = (typeof tileEdges)[number];

export function resolveTileEdges(edges: string | undefined): TileEdges {
    return (tileEdges as readonly string[]).includes(edges as string) ? (edges as TileEdges) : "hard";
}

/**
 * Returns the raster with the borders between plain ground tiles softened. Only ground is touched: a tile the tileset lists as
 * solid or water (walls, roofs, the sea), an edge tile (a shore, a pavement edge) and anything that is not a tile (objects,
 * buildings) keep their own look. Only pixels in the tile's base colour change, so detail such as flowers and cracks stays. The
 * result depends only on the tiles and `edges`, so it is repeatable.
 */
export function softenTiles(ground: Raster, ids: readonly (readonly TileId[])[], tileset: TileSet, slots: readonly string[], edges: TileEdges): Raster {
    if (edges === "hard") return ground;
    const rows = ids.length;
    const cols = ids[0]?.length ?? 0;
    const base = ids.map((row) => row.map((id) => (tileset.solid.has(id) || tileset.water.has(id) ? undefined : tileBaseColor(id, slots))));
    const indexOf = (color: string | undefined): number => (color === undefined ? -1 : ground.colors.indexOf(color));
    const out = new Uint8Array(ground.px);
    const baseAt = (tx: number, ty: number): string | undefined => (tx < 0 || ty < 0 || tx >= cols || ty >= rows ? undefined : base[ty][tx]);
    const dither = edges === "dither" || edges === "soft";
    const round = edges === "round" || edges === "soft";
    const put = (x: number, y: number, from: number, to: number): void => {
        if (from < 0 || to < 0) return;
        const at = y * ground.width + x;
        if (ground.px[at] === from) out[at] = to;
    };

    for (let ty = 0; ty < rows; ty += 1) {
        for (let tx = 0; tx < cols; tx += 1) {
            const mine = base[ty][tx];
            const own = indexOf(mine);
            if (mine === undefined || own < 0) continue;
            const left = baseAt(tx - 1, ty);
            const right = baseAt(tx + 1, ty);
            const up = baseAt(tx, ty - 1);
            const down = baseAt(tx, ty + 1);
            const differs = (c: string | undefined): c is string => c !== undefined && c !== mine;
            const x0 = tx * TILE_SIZE;
            const y0 = ty * TILE_SIZE;
            const last = TILE_SIZE - 1;

            if (dither) {
                for (let i = 0; i < TILE_SIZE; i += 1) {
                    for (let depth = 0; depth < 2; depth += 1) {
                        const sides: [string | undefined, number, number][] = [
                            [left, x0 + depth, y0 + i],
                            [right, x0 + last - depth, y0 + i],
                            [up, x0 + i, y0 + depth],
                            [down, x0 + i, y0 + last - depth]
                        ];
                        for (const [other, x, y] of sides) {
                            if (!differs(other)) continue;
                            const swap = depth === 0 ? (x + y) % 2 === 0 : x % 2 === 0 && y % 2 === 0;
                            if (swap) put(x, y, own, indexOf(other));
                        }
                    }
                }
            }

            if (round) {
                // A convex corner: both neighbours that meet at it are another ground. Three pixels go, stepping in.
                const corners: [string | undefined, string | undefined, number, number, number, number][] = [
                    [left, up, x0, y0, 1, 1],
                    [right, up, x0 + last, y0, -1, 1],
                    [left, down, x0, y0 + last, 1, -1],
                    [right, down, x0 + last, y0 + last, -1, -1]
                ];
                for (const [h, v, cx, cy, dx, dy] of corners) {
                    if (!differs(h) || !differs(v)) continue;
                    const to = indexOf(h);
                    put(cx, cy, own, to);
                    put(cx + dx, cy, own, to);
                    put(cx, cy + dy, own, to);
                }
            }
        }
    }
    return { width: ground.width, height: ground.height, colors: ground.colors, px: out };
}

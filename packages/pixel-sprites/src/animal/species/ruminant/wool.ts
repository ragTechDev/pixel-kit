import type { PixelMask } from "../../../core/maskUtils";

const cache = new WeakMap<PixelMask, PixelMask>();

/** The cells of a shape that are filled and have all eight neighbours filled, so a curl never touches the outline. */
const inside = (mask: PixelMask, x: number, y: number) => [-1, 0, 1].every((dy) => [-1, 0, 1].every((dx) => mask[y + dy]?.[x + dx] === "1"));

/**
 * The curls of a fleece, as a mask of the same size as the body to paint over it in the shadow tone: short dashes in staggered rows, like the lines that
 * say "wool" in a drawing. They never leave the shape or reach its outline. There is no randomness, so a sheep is always drawn the same.
 */
export function curlsOn(body: PixelMask): PixelMask {
    const hit = cache.get(body);
    if (hit) return hit;
    const rows = body.map((row, y) =>
        [...row]
            .map((_, x) => {
                if (!inside(body, x, y)) return "0";
                // A dash two pixels wide every six columns, on every other row, each row moved three columns along from the one above.
                const band = Math.floor(y / 2);
                if (y % 2 !== 1) return "0";
                return (x + band * 3) % 6 < 2 ? "1" : "0";
            })
            .join("")
    );
    cache.set(body, rows);
    return rows;
}

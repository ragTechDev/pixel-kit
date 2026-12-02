import type { PixelMask } from "../../core/maskUtils";

const on = (mask: PixelMask, x: number, y: number) => mask[y]?.[x] === "1";

/** A mask with a margin of `by` empty cells on every side, so a shape can grow into it. */
const grown = (mask: PixelMask, by: number): PixelMask => {
    const width = mask[0].length + 2 * by;
    const blank = "0".repeat(width);
    const rows = mask.map((row) => `${"0".repeat(by)}${row}${"0".repeat(by)}`);
    return [...Array<string>(by).fill(blank), ...rows, ...Array<string>(by).fill(blank)];
};

/** The cells of `mask` (with a pixel of margin added all round) that are one step from a filled cell and picked by `pick`. */
const edge = (mask: PixelMask, pick: (x: number, y: number) => boolean): PixelMask => {
    const padded = grown(mask, 1);
    return padded.map((row, y) =>
        [...row]
            .map((c, x) => (c === "1" || (pick(x, y) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => on(padded, x + dx, y + dy))) ? "1" : "0"))
            .join("")
    );
};

/**
 * A curly coat: the outline of a shape is bumpy, a pixel out on every other cell all round, like the puffs of a poodle's coat. The mask is a pixel bigger on every side, so it is drawn a pixel up and to the
 * left of the plain shape.
 */
export function curly(mask: PixelMask): PixelMask {
    return edge(mask, (x, y) => (x + y) % 2 === 0);
}

/** A thick coat, as a husky's: the whole shape is a pixel bigger on every side (so it is drawn a pixel up and to the left of the plain shape). */
export function fluffy(mask: PixelMask): PixelMask {
    return edge(mask, () => true);
}

/** A long coat, as a setter's or a collie's: a fringe of hair under a shape, on every other cell of its last row, which hangs a row lower. The shape stays where it is. */
export function fringed(mask: PixelMask): PixelMask {
    const last = mask[mask.length - 1];
    return [...mask, [...last].map((c, x) => (c === "1" && x % 2 === 0 && on(mask, x, mask.length - 2) ? "1" : "0")).join("")];
}

/** Flecks of light through a thick coat: a scatter of single cells well inside a shape, to paint in the highlight of the coat. */
export function flecks(mask: PixelMask): PixelMask {
    const inside = (x: number, y: number) => [-1, 0, 1].every((dy) => [-1, 0, 1].every((dx) => on(mask, x + dx, y + dy)));
    return mask.map((row, y) => [...row].map((_, x) => (inside(x, y) && (x + 2 * y) % 5 === 0 ? "1" : "0")).join(""));
}

import type { PixelMask } from "../../core/maskUtils";
import type { ObjectInfo } from "./objects";
import type { ObjectPart } from "./objectParts";
import type { ObjectRampId } from "./ramps";

/**
 * A small drawing board for masks that are made in code, such as a rug in four sizes and five patterns, or the same tree drawn in a dozen
 * species. Paint shapes (the board starts empty, and `off` erases), then read the rows with `mask()`. Everything is whole pixels, with nothing
 * random: the same code always draws the same picture.
 */
export class Board {
    private readonly cells: boolean[][];

    constructor(readonly width: number, readonly height: number) {
        this.cells = Array.from({ length: height }, () => Array<boolean>(width).fill(false));
    }

    /** One pixel. Anything off the board is ignored. */
    set(x: number, y: number, on = true): this {
        const px = Math.round(x);
        const py = Math.round(y);
        if (px >= 0 && py >= 0 && px < this.width && py < this.height) this.cells[py]![px] = on;
        return this;
    }

    get(x: number, y: number): boolean {
        return this.cells[y]?.[x] ?? false;
    }

    rect(x: number, y: number, w: number, h: number, on = true): this {
        for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) this.set(x + i, y + j, on);
        return this;
    }

    /** A rectangle with its four corner pixels taken off, so it reads as soft and not sharp. */
    soft(x: number, y: number, w: number, h: number, on = true): this {
        this.rect(x, y, w, h, on);
        for (const [cx, cy] of [[x, y], [x + w - 1, y], [x, y + h - 1], [x + w - 1, y + h - 1]] as const) this.set(cx, cy, !on);
        return this;
    }

    /** An oval filling the box (x, y, w, h). */
    oval(x: number, y: number, w: number, h: number, on = true): this {
        const rx = w / 2;
        const ry = h / 2;
        for (let j = 0; j < h; j += 1) {
            for (let i = 0; i < w; i += 1) {
                const dx = (i + 0.5 - rx) / rx;
                const dy = (j + 0.5 - ry) / ry;
                if (dx * dx + dy * dy <= 1.02) this.set(x + i, y + j, on);
            }
        }
        return this;
    }

    /** A filled polygon, sampled at pixel centres. */
    polygon(points: readonly (readonly [number, number])[], on = true): this {
        const ys = points.map((p) => p[1]);
        const top = Math.floor(Math.min(...ys));
        const bottom = Math.ceil(Math.max(...ys));
        for (let y = top; y <= bottom; y += 1) {
            const at = y + 0.5;
            const crossings: number[] = [];
            points.forEach((a, i) => {
                const b = points[(i + 1) % points.length]!;
                if ((a[1] <= at && b[1] > at) || (b[1] <= at && a[1] > at)) crossings.push(a[0] + ((at - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
            });
            crossings.sort((p, q) => p - q);
            for (let k = 0; k + 1 < crossings.length; k += 2) {
                for (let x = Math.round(crossings[k]!); x < Math.round(crossings[k + 1]!); x += 1) this.set(x, y, on);
            }
        }
        return this;
    }

    /** A line of pixels from one point to another, `thick` pixels wide. */
    line(x0: number, y0: number, x1: number, y1: number, thick = 1, on = true): this {
        const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1) * 2;
        for (let s = 0; s <= steps; s += 1) {
            const x = x0 + ((x1 - x0) * s) / steps;
            const y = y0 + ((y1 - y0) * s) / steps;
            if (thick <= 1) this.set(x, y, on);
            else this.disc(x, y, thick / 2, on);
        }
        return this;
    }

    /** A filled circle of radius `r` about a point. */
    disc(cx: number, cy: number, r: number, on = true): this {
        for (let j = Math.floor(cy - r - 1); j <= Math.ceil(cy + r + 1); j += 1) {
            for (let i = Math.floor(cx - r - 1); i <= Math.ceil(cx + r + 1); i += 1) {
                if ((i + 0.5 - cx - 0.5) ** 2 + (j + 0.5 - cy - 0.5) ** 2 <= r * r + 0.25) this.set(i, j, on);
            }
        }
        return this;
    }

    /** Only what is also in `other` stays. */
    clip(other: Board): this {
        for (let y = 0; y < this.height; y += 1) for (let x = 0; x < this.width; x += 1) if (!other.get(x, y)) this.cells[y]![x] = false;
        return this;
    }

    /** Takes off whatever is in `other`. */
    minus(other: Board): this {
        for (let y = 0; y < this.height; y += 1) for (let x = 0; x < this.width; x += 1) if (other.get(x, y)) this.cells[y]![x] = false;
        return this;
    }

    /** Adds everything that is in `other`. */
    plus(other: Board): this {
        for (let y = 0; y < this.height; y += 1) for (let x = 0; x < this.width; x += 1) if (other.get(x, y)) this.cells[y]![x] = true;
        return this;
    }

    copy(): Board {
        return new Board(this.width, this.height).plus(this);
    }

    mask(): PixelMask {
        return this.cells.map((row) => row.map((c) => (c ? "1" : "0")).join(""));
    }
}

/** An empty board. */
export const board = (w: number, h: number): Board => new Board(w, h);

/** A shaded part: auto-outlined and lit, in a ramp. */
export const solid = (b: Board, ramp: ObjectRampId, x: number, y: number): ObjectPart => ({ mask: b.mask(), ramp, x, y });

/** A flat detail laid over another part, in one tone of a ramp. */
export const flat = (b: Board, ramp: ObjectRampId, tone: "shadow" | "highlight", x: number, y: number): ObjectPart => ({ mask: b.mask(), ramp, tone, x, y });

/** Something that stands, 1×1 or bigger. `foot` is how many pixels at the bottom block movement. */
export const standing = (width: number, height: number, footprint: readonly string[], foot?: number): ObjectInfo => ({ width, height, layer: "standing", footprint, ...(foot ? { foot } : {}) });

/** Something that lies on the ground, under whoever walks over it. */
export const ground = (width: number, height: number): ObjectInfo => ({ width, height, layer: "ground", footprint: Array.from({ length: height }, () => ".".repeat(width)) });

/** A low thing, such as a pail or a stool: only its front few pixels block, so a walker can stand just behind it. */
export const LOW = 4;

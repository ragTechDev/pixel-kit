import type { Raster } from "../core/compose";
import { iconRamps } from "./ramps";

export interface LeafOptions {
    /** The size of the picture it is drawn on, in pixels. */
    readonly width: number;
    readonly height: number;
    /** Where the leaf starts, in pixels from the top-left corner of the picture. */
    readonly x: number;
    readonly y: number;
    /** Degrees anticlockwise from pointing right. */
    readonly angle: number;
    /** How long it is, and how wide it is at its widest, in pixels (half-width: the lens is twice `half` across). */
    readonly length: number;
    readonly half: number;
}

/**
 * One olive leaf as a long pointed lens, drawn at the pixel size of the icons, outlined and shaded in the `olive_leaf` icon's colours: light along
 * the upper side and shade below, with a speckle of highlight. Turning the `olive_leaf` icon itself leaves ragged edges, so a leaf at any angle is
 * made here instead. Several, set with `stampRasters`, make a sprig.
 */
export function buildLeaf({ width, height, x, y, angle: degrees, length, half }: LeafOptions): Raster {
    const ramp = iconRamps.olive_leaf;
    const colors = ["", ramp.outline, ramp.highlight, ramp.shadow, ramp.base];
    const px = new Uint8Array(width * height);
    const angle = (degrees * Math.PI) / 180;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const inside = new Set<number>();
    for (let py = 0; py < height; py += 1) {
        for (let pxl = 0; pxl < width; pxl += 1) {
            const dx = pxl + 0.5 - x;
            const dy = py + 0.5 - y;
            const along = dx * cos - dy * sin;
            const across = Math.abs(dx * sin + dy * cos);
            if (along < 0 || along > length) continue;
            // A lens: widest a third of the way along, pointed at both ends.
            if (across <= half * Math.sin(Math.PI * Math.pow(along / length, 0.8))) inside.add(py * width + pxl);
        }
    }
    for (const at of inside) {
        const pxl = at % width;
        const py = Math.floor(at / width);
        const edge = [at - 1, at + 1, at - width, at + width].some((n) => !inside.has(n) || n < 0 || n >= width * height);
        px[at] = edge ? 1 : (pxl + py) % 5 === 0 ? 2 : py > y + (pxl - x) * -Math.tan(angle) ? 3 : 4;
    }
    return { width, height, colors, px };
}

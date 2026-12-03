import type { Raster } from "./compose";

/** A picture set at a pixel position (its top-left corner) on a bigger one. */
export interface Stamp {
    readonly raster: Raster;
    readonly x: number;
    readonly y: number;
}

/**
 * Sets pictures on one new `width` by `height` picture, the later over the earlier. Only painted pixels are copied, so what is under shows
 * through; anything off the edge is cut. The colours are gathered into one list.
 */
export function stampRasters(width: number, height: number, stamps: readonly Stamp[]): Raster {
    const colors: string[] = [""];
    const px = new Uint8Array(width * height);
    for (const { raster, x, y } of stamps) {
        const slot = raster.colors.map((color) => {
            if (!color) return 0;
            const at = colors.indexOf(color);
            return at >= 0 ? at : colors.push(color) - 1;
        });
        for (let ry = 0; ry < raster.height; ry += 1) {
            for (let rx = 0; rx < raster.width; rx += 1) {
                const index = raster.px[ry * raster.width + rx]!;
                const tx = rx + x;
                const ty = ry + y;
                if (!index || tx < 0 || ty < 0 || tx >= width || ty >= height) continue;
                px[ty * width + tx] = slot[index]!;
            }
        }
    }
    return { width, height, colors, px };
}

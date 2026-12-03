import type { Raster } from "./compose";

/** The painted part of a picture: its empty edges cut away. A picture with nothing painted comes back as it was. */
export function trimRaster(raster: Raster): Raster {
    let x0 = raster.width;
    let x1 = -1;
    let y0 = raster.height;
    let y1 = -1;
    for (let y = 0; y < raster.height; y += 1) {
        for (let x = 0; x < raster.width; x += 1) {
            if (raster.px[y * raster.width + x] === 0) continue;
            x0 = Math.min(x0, x);
            x1 = Math.max(x1, x);
            y0 = Math.min(y0, y);
            y1 = Math.max(y1, y);
        }
    }
    if (x1 < 0) return raster;
    const width = x1 - x0 + 1;
    const height = y1 - y0 + 1;
    const px = new Uint8Array(width * height);
    for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) px[y * width + x] = raster.px[(y + y0) * raster.width + x + x0]!;
    return { ...raster, width, height, px };
}

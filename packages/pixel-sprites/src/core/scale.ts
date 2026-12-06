import type { Raster } from "./compose";

/** A picture drawn `factor` times as large (a whole number, 1 or more), each pixel a square block, so it stays crisp. A bad factor leaves it as it was. */
export function scaleRaster(raster: Raster, factor: number): Raster {
    const f = Math.floor(factor);
    if (!(f >= 2)) return raster;
    const width = raster.width * f;
    const height = raster.height * f;
    const px = new Uint8Array(width * height);
    for (let y = 0; y < height; y += 1)
        for (let x = 0; x < width; x += 1) px[y * width + x] = raster.px[Math.floor(y / f) * raster.width + Math.floor(x / f)]!;
    return { ...raster, width, height, px };
}

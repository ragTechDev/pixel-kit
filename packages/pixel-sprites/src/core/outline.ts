import type { Raster } from "./compose";
import { parseHex } from "./customColor";

/**
 * A picture with a halo round what is painted: every empty pixel within `reach` pixels (a square, so the corners are filled too) of a painted
 * one takes `color` (a hex colour such as `"#fffaf0"`; anything else leaves the halo out and the picture only padded). The picture grows by
 * `reach` on every side so the halo is not cut off. For a mark that has to be read on any ground, like a question mark over a head.
 */
export function outlineRaster(raster: Raster, color: string, reach = 1): Raster {
    const r = Math.max(0, Math.floor(reach));
    const width = raster.width + 2 * r;
    const height = raster.height + 2 * r;
    const hex = parseHex(color);
    const halo = hex ? raster.colors.length : 0;
    const px = new Uint8Array(width * height);
    for (let y = 0; y < raster.height; y += 1)
        for (let x = 0; x < raster.width; x += 1) px[(y + r) * width + x + r] = raster.px[y * raster.width + x]!;
    if (hex && r > 0) {
        for (let y = 0; y < height; y += 1) {
            for (let x = 0; x < width; x += 1) {
                if (px[y * width + x] !== 0) continue;
                near: for (let dy = -r; dy <= r; dy += 1) {
                    for (let dx = -r; dx <= r; dx += 1) {
                        const ox = x + dx - r;
                        const oy = y + dy - r;
                        if (ox < 0 || oy < 0 || ox >= raster.width || oy >= raster.height) continue;
                        if (raster.px[oy * raster.width + ox] !== 0) {
                            px[y * width + x] = halo;
                            break near;
                        }
                    }
                }
            }
        }
    }
    return { ...raster, width, height, colors: hex ? [...raster.colors, hex] : raster.colors, px };
}

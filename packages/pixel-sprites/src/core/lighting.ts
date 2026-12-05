import { getLight, shadeDirectionOf, type ShadeDirection } from "./light";
import {
    forEachFilledPixel,
    fromPointKey,
    isFilled,
    toPointKey,
    type PixelMask
} from "./maskUtils";

const CARDINAL_DIRECTIONS = [
    { x: 0, y: -1 },
    { x: 1, y: 0 },
    { x: 0, y: 1 },
    { x: -1, y: 0 }
];

export function computeOutlinePixels(mask: PixelMask): Set<string> {
    const outline = new Set<string>();

    forEachFilledPixel(mask, ({ x, y }) => {
        for (const direction of CARDINAL_DIRECTIONS) {
            const nx = x + direction.x;
            const ny = y + direction.y;

            if (!isFilled(mask, nx, ny)) {
                outline.add(toPointKey(nx, ny));
            }
        }
    });

    return outline;
}

/** The steps toward the light, one for each axis it leans on: a light from the top left leans on up and on left, one from the top on up only. */
const towards = (dir: ShadeDirection) => [...(dir.x ? [{ x: dir.x, y: 0 }] : []), ...(dir.y ? [{ x: 0, y: dir.y }] : [])];

/** Pixels on an edge facing away from the light, with something lit-side of them: the shade. */
export function computeShadowPixels(mask: PixelMask, dir: ShadeDirection = shadeDirectionOf(getLight())): Set<string> {
    const shadow = new Set<string>();
    const toward = towards(dir);

    forEachFilledPixel(mask, ({ x, y }) => {
        const lit = toward.some((d) => isFilled(mask, x + d.x, y + d.y));
        const away = toward.some((d) => !isFilled(mask, x - d.x, y - d.y));

        if (lit && away) {
            shadow.add(toPointKey(x, y));
        }
    });

    return shadow;
}

/** Pixels on an edge facing the light: the highlight. */
export function computeHighlightPixels(mask: PixelMask, dir: ShadeDirection = shadeDirectionOf(getLight())): Set<string> {
    const highlight = new Set<string>();
    const toward = towards(dir);

    forEachFilledPixel(mask, ({ x, y }) => {
        if (toward.some((d) => !isFilled(mask, x + d.x, y + d.y))) {
            highlight.add(toPointKey(x, y));
        }
    });

    return highlight;
}

export function toPoints(pointKeys: Set<string>): Array<{ x: number; y: number }> {
    return Array.from(pointKeys).map(fromPointKey);
}

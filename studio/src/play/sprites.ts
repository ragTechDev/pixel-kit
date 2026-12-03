import { avatarKey, buildAvatar, buildIcon, buildObject, toVariant, type AvatarConfig, type AvatarFrame, type IconColor, type IconId, type LegPose, type ObjectId, type Raster } from "@ragtechdev/pixel-sprites";
import type { Direction } from "@ragtechdev/pixel-engine";

const orientation = { up: "back", down: "front", left: "left", right: "right" } as const;

const cache = new Map<string, Raster>();

/** The avatar for a look, a facing, a leg pose and, if it has one, what its face is doing (a blink, a chew, a doze). Built once, then reused. */
export function avatarFrame(look: AvatarConfig, facing: Direction, legPose: LegPose = "neutral", face: AvatarFrame = {}): Raster {
    const config: AvatarConfig = { ...look, headOrientation: orientation[facing], legPose, ...face };
    const key = avatarKey(config);
    let raster = cache.get(key);
    if (!raster) {
        raster = buildAvatar(config);
        cache.set(key, raster);
    }
    return raster;
}

/** A picture with the empty margin cut off, and where the cut left it, so it can be placed by what is visible. */
export interface Trimmed {
    readonly raster: Raster;
    /** The visible part's size, and how far it starts from the top-left of `raster`. */
    readonly width: number;
    readonly height: number;
    readonly left: number;
    readonly top: number;
}

function trim(raster: Raster): Trimmed {
    let left = raster.width;
    let top = raster.height;
    let right = -1;
    let bottom = -1;
    for (let y = 0; y < raster.height; y += 1) {
        for (let x = 0; x < raster.width; x += 1) {
            if (!raster.px[y * raster.width + x]) continue;
            left = Math.min(left, x);
            right = Math.max(right, x);
            top = Math.min(top, y);
            bottom = Math.max(bottom, y);
        }
    }
    return { raster, width: right - left + 1, height: bottom - top + 1, left, top };
}

const trimmed = new Map<string, Trimmed>();

const memo = (key: string, make: () => Raster) => {
    let found = trimmed.get(key);
    if (!found) {
        found = trim(make());
        trimmed.set(key, found);
    }
    return found;
};

/**
 * What an id builds. `serve_<dish>` is the demo's own: a plate with a dish drawn over it, put together here because the kit keeps the plate and the
 * food as separate items.
 */
const built = (id: ObjectId, theme?: string) => {
    if (!String(id).startsWith("serve_")) return buildObject(id, theme);
    const plate = buildObject("plate", theme);
    const food = buildObject(String(id).slice(6) as ObjectId, theme);
    const offset = plate.colors.length;
    return { ...plate, colors: [...plate.colors, ...food.colors.slice(1)], px: plate.px.map((p, n) => (food.px[n] ? food.px[n] + offset - 1 : p)) };
};

export const trimmedObject = (id: ObjectId, theme?: string): Trimmed => memo(`object:${id}:${theme ?? ""}`, () => built(id, theme));

/** An icon, trimmed, at a smaller size than it is made at (or at the size it is made, 20, which keeps a coin round), for popups over a character. */
export const trimmedIcon = (id: IconId, color?: IconColor, size: 8 | 16 | 20 = 16): Trimmed => memo(`icon:${id}:${color ?? ""}:${size}`, () => (size === 20 ? buildIcon(id, { color }) : toVariant(buildIcon(id, { color }), { size })));

/** A plate with a bite out of it: the dish loses a round piece of its upper right, and the plate is left as it was. */
export const bittenObject = (id: ObjectId, theme?: string): Trimmed =>
    memo(`bitten:${id}:${theme ?? ""}`, () => {
        const whole = built(id, theme);
        const px = whole.px.slice();
        for (let y = 0; y < whole.height; y += 1) {
            for (let x = 0; x < whole.width; x += 1) {
                // Only food above the plate's rim, so the plate itself is whole.
                if (y < 11 && (x - 11) ** 2 + (y - 7) ** 2 <= 11) px[y * whole.width + x] = 0;
            }
        }
        return { ...whole, px };
    });

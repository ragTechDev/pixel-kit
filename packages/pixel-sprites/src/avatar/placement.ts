import { shadeMap } from "../core/light";
import { buildAvatar, avatarHands, avatarSeat, type AvatarConfig } from "./buildAvatar";
import { castShadow } from "../core/shadow";
import type { Light } from "../core/light";
import type { Raster } from "../core/compose";
import type { LegPose } from "./legPoses";
import { TILE_SIZE } from "../world/size";

/** The way a character faces on a map, as the four directions a walker moves in. */
export type Facing = "up" | "down" | "left" | "right";

const ORIENTATION = { up: "back", down: "front", left: "left", right: "right" } as const;

/** Where a character's picture goes: the picture, and its top-left corner in pixels from the top-left corner of the tile the character is on. */
export interface Placement {
    readonly raster: Raster;
    readonly x: number;
    readonly y: number;
}

/** A point in pixels. */
interface Point {
    readonly x: number;
    readonly y: number;
}

const frames = shadeMap<string, Raster>();
/** The avatar for one way of facing and one frame of the walk, built once. */
export function avatarFrame(config: AvatarConfig, facing: Facing, legPose: LegPose = "neutral"): Raster {
    const key = `${JSON.stringify(config)}:${facing}:${legPose}`;
    let raster = frames.get(key);
    if (!raster) frames.set(key, (raster = buildAvatar({ ...config, headOrientation: ORIENTATION[facing], legPose })));
    return raster;
}

const standing = (config: AvatarConfig): boolean => (config.bodyPose ?? "stand") === "stand";

/** The first painted column of a picture's last row (its feet), to line two pictures of one body up. */
const feetColumn = (r: Raster): number => {
    const row = (r.height - 1) * r.width;
    for (let x = 0; x < r.width; x += 1) if (r.px[row + x]) return x;
    return 0;
};

/** Where the picture's top-left corner goes: standing, the feet are at the foot of the tile; sitting or lying, the point they rest on is at `rest`. */
function corner(config: AvatarConfig, facing: Facing, raster: Raster, rest?: Point): Point {
    // Standing, `rest` only nudges the picture (a sister lying in bed, seen from above, is drawn upright).
    if (standing(config)) return { x: Math.floor((TILE_SIZE - raster.width) / 2) + (rest?.x ?? 0), y: -8 + (rest?.y ?? 0) };
    const at = rest ?? { x: 8, y: 14 };
    const seat = avatarSeat({ ...config, headOrientation: ORIENTATION[facing] });
    return { x: at.x - Math.round(seat.x), y: at.y - Math.round(seat.y) };
}

/**
 * Where to draw a character on a tile: the picture for the way they face and the frame of their walk, and the offset of its top-left corner from
 * the tile's. Standing, the feet are at the foot of the tile, 8 pixels below the middle, and the picture is centred; an emote makes the picture taller
 * and wider, so it is shifted to leave the body where it is without one. Sitting or lying, the point they rest on (`rest`, from the tile's corner;
 * by default the middle of the tile near its foot) is set on the surface. Draw `raster` at the tile's corner plus `x` and `y`.
 */
export function placeAvatar(config: AvatarConfig, facing: Facing, legPose: LegPose = "neutral", rest?: Point): Placement {
    const raster = avatarFrame(config, facing, legPose);
    const at = corner(config, facing, raster, rest);
    if (!standing(config) || !config.emote || config.emote === "none") return { raster, x: at.x, y: at.y };
    const base = avatarFrame({ ...config, emote: "none" }, facing, legPose);
    const baseLeft = Math.floor((TILE_SIZE - base.width) / 2) + feetColumn(base);
    const left = Math.floor((TILE_SIZE - raster.width) / 2) + feetColumn(raster);
    return { raster, x: at.x - (left - baseLeft), y: at.y - (raster.height - base.height) };
}

/**
 * Where a character's hands are, as an offset from the tile's top-left corner: the middle of the hands (or the one hand in use), for holding a cup, a
 * newspaper or a kettle. A pose with no hands (walking) gives the middle of the picture.
 */
export function avatarHandPoint(config: AvatarConfig, facing: Facing, rest?: Point): Point {
    // An emote makes the picture taller, so the hands are found without it, in the picture the body is drawn from.
    const plain = { ...config, emote: "none" as const };
    const raster = avatarFrame(plain, facing);
    const hands = Object.values(avatarHands({ ...plain, headOrientation: ORIENTATION[facing] }));
    const x = hands.length ? hands.reduce((n, h) => n + h.x, 0) / hands.length : raster.width / 2;
    const y = hands.length ? hands.reduce((n, h) => n + h.y, 0) / hands.length : raster.height / 2;
    const at = corner(plain, facing, raster, rest);
    return { x: at.x + Math.round(x), y: at.y + Math.round(y) };
}

/**
 * A character's head and the top of the body, facing us, for a portrait beside their words. `rows` is how many rows of the picture show: 18 by
 * default (down to the chest), and a child, who is small, shows her head and the top of her body, the first 80% of the picture.
 */
export function avatarPortrait(config: AvatarConfig, rows?: number): Raster {
    const full = avatarFrame(config, "down", "neutral");
    const shown = Math.min(full.height, rows ?? (config.growthStage === "child" ? Math.round(full.height * 0.8) : 18));
    return { ...full, height: shown, px: full.px.slice(0, shown * full.width) };
}

/**
 * The ground shadow of a character at a light, as a one-colour picture and its top-left corner in pixels from the top-left corner of the
 * tile they are on (like `placeAvatar`). It falls from their feet and is as long as they are tall, so it follows the light; an emote's
 * mark does not cast one. Draw it with `SHADOW_ALPHA` before the character.
 */
export function avatarShadow(config: AvatarConfig, facing: Facing, light: Light, legPose: LegPose = "neutral", rest?: Point): Placement | undefined {
    const plain = { ...config, emote: "none" as const };
    const at = placeAvatar(plain, facing, legPose, rest);
    const shadow = castShadow(at.raster, { light });
    return shadow ? { raster: shadow.raster, x: at.x + shadow.x, y: at.y + shadow.y } : undefined;
}

/**
 * A light, as the direction it comes from and how high it stands. Compass-style on a map with north at the top: azimuth 0 is a light in the
 * north (top of the picture), 90 in the east (right), 180 in the south (bottom) and 270 in the west. Elevation is in degrees above the
 * horizon: low gives long shadows, 90 is straight overhead and gives none. A sun is a light that moves.
 */
export interface Light {
    /** Degrees, 0 up to but not including 360: where the light comes from. */
    readonly azimuth: number;
    /** Degrees above the horizon, from `MIN_ELEVATION` to 90. */
    readonly elevation: number;
}

/** The light the art is drawn in: from the top left, at 45 degrees. A shadow falls to the bottom right. */
export const DEFAULT_LIGHT: Light = { azimuth: 315, elevation: 45 };

/** The lowest a light is allowed to stand, so a shadow is long but never goes on for ever. */
export const MIN_ELEVATION = 6;

/** The light with its azimuth wrapped into 0 to 360 and its elevation kept between `MIN_ELEVATION` and 90. */
export function normalizeLight(light: Light): Light {
    const azimuth = ((light.azimuth % 360) + 360) % 360;
    const elevation = Math.max(MIN_ELEVATION, Math.min(90, light.elevation));
    return { azimuth: Number.isFinite(azimuth) ? azimuth : DEFAULT_LIGHT.azimuth, elevation: Number.isFinite(elevation) ? elevation : DEFAULT_LIGHT.elevation };
}

export interface SunOptions {
    /** The hour the sun rises and sets. Defaults 6 and 18. */
    readonly sunrise?: number;
    readonly sunset?: number;
    /** How high the sun stands at midday, in degrees. Default 65. */
    readonly noonElevation?: number;
}

/**
 * The sun at an hour of the day (0 to 24, fractions for minutes): low in the east at sunrise, highest and due south at midday, low in the
 * west at sunset. Before sunrise and after sunset it stays at the horizon, where it is lowest. Northern hemisphere; for the southern,
 * add 180 to the azimuth.
 */
export function sunLight(hour: number, options: SunOptions = {}): Light {
    const { sunrise = 6, sunset = 18, noonElevation = 65 } = options;
    const t = Math.max(0, Math.min(1, (hour - sunrise) / (sunset - sunrise)));
    return normalizeLight({ azimuth: 90 + 180 * t, elevation: noonElevation * Math.sin(Math.PI * t) });
}

/**
 * Where a shadow falls: the offset on the ground, in pixels, of the top of something `height` pixels tall from its foot. It points away from
 * the light and is `height / tan(elevation)` long up to the height itself (a light at 45 degrees or higher is exact), then eases towards
 * `maxLength` times the height (default 2) as the light sinks, so a low sun gives long shadows that never run on like stripes.
 */
export function shadowVector(light: Light, height: number, maxLength = 2): { x: number; y: number } {
    const { azimuth, elevation } = normalizeLight(light);
    const cot = 1 / Math.tan((elevation * Math.PI) / 180);
    const reach = cot <= 1 || maxLength <= 1 ? Math.min(cot, Math.max(maxLength, 0)) : 1 + (maxLength - 1) * Math.tanh((cot - 1) / (maxLength - 1));
    const length = height * reach;
    const a = (azimuth * Math.PI) / 180;
    return { x: -Math.sin(a) * length, y: Math.cos(a) * length };
}

/** The light snapped to whole steps (default 15 degrees of azimuth and 5 of elevation), so a moving sun reuses the pictures it has already made. */
export function quantizeLight(light: Light, azimuthStep = 15, elevationStep = 5): Light {
    const { azimuth, elevation } = normalizeLight(light);
    return normalizeLight({ azimuth: Math.round(azimuth / azimuthStep) * azimuthStep, elevation: Math.round(elevation / elevationStep) * elevationStep });
}

/** A short text that names a light, for cache keys. */
export const lightKey = (light: Light): string => `${Math.round(light.azimuth * 10) / 10}/${Math.round(light.elevation * 10) / 10}`;

// ---- The light the art is shaded by -------------------------------------------------------------------------------------------------

/** One of the eight ways a light can come from, as a step toward it: x is -1 (west), 0 or 1 (east); y is -1 (north, up the picture), 0 or 1. */
export interface ShadeDirection {
    readonly x: -1 | 0 | 1;
    readonly y: -1 | 0 | 1;
}

const OCTANTS: readonly ShadeDirection[] = [
    { x: 0, y: -1 },
    { x: 1, y: -1 },
    { x: 1, y: 0 },
    { x: 1, y: 1 },
    { x: 0, y: 1 },
    { x: -1, y: 1 },
    { x: -1, y: 0 },
    { x: -1, y: -1 }
];

/** Which of eight directions a light comes from, nearest by azimuth: the sides of a picture that face it are lit, those that face away are in shade. */
export const shadeDirectionOf = (light: Light): ShadeDirection => OCTANTS[Math.round(normalizeLight(light).azimuth / 45) % 8];

let active: Light = DEFAULT_LIGHT;
let activeKey = "7";
const listeners = new Set<() => void>();

/** The light that new pictures are shaded by (`DEFAULT_LIGHT` until `setLight`). */
export const getLight = (): Light => active;

/** A short text for the way pictures are shaded now: part of every cache key that holds a shaded picture. */
export const shadeKey = (): string => activeKey;

/**
 * Sets the light that avatars, objects, buildings, tents, icons and animals are shaded by. Shading is drawn into the pictures, so it
 * snaps to the nearest of eight directions: the highlight goes to the edges facing the light and the shade to the edges facing away.
 * When that direction changes, everything that was shaded in the old light is forgotten and made again the next time it is asked for
 * (the pictures you already hold keep their shading). Call it when the sun has moved to a new octant, not every frame; shadows
 * (`castShadow`) follow the light smoothly and need no call. The default is the top left the art was drawn in.
 */
export function setLight(light: Light): void {
    const next = normalizeLight(light);
    const key = String(OCTANTS.indexOf(shadeDirectionOf(next)));
    active = next;
    if (key === activeKey) return;
    activeKey = key;
    for (const forget of listeners) forget();
}

/** For modules that keep pictures made from shaded masks: `forget` is called whenever the shading direction changes. */
export function onShadeChange(forget: () => void): void {
    listeners.add(forget);
}

/** A `Map` that empties itself when the shading direction changes. */
export function shadeMap<K, V>(): Map<K, V> {
    const map = new Map<K, V>();
    onShadeChange(() => map.clear());
    return map;
}

/** A `WeakMap` (the part of its interface a cache uses) that empties itself when the shading direction changes. */
export function shadeWeakMap<K extends WeakKey, V>(): Pick<WeakMap<K, V>, "get" | "set" | "has"> {
    let map = new WeakMap<K, V>();
    onShadeChange(() => {
        map = new WeakMap<K, V>();
    });
    return { get: (key) => map.get(key), set: (key, value) => (map.set(key, value), undefined as never), has: (key) => map.has(key) };
}

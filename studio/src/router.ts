import { useSyncExternalStore } from "react";
import { colorDepths, objectDamage, objectParams, resolveParams, families, familyIds, type ObjectParams, produceLimits, paletteNames, treeBearings, treeCrops, treeStages, variantSizes, type ColorDepth, type FruitTreeOptions, type ObjectDamage, type PalettePreset, type VariantOptions, type VariantSize } from "@ragtechdev/pixel-sprites";
import { colorRamps, defaultTileTheme, parseHex, tileColorGroups, tileThemes, type ColorName, type HexColor, type TileColorGroup, type TileColors, type TileTheme } from "@ragtechdev/pixel-sprites";

export interface Route {
    /** Path segments, e.g. ["icons", "heart"]. */
    path: string[];
    query: URLSearchParams;
}

function parse(hash: string): Route {
    const [rawPath, rawQuery = ""] = hash.replace(/^#\/?/, "").split("?");
    return { path: rawPath.split("/").filter(Boolean).map(decodeURIComponent), query: new URLSearchParams(rawQuery) };
}

let current = typeof location === "undefined" ? "" : location.hash;
let route = parse(current);

function subscribe(onChange: () => void) {
    const listener = () => {
        current = location.hash;
        route = parse(current);
        onChange();
    };
    window.addEventListener("hashchange", listener);
    return () => window.removeEventListener("hashchange", listener);
}

export function useRoute(): Route {
    return useSyncExternalStore(subscribe, () => route, () => route);
}

/** The view options that stay in the address, so a link shares what you were looking at. */
export const tileGroupNames = Object.keys(tileColorGroups) as TileColorGroup[];
/** Each parameter of an object that comes in more than one form has its own key (`p-size`), so a link keeps the form that was picked. */
export const paramNames = [...new Set(Object.values(objectParams).flatMap((p) => Object.keys(p)))];
/** The keys of a generated world in the address: its name, kind and size. They mean something only on the Worlds page. */
export const worldKeys = ["world", "kind", "span"] as const;

// `world`, `kind` and `span` are kept only on the Worlds page (see `href`); a page that wants a parameter of its own with one of those names needs a different key.
const KEPT = [...paramNames.map((n) => `p-${n}`), "size", "bits", "palette", "theme", "idle", "color", "damage", ...worldKeys, "stage", "bearing", "crop", "count", ...tileGroupNames.map((g) => `tile-${g}`)] as const;

export function href(path: string[], from: Route, extra: Record<string, string | undefined> = {}): string {
    const query = new URLSearchParams();
    for (const key of KEPT) {
        // A world's name, kind and size mean something only on the Worlds page.
        if ((worldKeys as readonly string[]).includes(key) && path[0] !== "worlds") continue;
        const value = key in extra ? extra[key] : from.query.get(key);
        if (value) query.set(key, value);
    }
    const q = query.toString();
    return `#/${path.map(encodeURIComponent).join("/")}${q ? `?${q}` : ""}`;
}

export function setQuery(from: Route, extra: Record<string, string | undefined>) {
    location.hash = href(from.path, from, extra);
}

export function variantOf(from: Route): VariantOptions {
    const size = Number(from.query.get("size"));
    const bits = Number(from.query.get("bits"));
    return {
        size: (variantSizes as readonly number[]).includes(size) ? (size as VariantSize) : undefined,
        bits: (colorDepths as readonly number[]).includes(bits) ? (bits as ColorDepth) : undefined,
        palette: (paletteNames as readonly string[]).includes(from.query.get("palette") ?? "") ? (from.query.get("palette") as PalettePreset) : undefined
    };
}

export function themeOf(from: Route): TileTheme {
    const theme = from.query.get("theme");
    return (tileThemes as readonly string[]).includes(theme ?? "") ? (theme as TileTheme) : defaultTileTheme;
}

/** The war damage picked for the selected objects: `half` or `ruin`, or none. */
export function damageOf(from: Route): Exclude<ObjectDamage, "none"> | undefined {
    const damage = from.query.get("damage") ?? "";
    return damage !== "none" && (objectDamage as readonly string[]).includes(damage) ? (damage as Exclude<ObjectDamage, "none">) : undefined;
}

/** What the fruit tree is drawn as: its stage, what it bears and its crop. Anything else is the default. */
const fruitLimit = produceLimits.fruit_tree ?? 8;

export function growOf(from: Route): Required<FruitTreeOptions> {
    const pick = <T extends string>(key: string, list: readonly T[], fallback: T): T => list.find((v) => v === from.query.get(key)) ?? fallback;
    const count = Number(from.query.get("count"));
    return { stage: pick("stage", treeStages, "mature"), bearing: pick("bearing", treeBearings, "none"), crop: pick("crop", treeCrops, "apple"), count: from.query.get("count") !== null && Number.isInteger(count) && count >= 0 ? Math.min(count, fruitLimit) : fruitLimit };
}

/** How many pieces a pile or heap shows (`?count=`), from 1 up to the most it holds, which is the default. */
export function piecesOf(from: Route, most: number): number {
    const count = Number(from.query.get("count"));
    return from.query.get("count") !== null && Number.isInteger(count) && count >= 1 ? Math.min(count, most) : most;
}

export function idleOf(from: Route): boolean {
    return from.query.get("idle") === "1";
}

/** The colour picked for the selected item: one of the library's common colours or a hex colour. */
export function colorOf(from: Route): ColorName | HexColor | undefined {
    const color = from.query.get("color") ?? "";
    return Object.prototype.hasOwnProperty.call(colorRamps, color) ? (color as ColorName) : parseHex(color);
}

/** The custom tile colours picked for the grid or the world. */
export function tileColorsOf(from: Route): TileColors | undefined {
    const colors: TileColors = {};
    for (const group of tileGroupNames) {
        const hex = parseHex(from.query.get(`tile-${group}`));
        if (hex) colors[group] = hex;
    }
    return Object.keys(colors).length ? colors : undefined;
}

/** The form picked for an object that has parameters (`?p-size=large`): every parameter has a valid value, the default when the address does not name one. */
export function paramsOf(from: Route, id: string): ObjectParams | undefined {
    if (!(familyIds as readonly string[]).includes(id)) return undefined;
    const given = Object.fromEntries(Object.keys(objectParams[id as keyof typeof objectParams]).map((n) => [n, from.query.get(`p-${n}`) ?? ""]));
    return resolveParams(families[id as keyof typeof families], given);
}

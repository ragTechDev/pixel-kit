// Tile colours. Tile art only refers to colours by name, never by value, so the
// whole tile world can be recoloured by choosing another fixed palette.
import { parseHex, rampFromHex, type HexColor } from "../../core/customColor";

const summerColors = {
    roadBase: "#726962",
    roadCurb: "#8A7D78",
    roadLine: "#FFFFFF",
    pavementBase: "#E9BFA7",
    pavementShade: "#C4A090",
    pavementLight: "#F5D0BA",
    pavementGrout: "#D4C4B4",
    brickBase: "#6B4548",
    brickMortar: "#3E2830",
    brickLight: "#8C6870",
    grass: "#8FB36A",
    grassShade: "#6E9450",
    grassLight: "#A8C682",
    water: "#6FA3C7",
    waterLight: "#A9D0E6",
    waterShade: "#4F7FA6",
    wall: "#C9BFB0",
    wallShade: "#A09585",
    wallFoundation: "#7C7364",
    floor: "#D8C8A8",
    floorLine: "#BFAE8C",
    path: "#D1B48A",
    pathShade: "#B8996D",
    pathLight: "#E3CBA5",
    sand: "#E8D6A8",
    sandShade: "#D3BE8C",
    sandLight: "#F4E8C6",
    roof: "#B0604A",
    roofShade: "#864637",
    roofLight: "#CC7E64",
    roofEdge: "#5E2F28",
    roofCast: "#A09585", // shadow an eave casts on the wall below it
    sky: "#BFDDEB",
    skyLight: "#D3E9F3",
    scorchBase: "#5A4F45",
    scorchShade: "#463D35",
    scorchLight: "#6E6256",
    crackLine: "#3A3430",
    rubbleBase: "#887F75",
    rubbleShade: "#45403A",
    rubbleLight: "#B0A79A",
    soilBase: "#7A5A3C",
    soilShade: "#5E432C",
    soilLight: "#97754F",
    seed: "#E6D29A",
    sprout: "#5FA83E",
    sproutLight: "#9BD26A",
    tatami: "#C8C48A",
    tatamiShade: "#AFAB72",
    tatamiLight: "#DAD7A2",
    tatamiBorder: "#4F6048", // the cloth border of a mat
    timber: "#B98B5A",
    timberShade: "#9A6F44",
    timberLight: "#CFA574",
    timberGap: "#6E4A2C",
    stone: "#9A9792",
    stoneShade: "#78756F",
    stoneLight: "#B5B2AB",
    stoneGap: "#55524D",
    paper: "#F1EEE0",
    paperShade: "#DDD8C4",
    lattice: "#6B4A32", // the dark wood frame of a shoji or fusuma
    fusuma: "#E6D9B4",
    fusumaShade: "#CFC196",
    fusumaInk: "#7F93A0"
} as const;

export type TileColor = keyof typeof summerColors;

/** Every colour name in a fixed order. A tile's pixels index into this list. */
export const tileColorNames = Object.keys(summerColors) as TileColor[];

type Palette = Readonly<Record<TileColor, string>>;

/**
 * Fixed palettes for the whole tile world, one per season. Summer is the default.
 * Only these can be chosen; tiles never accept arbitrary colours.
 */
export const tilePalettes = {
    spring: {
        ...summerColors,
        grass: "#A6CF72",
        grassShade: "#84B35A",
        grassLight: "#C6E49A",
        water: "#74B3D6",
        waterLight: "#B5DCEF",
        waterShade: "#5390B8",
        path: "#D6BC93",
        pathShade: "#BDA177",
        pathLight: "#E8D3B0",
        sky: "#CFE8F5",
        skyLight: "#E1F2FA"
    },
    summer: summerColors,
    autumn: {
        ...summerColors,
        grass: "#B59B47",
        grassShade: "#93803A",
        grassLight: "#D1BC66",
        water: "#6A9AA8",
        waterLight: "#A3C7CE",
        waterShade: "#4D7886",
        path: "#C49A64",
        pathShade: "#A87F4D",
        pathLight: "#DDB98A",
        roof: "#8E4B3A",
        roofShade: "#6B372B",
        roofLight: "#AD6650",
        sky: "#EAD7B9",
        skyLight: "#F3E6CF"
    },
    winter: {
        ...summerColors,
        grass: "#E4ECEF",
        grassShade: "#C3D1D8",
        grassLight: "#FFFFFF",
        water: "#8DB4CE",
        waterLight: "#C6DDEA",
        waterShade: "#6C94B0",
        path: "#D9D3C7",
        pathShade: "#B9B1A3",
        pathLight: "#EFEAE0",
        roof: "#D8DEE4",
        roofShade: "#AEB8C2",
        roofLight: "#FFFFFF",
        roofEdge: "#5F6B77",
        sky: "#D5DFE8",
        skyLight: "#E8EFF5",
        soilBase: "#6E6258",
        soilShade: "#52483F",
        soilLight: "#C9C6C0"
    },
    // Not a season: a city after a war. Everything is drained and sooty, the grass is dead, the water is murky and the sky is smoke.
    ash: {
        ...summerColors,
        roadBase: "#4F4B48",
        roadCurb: "#6B6560",
        roadLine: "#B9B2A0",
        pavementBase: "#8E8782",
        pavementShade: "#6F6965",
        pavementLight: "#A8A29C",
        pavementGrout: "#7A746F",
        brickBase: "#5A3D3F",
        brickMortar: "#2F2124",
        brickLight: "#74545A",
        grass: "#7C7A5E",
        grassShade: "#615F48",
        grassLight: "#9A9776",
        water: "#5E7480",
        waterLight: "#8EA1AA",
        waterShade: "#445761",
        wall: "#9A9288",
        wallShade: "#7A7268",
        wallFoundation: "#5B5449",
        floor: "#A89B84",
        floorLine: "#8A7E69",
        path: "#8A7A66",
        pathShade: "#6E604F",
        pathLight: "#A39280",
        // Beach sand stays pale and warm even in a ruined city: the one bright ground in it.
        sand: "#DCC99B",
        sandShade: "#C4AE82",
        sandLight: "#EBDDB5",
        roof: "#6A4A42",
        roofShade: "#4D342F",
        roofLight: "#86635A",
        roofEdge: "#2E1D1A",
        roofCast: "#7A7268",
        sky: "#A9A39A",
        skyLight: "#BDB7AE",
        scorchBase: "#4A423B",
        scorchShade: "#38322C",
        scorchLight: "#5C534A",
        crackLine: "#2B2623",
        rubbleBase: "#756E66",
        rubbleShade: "#38342F",
        rubbleLight: "#968E83",
        soilBase: "#4F463E",
        soilShade: "#3A332D",
        soilLight: "#665B50",
        seed: "#9C927A",
        sprout: "#6E7A4A",
        sproutLight: "#8E9A66",
        tatami: "#9A9672",
        tatamiShade: "#85825F",
        tatamiLight: "#B0AD88",
        tatamiBorder: "#3E4A3A",
        timber: "#8A6A48",
        timberShade: "#725538",
        timberLight: "#A0805C",
        timberGap: "#4F3622",
        stone: "#7C7974",
        stoneShade: "#5F5C58",
        stoneLight: "#96938D",
        stoneGap: "#403E3B",
        paper: "#CFCABA",
        paperShade: "#B8B3A1",
        lattice: "#4F392A",
        fusuma: "#BDB293",
        fusumaShade: "#A89C7E",
        fusumaInk: "#66737C"
    }
} as const satisfies Record<string, Palette>;

export type TileTheme = keyof typeof tilePalettes;

/** Every palette: the four seasons, and `ash`, a war-torn city. */
export const tileThemes = Object.keys(tilePalettes) as TileTheme[];

/** The four seasons, in the order they come round, for a game that changes the weather: `tileThemes` without `ash`. */
export const tileSeasons = ["spring", "summer", "autumn", "winter"] as const satisfies readonly TileTheme[];

/** The palette used when none is given. */
export const defaultTileTheme: TileTheme = "summer";

/** Unknown themes fall back to summer, like unknown avatar options. */
export function resolveTheme(theme: string | undefined): TileTheme {
    return theme !== undefined && Object.prototype.hasOwnProperty.call(tilePalettes, theme) ? (theme as TileTheme) : defaultTileTheme;
}

/** The tile colours you can change as a group: each takes one hex colour and shades the group's tones from it. */
export const tileColorGroups = {
    grass: ["grass", "grassShade", "grassLight"],
    water: ["water", "waterShade", "waterLight"],
    path: ["path", "pathShade", "pathLight"],
    roof: ["roof", "roofShade", "roofLight"],
    pavement: ["pavementBase", "pavementShade", "pavementLight"]
} as const satisfies Record<string, readonly [TileColor, TileColor, TileColor]>;

export type TileColorGroup = keyof typeof tileColorGroups;

/** Custom colours for some groups of a tile palette, such as `{ grass: "#5fae3c" }`. Anything that is not a group or a hex colour is ignored. */
export type TileColors = { [G in TileColorGroup]?: HexColor };

/** The valid custom colours as a stable string (empty when there are none): a cache key. */
export function tileColorsKey(colors: TileColors | undefined): string {
    if (!colors) return "";
    return (Object.keys(tileColorGroups) as TileColorGroup[])
        .flatMap((group) => {
            const hex = Object.prototype.hasOwnProperty.call(colors, group) ? parseHex(colors[group]) : undefined;
            return hex ? [`${group}=${hex}`] : [];
        })
        .join(",");
}

/** A palette with the custom colours applied. */
export function applyTileColors(palette: Palette, key: string): Palette {
    if (!key) return palette;
    const result: Record<string, string> = { ...palette };
    for (const entry of key.split(",")) {
        const [group, hex] = entry.split("=") as [TileColorGroup, HexColor];
        const { base, shadow, highlight } = rampFromHex(hex);
        const [baseName, shadeName, lightName] = tileColorGroups[group];
        result[baseName] = base;
        result[shadeName] = shadow;
        result[lightName] = highlight;
    }
    return result as Palette;
}

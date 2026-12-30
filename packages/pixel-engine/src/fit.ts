import type { Size } from "./camera";

/** About how tall the picture is in game pixels: ten tiles and a half. The zoom is chosen to come close to it, so the game looks the same size to the eye on a phone and on a big monitor. */
export const TARGET_HEIGHT = 168;

/**
 * How to fill a window like a PC game: a whole-number zoom (so every game pixel is the same size and square), and a picture of whatever size fills
 * the window at that zoom, so a wide window shows more of the world, not bars. The picture is rounded down so it never overflows: at most one zoomed
 * pixel less than the window is left over, on the right and the bottom. `target` is the height in game pixels to aim for.
 */
export function fitWindow(window: Size, target = TARGET_HEIGHT): { readonly scale: number; readonly view: Size } {
    const scale = Math.max(1, Math.round(window.height / target));
    return { scale, view: { width: Math.max(1, Math.floor(window.width / scale)), height: Math.max(1, Math.floor(window.height / scale)) } };
}

/** A touch screen as a page reads it: its size, either way round, and whether it is held sideways. Read `landscape` from the screen (its orientation), not from the window's shape, so an on-screen keyboard does not turn it. */
export interface TouchScreen {
    readonly screen: Size;
    readonly landscape: boolean;
}

/** The numbers of a touch fit. Every one has a default. */
export interface TouchFitOptions {
    /** The height in game pixels to aim for, as `fitWindow`. */
    readonly target?: number;
    /** A screen whose short side is under this, in CSS pixels, is a phone's: held sideways, it zooms further. 450 by default. */
    readonly shortScreen?: number;
    /** How many times its short side's zoom a short screen held sideways may take, never less than its upright zoom. 2 by default. */
    readonly shortZoom?: number;
    /** A window narrower or shorter than these shares of its screen as held is only part of it (split screen, a window on a touch laptop). 0.75 and 0.6 by default. */
    readonly partOfScreen?: { readonly width: number; readonly height: number };
    /** The least such a window shows, in tiles along its short and its long side. 6 and 13 by default. */
    readonly minTiles?: { readonly short: number; readonly long: number };
    /** A tile's size in game pixels. 16 by default. */
    readonly tile?: number;
}

/**
 * How to fill a window on a touch screen. The zoom is read from the screen, not the window, so a browser's toolbars showing and hiding never
 * change it: the zoom the screen has upright (`fitWindow` for its long side), so turning it keeps the same zoom and about the same area of the
 * world on a near-square screen or a tablet. A short screen held sideways (a phone) zooms up to `shortZoom` times its short side's zoom, never less
 * than upright, so it stays readable in so few rows (`short` says so, for a layout to follow). A window that is only part of its screen is
 * fitted as if it were the screen, and its zoom is kept low enough that it shows at least `minTiles`. The view is rounded down, as `fitWindow`'s.
 */
export function fitTouchScreen(
    window: Size,
    touch: TouchScreen,
    options: TouchFitOptions = {}
): { readonly scale: number; readonly view: Size; readonly short: boolean } {
    const target = options.target ?? TARGET_HEIGHT;
    const shortScreen = options.shortScreen ?? 450;
    const shortZoom = options.shortZoom ?? 2;
    const part = options.partOfScreen ?? { width: 0.75, height: 0.6 };
    const least = options.minTiles ?? { short: 6, long: 13 };
    const tile = options.tile ?? 16;
    const zoomFor = (height: number) => fitWindow({ width: height, height }, target).scale;
    const screenZoom = (screen: Size, landscape: boolean) => {
        const short = Math.min(screen.width, screen.height);
        const upright = zoomFor(Math.max(screen.width, screen.height));
        return landscape && short < shortScreen ? Math.max(upright, zoomFor(short) * shortZoom) : upright;
    };
    const { screen, landscape } = touch;
    const [across, down] = landscape
        ? [Math.max(screen.width, screen.height), Math.min(screen.width, screen.height)]
        : [Math.min(screen.width, screen.height), Math.max(screen.width, screen.height)];
    const partOf = window.width < across * part.width || window.height < down * part.height;
    let scale: number;
    if (!partOf) scale = screenZoom(screen, landscape);
    else {
        const most = Math.min(
            Math.floor(Math.min(window.width, window.height) / (least.short * tile)),
            Math.floor(Math.max(window.width, window.height) / (least.long * tile))
        );
        scale = Math.max(1, Math.min(screenZoom(window, window.width > window.height), most));
    }
    const short = !partOf && landscape && Math.min(screen.width, screen.height) < shortScreen;
    return { scale, view: { width: Math.max(1, Math.floor(window.width / scale)), height: Math.max(1, Math.floor(window.height / scale)) }, short };
}

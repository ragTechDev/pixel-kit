/** What a browser's visual viewport says: how tall the part of the page in view is, how far down the page it starts, and its pinch zoom. */
export interface ViewportLike {
    readonly height: number;
    readonly offsetTop: number;
    readonly scale?: number;
}

/** The part of the window a person can see: where it starts and how tall it is, in CSS pixels, and whether an on-screen keyboard covers the rest. */
export interface VisibleArea {
    readonly top: number;
    readonly height: number;
    readonly keyboard: boolean;
}

/** A stretch from top to bottom, in one coordinate space (the page's, as `getBoundingClientRect` gives). */
export interface Span {
    readonly top: number;
    readonly bottom: number;
}

/**
 * The part of a window an on-screen keyboard leaves: the visual viewport when there is one, the whole layout height when not. An on-screen
 * keyboard is open when the view is more than `threshold` pixels shorter than the layout (a browser's toolbars take less), and not while the page
 * is pinch-zoomed, which shrinks the view as well.
 */
export function visibleArea(layoutHeight: number, viewport?: ViewportLike, threshold = 120): VisibleArea {
    if (!viewport || !(viewport.height > 0)) return { top: 0, height: layoutHeight, keyboard: false };
    const zoomed = (viewport.scale ?? 1) > 1.01;
    const height = Math.min(viewport.height, layoutHeight);
    return { top: Math.max(0, viewport.offsetTop), height, keyboard: !zoomed && layoutHeight - height > threshold };
}

/**
 * Where to set a scroll container's `scrollTop` so that `target` shows inside `view` with `margin` pixels to spare. It does not move when the
 * target is already in view, so typing in a field never makes the page jump. A target taller than the view shows from its top.
 */
export function scrollToShow(view: Span, target: Span, scrollTop: number, margin = 0): number {
    const top = view.top + margin;
    const bottom = view.bottom - margin;
    if (target.top < top || target.bottom - target.top > bottom - top) return Math.max(0, scrollTop - (top - target.top));
    if (target.bottom > bottom) return scrollTop + (target.bottom - bottom);
    return scrollTop;
}

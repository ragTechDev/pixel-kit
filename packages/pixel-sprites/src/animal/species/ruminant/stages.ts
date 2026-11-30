import { mirrorMask, type PixelMask } from "../../../core/maskUtils";
import type { Ramp } from "../../../core/sprite";
import { animalInk } from "../../palette";
import { cowUdderMask } from "../../masks/ruminant/cow/udder.mask";
import { HORN, flat, shaded, swish } from "../helpers";
import type { AnimalGroup, AnimalPart, AnimalStage, AnimalView } from "../types";

/**
 * How each stage differs from an adult. The body (its shapes, legs and tail) is scaled `sx` across and `sy` up about the middle of its feet, so it stays on
 * the ground; the head is scaled by `head` about the neck, where it joins the body, so a calf's head is large for her body; and the horns and udder come
 * and go. An adult is as she is drawn, and a mother is her size, with an udder and the lines of a bulging belly.
 */
const shapes: Record<AnimalStage, { sx: number; sy: number; head: number; horns: boolean; udder: boolean }> = {
    calf: { sx: 0.62, sy: 0.62, head: 0.8, horns: false, udder: false },
    young: { sx: 0.82, sy: 0.82, head: 0.9, horns: true, udder: false },
    adult: { sx: 1, sy: 1, head: 1, horns: true, udder: false },
    mother: { sx: 1, sy: 1, head: 1, horns: true, udder: true }
};

const scaled = new WeakMap<PixelMask, Map<string, PixelMask>>();

/** A mask scaled to `sx` across and `sy` down, a pixel at least, taking each pixel from the nearest one of the original. */
export function scaleMask(mask: PixelMask, sx: number, sy: number): PixelMask {
    const key = `${sx}:${sy}`;
    let byKey = scaled.get(mask);
    if (!byKey) scaled.set(mask, (byKey = new Map()));
    const hit = byKey.get(key);
    if (hit) return hit;
    const width = mask[0].length;
    const w = Math.max(1, Math.round(width * sx));
    const h = Math.max(1, Math.round(mask.length * sy));
    const made = Array.from({ length: h }, (_, y) => {
        const row = mask[Math.min(mask.length - 1, Math.floor(((y + 0.5) * mask.length) / h))];
        return Array.from({ length: w }, (_, x) => row[Math.min(width - 1, Math.floor(((x + 0.5) * width) / w))]).join("");
    });
    byKey.set(key, made);
    return made;
}

/** Whether a part is a shape that grows with the animal (an outlined shape, a leg or a tail, or a big mask of spots) and not a small mark (an eye, a nostril, a tongue). */
const grows = (part: AnimalPart) => !part.tone || part.tone === "outline" || Math.max(part.mask[0].length, part.mask.length) >= 8;

const shades = new WeakMap<PixelMask, PixelMask>();
const sideShades = new WeakMap<PixelMask, PixelMask>();

/**
 * The line that shows a belly bulging, as a mask of the same size as the body: one thin smile that follows the curve of the underside of the body, low down, but
 * broken into three pieces with gaps between, as a drawn line is, so it looks natural and not like a ring: a short piece up each side and a longer one along the
 * underbelly (from the side, the pieces are placed where the head does not cover them). It underlines the belly, it is a line and not a patch, and it never reaches the outline.
 */
export function bellyShade(body: PixelMask, view: AnimalView = "back"): PixelMask {
    const key = view === "side" ? sideShades : shades;
    const hit = key.get(body);
    if (hit) return hit;
    const w = body[0].length;
    const h = body.length;
    const on = (x: number, y: number) => body[y]?.[x] === "1";
    const inside = (x: number, y: number) => on(x, y) && [-1, 0, 1].every((dy) => [-1, 0, 1].every((dx) => on(x + dx, y + dy)));
    // An ellipse the shape of the body's underside. The line is the lower half of one a little smaller, and a point on it is `angle` degrees round from straight
    // down (0) to the side (90).
    const [cx, cy, rx, ry] = [(w - 1) / 2, h * 0.55, w * 0.46, h * 0.4];
    const across = (rx + ry) / 2;
    const radius = 0.8;
    // The pieces, by how far round they go, in degrees from straight down, negative to the left and positive to the right: from the front and from behind
    // the underbelly in the middle and a side piece each way, with gaps between them. From the side the head covers the front of the belly down to a good way
    // below the neck, so the piece at the front is lower down, where it shows, and the pieces are not the same on both sides.
    const pieces: readonly [number, number][] =
        view === "side"
            ? [[-82, -46], [-18, 12], [30, 56]]
            : [[-22, 22], [-80, -44], [44, 80]];
    const rows = body.map((_, y) =>
        Array.from({ length: w }, (_, x) => {
            if (y <= cy || !inside(x, y)) return "0";
            const dx = (x - cx) / rx;
            const dy = (y - cy) / ry;
            if (Math.abs(Math.sqrt(dx * dx + dy * dy) - radius) * across > 0.7) return "0";
            const angle = (Math.atan2(dx, dy) * 180) / Math.PI;
            return pieces.some(([from, to]) => angle >= from && angle <= to) ? "1" : "0";
        }).join("")
    );
    key.set(body, rows);
    return rows;
}

/** The line the feet stand on, and where the head joins the body, in the pixels of an adult cow, for each view. */
const FEET = 22;
const anchors = (view: AnimalView) => ({ feet: { x: view === "side" ? 13 : 15, y: FEET }, neck: view === "side" ? { x: 20, y: 10 } : { x: 15, y: 8 } });

/**
 * A cow's groups at a stage of growth, from her groups as an adult. Each part is moved to where it goes and, if it is a shape, scaled; the small marks keep their
 * size and are moved by their middle.
 */
export function atStage(groups: readonly AnimalGroup[], view: AnimalView, stage: AnimalStage, coat: Ramp): readonly AnimalGroup[] {
    const s = shapes[stage];
    if (stage === "adult") return groups;
    const { feet, neck } = anchors(view);
    const body = (x: number, y: number) => ({ x: feet.x + (x - feet.x) * s.sx, y: feet.y + (y - feet.y) * s.sy });
    const joint = body(neck.x, neck.y);
    const head = (x: number, y: number) => ({ x: joint.x + (x - neck.x) * s.head, y: joint.y + (y - neck.y) * s.head });
    const out = groups.map((group): AnimalGroup => {
        const isHead = group.name === "head";
        const map = isHead ? head : body;
        const [kx, ky] = isHead ? [s.head, s.head] : [s.sx, s.sy];
        const parts = group.parts
            .filter((part) => s.horns || part.ramp !== HORN)
            .map((part): AnimalPart => {
                const w = part.mask[0].length;
                const h = part.mask.length;
                if (grows(part)) {
                    // A leg in a step: where it stands is scaled, and then its motion is added, scaled but never less than a pixel, so a small animal's legs move.
                    const m = part.motion;
                    const moved = (d: number, k: number) => (d === 0 ? 0 : Math.sign(d) * Math.max(1, Math.round(Math.abs(d) * k)));
                    // A tail that is swung: scale the straight tail, and bend it again by the swing scaled (never less than a pixel), so it goes as far each way.
                    if (part.sway) {
                        const { base, lean, reach } = part.sway;
                        const [lean2, reach2] = [moved(lean, kx), Math.max(1, Math.round(reach * kx))];
                        const at = map(part.x + reach, part.y);
                        return { ...part, mask: swish(scaleMask(base, kx, ky), lean2, reach2), x: Math.round(at.x) - reach2, y: Math.round(at.y), sway: { base: scaleMask(base, kx, ky), lean: lean2, reach: reach2 } };
                    }
                    // A leg that is the mirror of another is scaled as that one and flipped, so the two legs are the same shape at every size.
                    const mask = part.mirrored ? mirrorMask(scaleMask(mirrorMask(part.mask), kx, ky)) : scaleMask(part.mask, kx, ky);
                    const at = map(part.x - (m?.x ?? 0), part.y - (m?.y ?? 0));
                    return {
                        ...part,
                        mask,
                        x: Math.round(at.x) + (m ? moved(m.x, kx) : 0),
                        y: Math.round(at.y) + (m ? moved(m.y, ky) : 0),
                        ...(m ? { motion: { x: moved(m.x, kx), y: moved(m.y, ky) } } : {})
                    };
                }
                const middle = map(part.x + w / 2, part.y + h / 2);
                return { ...part, x: Math.round(middle.x - w / 2), y: Math.round(middle.y - h / 2) };
            });
        return { name: group.name, parts };
    });
    if (!s.udder) return out;
    // The mother's belly has a line that shows it bulging, a thin darker curve under it in three pieces, and her udder is on the lower back of it (from the side), both drawn over the body.
    return out.map((group) => {
        if (group.name !== "body") return group;
        const belly = group.parts.filter((p) => !p.tone).reduce((a, b) => (b.mask[0].length * b.mask.length > a.mask[0].length * a.mask.length ? b : a));
        const extra: AnimalPart[] = [flat(bellyShade(belly.mask, view), belly.x, belly.y, coat, "shadow")];
        if (view === "side") extra.push(shaded(cowUdderMask, belly.x + Math.round(belly.mask[0].length * 0.25), belly.y + belly.mask.length - 1, { ...animalInk.muzzle }));
        const at = group.parts.findIndex((p) => p === belly);
        return { name: group.name, parts: [...group.parts.slice(0, at + 1), ...extra, ...group.parts.slice(at + 1)] };
    });
}

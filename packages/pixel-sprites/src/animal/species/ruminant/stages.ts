import { mirrorMask, type PixelMask } from "../../../core/maskUtils";
import type { Ramp } from "../../../core/sprite";
import { animalInk } from "../../palette";
import { cowUdderMask } from "../../masks/ruminant/cow/udder.mask";
import { HORN, flat, shaded, swish } from "../helpers";
import type { AnimalGroup, AnimalPart, AnimalStage, AnimalView, ChickenStage, CapybaraStage, DogStage, DuckStage, SheepStage } from "../types";

/**
 * How each stage differs from an adult. The body (its shapes, legs and tail) is scaled `sx` across and `sy` up about the middle of its feet, so it stays on
 * the ground; the head is scaled by `head` about the neck, where it joins the body, so a calf's head is large for her body; and the horns and udder come
 * and go. An adult is as she is drawn, and a mother is her size, with an udder and the lines of a bulging belly.
 */
const shapes: Record<AnimalStage, { sx: number; sy: number; head: number; horns: boolean; udder: boolean }> = {
    calf: { sx: 0.62, sy: 0.62, head: 0.8, horns: false, udder: false },
    juvenile: { sx: 0.82, sy: 0.82, head: 0.9, horns: true, udder: false },
    adult: { sx: 1, sy: 1, head: 1, horns: true, udder: false },
    mother: { sx: 1, sy: 1, head: 1, horns: true, udder: true }
};

const scaled = new WeakMap<PixelMask, Map<string, PixelMask>>();

/** A mask scaled to `sx` across and `sy` down, a pixel at least, taking each pixel from the nearest one of the original. */
export function scaleMask(mask: PixelMask, sx: number, sy: number, symmetric = false): PixelMask {
    const key = `${sx}:${sy}:${symmetric}`;
    let byKey = scaled.get(mask);
    if (!byKey) scaled.set(mask, (byKey = new Map()));
    const hit = byKey.get(key);
    if (hit) return hit;
    const width = mask[0].length;
    const w = Math.max(1, Math.round(width * sx));
    const h = Math.max(1, Math.round(mask.length * sy));
    const made = Array.from({ length: h }, (_, y) => {
        const row = mask[Math.min(mask.length - 1, Math.floor(((y + 0.5) * mask.length) / h))];
        // With `symmetric`, a row that is the same read from either end stays so: the right half is the left half turned round, since taking the nearest pixel from each end would not give the same pixels.
        const same = symmetric && row === [...row].reverse().join("");
        return Array.from({ length: w }, (_, x) => row[Math.min(width - 1, Math.floor((((same && x >= w / 2 ? w - 1 - x : x) + 0.5) * width) / w))]).join("");
    });
    byKey.set(key, made);
    return made;
}

/** Whether a part is a shape that grows with the animal (an outlined shape, a leg or a tail, or a big mask of spots) and not a small mark (an eye, a nostril, a tongue). */
const grows = (part: AnimalPart) => part.grow || !part.tone || part.tone === "outline" || Math.max(part.mask[0].length, part.mask.length) >= 8;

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
 * The groups of an animal at a stage of growth, from its groups as an adult, given how much to scale the body (`sx`, `sy`) and the head about the neck. Each part is moved to where it goes and, if it is a shape, scaled; the small marks keep their
 * size and are moved by their middle.
 */
/** The scale that makes a width `w` scaled by `k` a whole number of the same parity as `w` (even stays even, odd stays odd), as near to `w * k` as that allows. */
function evenScale(w: number, k: number): number {
    const raw = w * k;
    let target = Math.max(1, Math.round(raw));
    if ((target - w) % 2 !== 0) target += raw > target ? 1 : -1;
    return Math.max(1, target) / w;
}

/** Rounds `value` to a whole number, but a tie (x.5) goes away from `pivot`, so two things that are mirror images of one another round to mirror images. */
const roundAway = (value: number, pivot: number) => (Math.abs(value - Math.floor(value) - 0.5) < 1e-6 ? (value < pivot ? Math.floor(value) : Math.ceil(value)) : Math.round(value));

/**
 * How a growth stage is put together. With `mirrored` (the sheep's), whatever is the mirror image of something else stays so when it is scaled: legs are put by their middles, and the
 * small marks of a face (the eyes, the cheeks) round a tie away from the middle of the face, so they are as far from it on one side as on the other. `headX` is how much to scale the
 * head across when that is not the same as down, so a head can be made one pixel narrower without being made one pixel shorter.
 */
interface Options {
    /** Rows that are symmetric stay symmetric when scaled (a chicken's body, which is the same on both sides, has to be). */
    readonly symmetric?: boolean;
    readonly mirrored?: boolean;
    /** With `mirrored`, the width from which a shape keeps the parity of its width (an even one stays even): 6 unless given. A dog's snout, four across, needs it to stay in the middle of its face. */
    readonly evenFrom?: number;
    readonly headX?: number;
}

function restage(groups: readonly AnimalGroup[], s: { sx: number; sy: number; head: number; horns: boolean }, { feet, neck }: { feet: { x: number; y: number }; neck: { x: number; y: number } }, options: Options = {}): readonly AnimalGroup[] {
    const body = (x: number, y: number) => ({ x: feet.x + (x - feet.x) * s.sx, y: feet.y + (y - feet.y) * s.sy });
    const joint = body(neck.x, neck.y);
    const headX = options.headX ?? s.head;
    const head = (x: number, y: number) => ({ x: joint.x + (x - neck.x) * headX, y: joint.y + (y - neck.y) * s.head });
    const out = groups.map((group): AnimalGroup => {
        const isHead = group.name === "head";
        const map = isHead ? head : body;
        const [kx, ky] = isHead ? [headX, s.head] : [s.sx, s.sy];
        const axis = isHead ? joint.x : feet.x;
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
                        const { base, lean, reach, from } = part.sway;
                        const [lean2, reach2] = [moved(lean, kx), Math.max(1, Math.round(reach * kx))];
                        const at = map(part.x + reach, part.y);
                        return { ...part, mask: swish(scaleMask(base, kx, ky, options.symmetric), lean2, reach2, from), x: Math.round(at.x) - reach2, y: Math.round(at.y), sway: { base: scaleMask(base, kx, ky, options.symmetric), lean: lean2, reach: reach2, ...(from ? { from } : {}) } };
                    }
                    // A big shape keeps the parity of its width (an even width stays even), so what is in the middle stays in the middle: a body that is twelve across is eight, not seven.
                    const wide = options.mirrored && w >= (options.evenFrom ?? 6) ? evenScale(w, kx) : kx;
                    // A leg that is the mirror of another is scaled as that one and flipped, so the two legs are the same shape at every size.
                    const mask = part.mirrored ? mirrorMask(scaleMask(mirrorMask(part.mask), wide, ky, options.symmetric)) : scaleMask(part.mask, wide, ky, options.symmetric);
                    const at = map(part.x - (m?.x ?? 0), part.y - (m?.y ?? 0));
                    // Each is put by its middle, so a pair of legs, or a body and a head, are as far from the middle on one side as on the other.
                    const legX = options.mirrored ? map(part.x - (m?.x ?? 0) + w / 2, 0).x - mask[0].length / 2 : at.x;
                    return {
                        ...part,
                        mask,
                        x: (options.mirrored ? roundAway(legX, axis - mask[0].length / 2) : Math.round(legX)) + (m ? moved(m.x, kx) : 0),
                        y: Math.round(at.y) + (m ? moved(m.y, ky) : 0),
                        ...(m ? { motion: { x: moved(m.x, kx), y: moved(m.y, ky) } } : {})
                    };
                }
                const middle = map(part.x + w / 2, part.y + h / 2);
                return { ...part, x: options.mirrored ? roundAway(middle.x - w / 2, axis - w / 2) : Math.round(middle.x - w / 2), y: Math.round(middle.y - h / 2) };
            });
        return { name: group.name, parts };
    });
    return keepCentred(groups, out, headX, neck.x, joint.x);
}

/** The first row of a shape that has a pixel in it: where that row starts and how wide it is, in the picture. */
function topRow(part: AnimalPart): { start: number; width: number } {
    const row = part.mask.find((r) => r.includes("1")) ?? part.mask[0];
    const a = row.indexOf("1");
    return { start: part.x + Math.max(0, a), width: row.lastIndexOf("1") - a + 1 };
}

/** The part that is the face in a head group: the biggest shaded shape that is not itself kept in the middle of it. */
const faceOf = (parts: readonly AnimalPart[]): AnimalPart | undefined => parts.filter((p) => !p.tone && !p.centred).reduce<AnimalPart | undefined>((a, b) => (!a || b.mask[0].length * b.mask.length > a.mask[0].length * a.mask.length ? b : a), undefined);

/**
 * Puts the parts that are \`centred\` (the puff of wool on a head) back in the middle of the head they are on. Scaling moves each part by its corner and rounds it, so a puff
 * that was in the middle of a head can end up half a pixel to one side of the smaller one. The puff keeps the distance from the middle of the top of the head that it had (scaled with
 * the head), and when it was in the middle it is given a width of the same parity as the top of the head, so its two sides are the same.
 */
function keepCentred(before: readonly AnimalGroup[], after: readonly AnimalGroup[], k: number, neckX: number, jointX: number): readonly AnimalGroup[] {
    return after.map((group, g) => {
        const original = before[g];
        if (group.name !== "head" || original.parts.length !== group.parts.length || !group.parts.some((p) => p.centred)) return group;
        const [faceBefore, faceAfter] = [faceOf(original.parts), faceOf(group.parts)];
        // Seen from behind there is no face, only the ears, so what is kept in the middle is kept on the line down the middle of the neck, not on one of the ears.
        const face = faceBefore && faceAfter && faceBefore.mask[0].length >= 8;
        const [was, now] = face ? [topRow(faceBefore), topRow(faceAfter)] : [undefined, undefined];
        const [wasMiddle, nowMiddle] = was && now ? [was.start + was.width / 2, now.start + now.width / 2] : [neckX, jointX];
        return {
            name: group.name,
            parts: group.parts.map((part, i) => {
                if (!part.centred) return part;
                const first = original.parts[i];
                const w = first.mask[0].length;
                const offset = first.x + w / 2 - wasMiddle;
                let width = Math.max(1, Math.round(w * k));
                // In the middle of the head, with the same parity as the top of it (or as it had, with no head to go by): two equal sides.
                const parity = now ? now.width : w;
                if (Math.abs(offset) < 0.5 && (width - parity) % 2 !== 0) width += Math.abs(w * k - (width + 1)) <= Math.abs(w * k - (width - 1)) || width <= 1 ? 1 : -1;
                const mask = scaleMask(first.mask, width / w, part.mask.length / first.mask.length);
                return { ...part, mask, x: Math.round(nowMiddle + offset * k - mask[0].length / 2) };
            })
        };
    });
}



const thicker = new WeakMap<PixelMask, PixelMask>();

/** A belly line a row thicker: each of its pixels also has the one below it, where that is inside the body and clear of its outline. A sheep\'s fleece is paler and busier than a cow\'s coat, so her thin line would be lost in it. */
function thickened(body: PixelMask, line: PixelMask): PixelMask {
    const hit = thicker.get(line);
    if (hit) return hit;
    const on = (x: number, y: number) => body[y]?.[x] === "1";
    const inside = (x: number, y: number) => [-1, 0, 1].every((dy) => [-1, 0, 1].every((dx) => on(x + dx, y + dy)));
    const rows = line.map((row, y) => [...row].map((c, x) => (c === "1" || (line[y - 1]?.[x] === "1" && inside(x, y)) ? "1" : "0")).join(""));
    thicker.set(line, rows);
    return rows;
}

/**
 * The line that shows a belly bulging, drawn over the body: a thin darker curve under it in three pieces (see \`bellyShade\`). With an \`udder\`, the cow's, an udder too, on the
 * lower back of it from the side.
 */
function withBelly(groups: readonly AnimalGroup[], view: AnimalView, coat: Ramp, udder: boolean, thick = false): readonly AnimalGroup[] {
    return groups.map((group) => {
        if (group.name !== "body") return group;
        const belly = group.parts.filter((p) => !p.tone).reduce((a, b) => (b.mask[0].length * b.mask.length > a.mask[0].length * a.mask.length ? b : a));
        const extra: AnimalPart[] = [flat(thick ? thickened(belly.mask, bellyShade(belly.mask, view)) : bellyShade(belly.mask, view), belly.x, belly.y, coat, "shadow")];
        if (udder && view === "side") extra.push(shaded(cowUdderMask, belly.x + Math.round(belly.mask[0].length * 0.25), belly.y + belly.mask.length - 1, { ...animalInk.muzzle }));
        const at = group.parts.findIndex((p) => p === belly);
        return { name: group.name, parts: [...group.parts.slice(0, at + 1), ...extra, ...group.parts.slice(at + 1)] };
    });
}

/** A cow's groups at a stage of growth, from her groups as an adult. */
export function atStage(groups: readonly AnimalGroup[], view: AnimalView, stage: AnimalStage, coat: Ramp): readonly AnimalGroup[] {
    const s = shapes[stage];
    if (stage === "adult") return groups;
    const out = restage(groups, s, anchors(view));
    // The mother's belly has a line that shows it bulging, and her udder is on the lower back of it.
    return s.udder ? withBelly(out, view, coat, true) : out;
}

/**
 * How each stage of a sheep differs from an adult, as for a cow: a lamb is the smallest with a big head, a juvenile is a size on the way to an adult, and a pregnant sheep is
 * an adult's size with the line of a bulging belly under her fleece (and no udder).
 */
const sheepShapes: Record<SheepStage, { sx: number; sy: number; head: number; headFront?: number; horns: boolean; belly: boolean }> = {
    // From the front the face of a lamb is one pixel narrower (eight across, not nine), which is what keeps it in the middle of her legs and her eyes.
    lamb: { sx: 0.62, sy: 0.62, head: 0.85, headFront: 0.8, horns: true, belly: false },
    juvenile: { sx: 0.82, sy: 0.82, head: 0.92, horns: true, belly: false },
    adult: { sx: 1, sy: 1, head: 1, horns: true, belly: false },
    pregnant: { sx: 1, sy: 1, head: 1, horns: true, belly: true }
};

/** The line a sheep's feet stand on, and where her head joins her body, in the pixels of an adult sheep, for each view. */
const SHEEP_FEET = 17;
const sheepAnchors = (view: AnimalView) => ({ feet: { x: view === "side" ? 11 : 12, y: SHEEP_FEET }, neck: view === "side" ? { x: 16, y: 8 } : { x: 12, y: 8 } });

/** A sheep's groups at a stage of growth, from her groups as an adult. \`coat\` is the ramp her body is drawn in, which the line of the belly is a shade of. */
export function atSheepStage(groups: readonly AnimalGroup[], view: AnimalView, stage: SheepStage, coat: Ramp): readonly AnimalGroup[] {
    const s = sheepShapes[stage];
    if (stage === "adult") return groups;
    const out = restage(groups, s, sheepAnchors(view), { mirrored: true, ...(view === "front" && s.headFront ? { headX: s.headFront } : {}) });
    return s.belly ? withBelly(out, view, coat, false, true) : out;
}

/** A juvenile is an adult scaled down, a size on the way to an adult. (A chick is not: she is drawn on her own.) */
const chickenShapes = { sx: 0.82, sy: 0.82, head: 0.92, horns: true };

/** The line a chicken's feet stand on (the bottom of her legs) and where her head joins her body, in the pixels of an adult chicken, for each view. */
const CHICKEN_FEET = 12;
const chickenAnchors = (view: AnimalView) => ({ feet: { x: view === "side" ? 5 : 6, y: CHICKEN_FEET }, neck: view === "side" ? { x: 7, y: 5 } : { x: 6, y: 5 } });

/** A chicken's groups at a stage of growth, from her groups as an adult. */
export function atChickenStage(groups: readonly AnimalGroup[], view: AnimalView, stage: ChickenStage): readonly AnimalGroup[] {
    return stage === "juvenile" ? restage(groups, chickenShapes, chickenAnchors(view), { mirrored: true, symmetric: true }) : groups;
}

/**
 * How each stage of a duck differs from an adult: a juvenile is an adult scaled down, a duckling is smaller still and has a bigger head for its body. As for a chicken, the head is scaled about the neck and the
 * body about the feet. What is under the water (the water line of a swimming duck, `clip`) is scaled with the body.
 */
const duckShapes: Record<Exclude<DuckStage, "adult">, { sx: number; sy: number; head: number; horns: boolean }> = {
    juvenile: { sx: 0.82, sy: 0.82, head: 0.84, horns: true },
    duckling: { sx: 0.76, sy: 0.7, head: 0.8, horns: true }
};

/** The line a duck's feet stand on (the bottom of its legs) and where its head joins its body, in the pixels of an adult duck, for each view. */
const DUCK_FEET = 12;
const duckAnchors = (view: AnimalView) => ({ feet: { x: view === "side" ? 5 : 6, y: DUCK_FEET }, neck: view === "side" ? { x: 7, y: 5 } : { x: 6, y: 5 } });

/** A duck's groups at a stage of growth, from its groups as an adult. */
export function atDuckStage(groups: readonly AnimalGroup[], view: AnimalView, stage: DuckStage): readonly AnimalGroup[] {
    if (stage === "adult") return groups;
    const s = duckShapes[stage];
    const anchors = duckAnchors(view);
    return restage(groups, s, anchors, { mirrored: true, symmetric: true }).map((group) => ({
        ...group,
        parts: group.parts.map((part) => (part.clip === undefined ? part : { ...part, clip: Math.round(anchors.feet.y + (part.clip - anchors.feet.y) * s.sy) }))
    }));
}

/** A puppy is a dog scaled down, with a head that is big for its body, and a juvenile is a young dog on its way to an adult. */
const dogShapes: Record<Exclude<DogStage, "adult">, { sx: number; sy: number; head: number; horns: boolean }> = {
    puppy: { sx: 0.7, sy: 0.7, head: 0.85, horns: true },
    juvenile: { sx: 0.85, sy: 0.85, head: 0.92, horns: true }
};

/** The line a dog's feet stand on (the bottom of its legs) and where its head joins its body, in the pixels of an adult dog, for each view. */
const DOG_FEET = 14;
const dogAnchors = (view: AnimalView) => ({ feet: { x: view === "side" ? 8 : 9, y: DOG_FEET }, neck: view === "side" ? { x: 13, y: 6 } : { x: 9, y: 6 } });

/** A dog's groups at a stage of growth, from its groups as an adult. */
export function atDogStage(groups: readonly AnimalGroup[], view: AnimalView, stage: DogStage): readonly AnimalGroup[] {
    if (stage === "adult") return groups;
    const young = restage(groups, dogShapes[stage], dogAnchors(view), { mirrored: true, symmetric: true, evenFrom: 4 });
    return view === "side" ? young.map(deepenBelly) : young;
}

/**
 * A young dog's body from the side comes out a row shorter than from the front (a puppy's four rows where the front is five), which puts its belly higher than the front's. This gives it back the row, a copy of the row above the
 * bottom one, so the belly hangs as low in the side view as in the front view, on the same legs.
 */
function deepenBelly(group: AnimalGroup): AnimalGroup {
    if (group.name !== "body") return group;
    const body = group.parts.filter((p) => !p.tone).reduce((a, b) => (b.mask[0].length * b.mask.length > a.mask[0].length * a.mask.length ? b : a));
    const deeper = [...body.mask.slice(0, -1), body.mask[body.mask.length - 2], body.mask[body.mask.length - 1]];
    return { name: group.name, parts: group.parts.map((p) => (p === body ? { ...p, mask: deeper } : p)) };
}

/**
 * How each stage of a capybara differs from an adult: a pup is small and round with a big head, and a juvenile is on the way to an adult. The body is scaled about the middle of its feet and the head about the neck, as for a dog.
 */
const capybaraShapes: Record<CapybaraStage, { sx: number; sy: number; head: number; horns: boolean }> = {
    pup: { sx: 0.62, sy: 0.62, head: 0.85, horns: true },
    juvenile: { sx: 0.82, sy: 0.82, head: 0.92, horns: true },
    adult: { sx: 1, sy: 1, head: 1, horns: true }
};

/** Where the feet stand and where the head joins the body, in the pixels of an adult capybara, for each view and pose. */
const capybaraAnchors = (view: AnimalView, sitting: boolean) => {
    const side = view === "side";
    return sitting ? { feet: { x: side ? 16 : 12, y: 15 }, neck: side ? { x: 18, y: 7 } : { x: 12, y: 6 } } : { feet: { x: side ? 10 : 12, y: 15 }, neck: side ? { x: 15, y: 6 } : { x: 12, y: 5 } };
};

/** A capybara's groups at a stage of growth, from its groups as an adult. */
export function atCapybaraStage(groups: readonly AnimalGroup[], view: AnimalView, stage: CapybaraStage, sitting: boolean): readonly AnimalGroup[] {
    if (stage === "adult") return groups;
    return restage(groups, capybaraShapes[stage], capybaraAnchors(view, sitting), { mirrored: true, symmetric: true, evenFrom: 4 });
}

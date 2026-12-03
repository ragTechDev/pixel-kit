import type { Layer } from "../core/compose";
import { iconLayers, type IconId } from "../icons/icons";
import type { HeadOrientation } from "./orientation";

/**
 * Emotes: small marks drawn on an avatar to show how it feels, from the kit's own `emotes` icons (a sweatdrop, tears, an anger mark, flames in the
 * eyes, dizzy stars and so on). Each is set at fixed places on the head: by the face, or above the head, in the avatar's own pixels. Where it is
 * placed turns with the avatar. Ones that sit on the eyes (and the tears) are left out from behind, and a mark above the head is shown from every side.
 */
export const emotes = { none: 1, sweatdrop: 1, tears: 1, anger: 1, fire_eyes: 1, dizzy: 1, sparkle_eyes: 1, sleepy: 1, question: 1, exclamation: 1, idea: 1, gloom: 1, love: 1 } as const;
export type Emote = keyof typeof emotes;

type Point = readonly [number, number];
interface Placement {
    readonly icon: IconId;
    /** The width of the icon's picture, so it can be mirrored for an avatar facing left. */
    readonly width: number;
    /** Where it goes from the front (the top-left corner, in the avatar's pixels), and from the side when facing right; the side is the front's by default. */
    readonly front: readonly Point[];
    readonly side?: readonly Point[];
    /** Shown from behind too. */
    readonly back?: true;
}

/** The centre column of the head, which the marks are mirrored about. */
const MIDDLE = 6;

const PLACEMENTS: Record<Exclude<Emote, "none">, Placement> = {
    sweatdrop: { icon: "sweatdrop", width: 3, front: [[10, -3]], back: true },
    tears: { icon: "tear", width: 1, front: [[4, 3], [8, 3]], side: [[8, 3]] },
    anger: { icon: "anger", width: 5, front: [[10, -6]], back: true },
    fire_eyes: { icon: "eye_flame", width: 3, front: [[3, 0], [7, 0]], side: [[8, 0]] },
    dizzy: { icon: "dizzy", width: 11, front: [[1, -9]], back: true },
    sparkle_eyes: { icon: "sparkle", width: 3, front: [[3, 1], [7, 1]], side: [[8, 1]] },
    sleepy: { icon: "zzz", width: 9, front: [[9, -12]], back: true },
    question: { icon: "question", width: 4, front: [[8, -13]], back: true },
    exclamation: { icon: "exclamation", width: 2, front: [[9, -13]], back: true },
    idea: { icon: "idea", width: 5, front: [[4, -14]], back: true },
    gloom: { icon: "gloom", width: 7, front: [[3, -12]], back: true },
    love: { icon: "love", width: 5, front: [[8, -12]], back: true }
};

const mirrored = (x: number, width: number) => 2 * MIDDLE - x - width + 1;

/** The layers of an emote in a view, in the avatar's pixels, before the head moves them. Nothing for `none`, or for one that is not shown from this side. */
export function emoteLayers(emote: Emote, view: HeadOrientation): Layer[] {
    if (emote === "none") return [];
    const p = PLACEMENTS[emote];
    if (view === "back" && !p.back) return [];
    const profile = view === "left" || view === "right";
    const spots = profile ? (p.side ?? p.front) : p.front;
    return spots.flatMap(([x, y]) => iconLayers(p.icon, view === "left" ? mirrored(x, p.width) : x, y));
}

/** Every emote's layers in a view, for the room the picture is made for: the size is the same whichever emote it shows. */
export const allEmoteLayers = (view: HeadOrientation): Layer[] => (Object.keys(PLACEMENTS) as Exclude<Emote, "none">[]).flatMap((e) => emoteLayers(e, view));

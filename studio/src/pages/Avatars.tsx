import { useEffect, useState } from "react";
import { PixelImage } from "@ragtechdev/pixel-sprites/react";
import {
    avatarKey,
    backHairStyles,
    backHairStylesFor,
    hairAccessories,
    hairAccessoryApplies,
    headscarfStyles,
    hairLengths,
    hairDrapeApplies,
    isLooseHair,
    isMiddlePonytail,
    hairDrapes,
    hairTextures,
    bottomStyles,
    buildAvatar,
    clothesPalettes,
    collarHasSleeves,
    collars,
    createCache,
    defaultAvatarConfig,
    eyePalettes,
    frontHairStyles,
    hairPalettes,
    pieceColorFields,
    randomAvatar,
    growthStages,
    resolveAvatarConfig,
    shoeStyles,
    skinPalettes,
    bottomLengths,
    skirtShapes,
    sleeveLengths,
    topLengths,
    tucks,
    tilePalettes,
    toSvg,
    toVariant,
    topStyles,
    walkCycle,
    avatarEatCycle,
    avatarSleepCycle,
    gestures,
    expressions,
    blushes,
    emotes,
    bodyPoses,
    floorLegs,
    lieSides,
    eyePoses,
    gesturePoses,
    type AvatarConfig,
    type AvatarFrame,
    type Raster,
    type ResolvedAvatarConfig
} from "@ragtechdev/pixel-sprites";
import { useMediaQuery } from "../hooks";
import { CustomColours } from "../CustomColours";
import { colorRows, isolate, norm, rampFromBase, recolor, type ColorMap } from "../recolor";
import { variantOf, type Route } from "../router";
import { CodeBlock, SaveMenu, VariantBar, VariantMatrix, copy, downloadPng, downloadSvg } from "../ui";

type Crop = "head" | "body" | "feet";
type Field = keyof AvatarConfig;

interface Section {
    field: Field;
    title: string;
    options: readonly string[];
    crop: Crop;
    /** A colour field is picked from swatches of the palette's base colour. */
    colors?: Record<string, { base: string }>;
    /** A line of help under the title. */
    hint?: string;
    /** Picked with a stepped slider, for options that are in order. */
    slider?: true;
    /** Picked with a switch, for a choice of two: the option the switch turns on, the one it turns off, and what it says. */
}

/** What a tab's icon zooms in on. */
type Element = "skin" | "face" | "arms" | "pose" | "eyes" | "hair" | "top" | "bottom" | "shoes";

interface Tab {
    id: Element;
    label: string;
    crop: Crop;
    sections: Section[];
}

const keys = (table: object) => Object.keys(table);

const TABS: Tab[] = [
    { id: "skin", label: "Skin", crop: "head", sections: [
        { field: "growthStage", title: "Age", hint: "Child, teen or adult: a teen is a little shorter than an adult, and a child has a smaller head and a smaller, narrower body. A child is dressed modestly, so a cropped top, bare-shouldered necklines and the shortest bottoms become plainer ones.", options: keys(growthStages), crop: "body" },
        { field: "skinTone", title: "Skin tone", options: keys(skinPalettes), crop: "head", colors: skinPalettes }
    ] },
    { id: "eyes", label: "Eyes", crop: "head", sections: [
        { field: "eyeColor", title: "Eye colour", options: keys(eyePalettes), crop: "head", colors: eyePalettes }
    ] },
    { id: "hair", label: "Hair", crop: "head", sections: [
        { field: "hairColor", title: "Hair colour", options: keys(hairPalettes), crop: "head", colors: hairPalettes },
        { field: "hairLength", title: "Length", hint: "Set the length first: loose hair hangs to it, and tails are as long. Bald has no hair at all.", options: keys(hairLengths), crop: "head", slider: true },
        { field: "hairTexture", title: "Texture", hint: "How the hair falls, from straight to tight coils.", options: keys(hairTextures), crop: "head" },
        { field: "frontHairStyle", title: "Overhead", options: keys(frontHairStyles), crop: "head" },
        { field: "backHairStyle", title: "Behind head", options: keys(backHairStyles), crop: "head" },
        { field: "hairDrape", title: "Shoulders", hint: "Does the hair fall over the shoulders, hang behind them, or have some of each?", options: keys(hairDrapes), crop: "head" },
        { field: "hairAccessory", title: "Accessory", hint: "A hairtie, scrunchie or bow ties up a ponytail or pigtails. A headscarf covers any hair.", options: keys(hairAccessories), crop: "head" },
        { field: "headscarfStyle", title: "Headscarf style", hint: "How the scarf is worn: a long, loose throwback wrap, or tucked neatly into the neckline.", options: keys(headscarfStyles), crop: "head" },
        { field: "hairAccessoryColor", title: "Accessory colour", options: keys(clothesPalettes), crop: "head", colors: clothesPalettes }
    ] },
    { id: "top", label: "Top", crop: "body", sections: [
        { field: "topStyle", title: "Top", hint: "A top has a length, sleeves and a collar.", options: keys(topStyles), crop: "body" },
        { field: "topLength", title: "Length", hint: "From a crop top to a tunic. A hip-length top reaches the bottom, and a tunic hangs past it.", options: keys(topLengths), crop: "body", slider: true },
        { field: "sleeveLength", title: "Sleeves", hint: "From bare arms to long sleeves. Straps, a strapless top and a halter neck have none.", options: keys(sleeveLengths), crop: "body", slider: true },
        { field: "collar", title: "Collar", hint: "How the top is cut at the neck and shoulders. The neckline is plainest from behind and in profile.", options: keys(collars), crop: "body" },
        { field: "tuck", title: "Tuck", hint: "A top that reaches the bottom hangs over it or is tucked in. As a one-piece the two join with no seam, like a dress or overalls, in the top colour.", options: keys(tucks), crop: "body" },
        { field: "topColor", title: "Top colour", options: keys(clothesPalettes), crop: "body", colors: clothesPalettes }
    ] },
    { id: "bottom", label: "Bottom", crop: "body", sections: [
        { field: "bottomStyle", title: "Bottom", options: keys(bottomStyles), crop: "body" },
        { field: "skirtShape", title: "Skirt", hint: "Flowing and pleated skirts flare and sway when walking; a pencil skirt hugs your legs.", options: keys(skirtShapes), crop: "body" },
        { field: "bottomLength", title: "Length", hint: "From short to the floor. At ankle length just your toes show, and at floor length your feet are covered.", options: keys(bottomLengths), crop: "body", slider: true },
        { field: "bottomColor", title: "Bottom colour", options: keys(clothesPalettes), crop: "body", colors: clothesPalettes }
    ] },
    { id: "face", label: "Face", crop: "head", sections: [
        { field: "expression", title: "Expression", hint: "The mouth. An open mouth (eating, laughing) takes its place.", options: keys(expressions), crop: "head" },
        { field: "eyePose", title: "Eyes", hint: "Happy eyes are closed arcs, and a wink shuts one.", options: keys(eyePoses), crop: "head" },
        { field: "blush", title: "Blush", options: keys(blushes), crop: "head" },
        { field: "emote", title: "Emote", hint: "A small mark that shows a feeling: a sweatdrop, tears, an anger mark, flames or stars in the eyes, dizzy stars, sleep, a question, an idea. They are icons too (see Icons), and gestures play some of them.", options: keys(emotes), crop: "body" }
    ] },
    { id: "arms", label: "Arms", crop: "body", sections: [
        { field: "armPose", title: "Arms", hint: "Raise, cheer, hold out, reach to receive, carry, drink, wave, point or work. Turn the character to see each from the side and the back.", options: ["down", ...keys(gesturePoses)], crop: "body" },
        { field: "armSide", title: "Which arm", hint: "Waving, drinking and pointing use one arm: the character's own right or left.", options: ["right", "left"], crop: "body" }
    ] },
    { id: "pose", label: "Pose", crop: "body", sections: [
        { field: "bodyPose", title: "Pose", hint: "Stand, sit on a seat (a stool, a chair, the edge of a bed), sit on the floor, or lie down on the back. The picture is made from the character's own hair, face and clothes, so every look has all four. Turn the character to see each from the side and the back.", options: keys(bodyPoses), crop: "body" },
        { field: "legs", title: "Legs on the floor", hint: "Sitting on the floor: legs crossed, or out in front.", options: keys(floorLegs), crop: "body" },
        { field: "lieSide", title: "Head at", hint: "Lying down: the head to the left or the right.", options: keys(lieSides), crop: "body" }
    ] },
    { id: "shoes", label: "Shoes", crop: "feet", sections: [
        { field: "shoeStyle", title: "Shoes", options: keys(shoeStyles), crop: "feet" },
        { field: "shoeColor", title: "Shoe colour", options: keys(clothesPalettes), crop: "feet", colors: clothesPalettes }
    ] }
];

const PALETTES = { skinTone: skinPalettes, eyeColor: eyePalettes, hairColor: hairPalettes, topColor: clothesPalettes, bottomColor: clothesPalettes, shoeColor: clothesPalettes, hairAccessoryColor: clothesPalettes } as const;
type ColourField = keyof typeof PALETTES;
const isColourField = (field: Field): field is ColourField => field in PALETTES;
const isPieceColour = (field: Field): field is (typeof pieceColorFields)[number] => (pieceColorFields as readonly string[]).includes(field);

const presetBase = (field: ColourField, id: string) => (PALETTES[field] as Record<string, { base: string }>)[id]?.base ?? "#888888";

/** Names people use for a colour, where the id is not the common word (brown hair is brunette). */
const NAMES: Partial<Record<Field, Record<string, string>>> = { hairColor: { brown: "brunette" }, eyeColor: { dark: "dark brown" } };

/** Turning goes round in this order. */
const FACING = ["front", "right", "back", "left"] as const;

/** How long each frame of the walk shows, in milliseconds. */
const WALK_FRAME_MS = 170;

/** The things an avatar can be doing for the look of it, each a cycle of frames and how long a frame lasts, in milliseconds. They are for looking only. */
const MOODS = {
    sleep: { label: "Sleep", stop: "Wake up", cycle: avatarSleepCycle, ms: 600 },
    eat: { label: "Eat", stop: "Stop eating", cycle: avatarEatCycle, ms: 330 },
    wave: { label: "Wave", stop: "Stop waving", cycle: gestures.wave, ms: 400 },
    cheer: { label: "Cheer", stop: "Stop cheering", cycle: gestures.cheer, ms: 330 },
    drink: { label: "Drink", stop: "Stop drinking", cycle: gestures.drink, ms: 500 },
    receive: { label: "Receive", stop: "Stop receiving", cycle: gestures.receive, ms: 500 },
    laugh: { label: "Laugh", stop: "Stop laughing", cycle: gestures.laugh, ms: 220 },
    cry: { label: "Cry", stop: "Stop crying", cycle: gestures.cry, ms: 450 },
    angry: { label: "Angry", stop: "Calm down", cycle: gestures.angry, ms: 350 },
    dizzy: { label: "Dizzy", stop: "Stop being dizzy", cycle: gestures.dizzy, ms: 400 },
    panic: { label: "Panic", stop: "Calm down", cycle: gestures.panic, ms: 300 }
} as const;
type Mood = keyof typeof MOODS;
/** An avatar blinks now and then: this many milliseconds between ticks of a counter, and a blink on one tick in `BLINK_EVERY`. */
const BLINK_TICK_MS = 120;
const BLINK_EVERY = 25;

const STORAGE_KEY = "pixel-kit-studio:avatar";
const CUSTOM_KEY = "pixel-kit-studio:avatar-custom";

/** camelCase and snake_case ids as plain words. */
const words = (id: string) => id.replace(/([A-Z])/g, " $1").replace(/_/g, " ").toLowerCase();

const pick = <T,>(options: readonly T[]): T => options[Math.floor(Math.random() * options.length)];

function loadLook(): AvatarConfig {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        // resolveAvatarConfig drops anything that is not in the fixed tables.
        if (saved) {
            const old = JSON.parse(saved);
            // The creator no longer has an "all clothes" colour: each piece keeps the colour it had.
            if (old && typeof old.clothesColor === "string" && old.clothesColor !== defaultAvatarConfig.clothesColor) {
                for (const field of pieceColorFields) old[field] ??= old.clothesColor;
                delete old.clothesColor;
            }
            return resolveAvatarConfig(old);
        }
    } catch {
        // No storage (private window, blocked): start from the default.
    }
    return { ...defaultAvatarConfig };
}

type Custom = Partial<Record<ColourField, string>>;

function loadCustom(): Custom {
    try {
        const parsed = JSON.parse(localStorage.getItem(CUSTOM_KEY) ?? "{}");
        const out: Custom = {};
        for (const field of Object.keys(PALETTES) as ColourField[]) {
            if (typeof parsed?.[field] === "string" && /^#[0-9a-f]{6}$/i.test(parsed[field])) out[field] = norm(parsed[field]);
        }
        return out;
    } catch {
        return {};
    }
}

/**
 * Custom picks recolour the four colours of the part's current preset (studio only). Clothes
 * pieces may share a preset, so a piece with a custom colour is first drawn in a preset nothing
 * else uses, and only that preset's colours are replaced.
 */
function prepare(look: ResolvedAvatarConfig, custom: Custom): { render: ResolvedAvatarConfig; map: ColorMap } {
    const map: ColorMap = {};
    const render: ResolvedAvatarConfig = { ...look };
    const used = new Set<string>(pieceColorFields.map((field) => look[field] ?? look.clothesColor));
    for (const field of Object.keys(custom) as ColourField[]) {
        const hex = custom[field];
        if (!hex) continue;
        let name: string;
        if (isPieceColour(field)) {
            name = keys(clothesPalettes).find((id) => !used.has(id)) ?? look.clothesColor;
            used.add(name);
            (render as Record<string, unknown>)[field] = name;
        } else {
            name = look[field];
        }
        const original = (PALETTES[field] as Record<string, { base: string; shadow: string; highlight: string; outline: string }>)[name];
        if (!original) continue;
        const ramp = rampFromBase(hex);
        for (const tone of ["base", "shadow", "highlight", "outline"] as const) map[norm(original[tone])] = ramp[tone];
    }
    return { render, map };
}

/** A random look, keeping the way the avatar faces. */
const shuffled = (current: AvatarConfig): AvatarConfig => ({ ...randomAvatar(undefined, current.growthStage), headOrientation: current.headOrientation ?? "front" });

const CROP_ROWS = { head: 14, feet: 9 } as const;

/** The rows of the avatar from the shoulders down to the hips. */
const TORSO_ROWS: [number, number] = [11, 21];

const ramp = (palette: Record<string, Record<string, string>>, id: string) => Object.values(palette[id] ?? {});
const iconCache = createCache<Raster | null>(128);

/** The rows of the avatar a part sits in, for close-ups that show it as worn. */
const ROWS = {
    head: [0, CROP_ROWS.head] as [number, number],
    // Tall enough to show hair down to mid-back.
    hair: [0, 20] as [number, number],
    // Shoulders to hips.
    torso: TORSO_ROWS,
    // Hips to feet.
    hips: [17, 24] as [number, number],
    // Shins to feet.
    feet: [19, 24] as [number, number]
};

/** Every colour in the picture, to crop to the rows without leaving anything out. */
const everything = (r: Raster) => r.colors.slice(1);

/**
 * The picture for a tab or an option: that part of your character, close up and as worn, so the sleeves
 * of a top sit on the arms and a hairstyle sits on a head. Skin is the bare face. No two parts look alike.
 */
function elementArt(look: ResolvedAvatarConfig, element: Element): Raster | null {
    // Always from the front, so a part is never hidden by the way the character is facing.
    // The close-ups crop fixed rows, so they are drawn at the adult's height, whatever the stage.
    // An emote makes the picture taller above the head, which would move every row these close-ups crop, so only the cards for the emote itself show one.
    const front: ResolvedAvatarConfig = { ...look, headOrientation: "front", growthStage: "adult", ...(element === "arms" ? {} : { emote: "none" as const }), ...(element === "pose" ? {} : { bodyPose: "stand" as const }) };
    return iconCache.get(`${avatarKey(front)}|${element}`, () => {
        switch (element) {
            case "skin": {
                const r = buildAvatar(front);
                return isolate(r, [...ramp(skinPalettes, front.skinTone), ...ramp(eyePalettes, front.eyeColor)], ROWS.head);
            }
            case "face": {
                const r = buildAvatar(front);
                return isolate(r, everything(r), ROWS.head);
            }
            case "pose": {
                // The whole figure, in the pose, with the hair kept short so the body is the point.
                const r = buildAvatar({ ...front, backHairStyle: "looseBlunt", hairLength: "ear" });
                return isolate(r, everything(r), [0, r.height]);
            }
            case "arms": {
                // Hair kept short so the arms are the point; the whole figure, since a raised hand reaches the head.
                const r = buildAvatar({ ...front, backHairStyle: "looseBlunt", hairLength: "ear" });
                return isolate(r, everything(r), [0, r.height]);
            }
            case "eyes": {
                // The eye line with a little face around it.
                const r = buildAvatar(front);
                const rows = colorRows(r, ramp(eyePalettes, front.eyeColor));
                return rows ? isolate(r, everything(r), [Math.max(0, rows[0] - 2), rows[1] + 3]) : null;
            }
            case "hair": {
                const r = buildAvatar(front);
                return isolate(r, everything(r), ROWS.hair);
            }
            case "top": {
                // Short hair keeps a ponytail out of the way of the shoulders.
                const r = buildAvatar({ ...front, topStyle: front.topStyle === "none" ? "top" : front.topStyle, bottomStyle: "none", shoeStyle: "none", backHairStyle: "looseBlunt", hairLength: "ear" });
                return isolate(r, everything(r), ROWS.torso);
            }
            case "bottom": {
                // A one-piece would hide it, so it is shown under a plain shirt.
                const r = buildAvatar({ ...front, topStyle: "top", tuck: "untucked", bottomStyle: front.bottomStyle === "none" ? "pants" : front.bottomStyle, shoeStyle: "none", backHairStyle: "looseBlunt", hairLength: "ear" });
                return isolate(r, everything(r), ROWS.hips);
            }
            case "shoes": {
                const r = buildAvatar({ ...front, topStyle: "top", tuck: "untucked", bottomStyle: "pants", shoeStyle: front.shoeStyle === "none" ? "boots" : front.shoeStyle, backHairStyle: "looseBlunt", hairLength: "ear" });
                return isolate(r, everything(r), ROWS.feet);
            }
        }
    });
}

function ElementIcon({ look, element }: { look: ResolvedAvatarConfig; element: Element }) {
    const art = elementArt(look, element);
    if (!art) return <span className="ctab-art" aria-hidden />;
    // Whole pixels, as big as fits the icon box.
    const px = Math.max(1, Math.floor(Math.min(46 / art.width, 32 / art.height)));
    return (
        <span className="ctab-art" aria-hidden>
            <PixelImage raster={art} pixelSize={px} />
        </span>
    );
}

/** Which element of the character an option changes, so its card can show just that. */
const ELEMENT_OF: Partial<Record<Field, Element>> = {
    hairLength: "hair",
    hairTexture: "hair",
    hairDrape: "hair",
    hairAccessory: "hair",
    headscarfStyle: "hair",
    frontHairStyle: "hair",
    backHairStyle: "hair",
    topStyle: "top",
    bottomStyle: "bottom",
    skirtShape: "bottom",
    collar: "top",
    shoeStyle: "shoes",
    expression: "face",
    eyePose: "face",
    blush: "face",
    armPose: "arms",
    armSide: "arms",
    emote: "arms",
    bodyPose: "pose",
    legs: "pose",
    lieSide: "pose"
};

/** Steps through options that are in order, one stop per option. */
function StepSlider({ options, current, label, onChange }: { options: readonly string[]; current: string; label: string; onChange: (id: string) => void }) {
    const index = Math.max(0, options.indexOf(current));
    return (
        <div className="steps">
            <input type="range" min={0} max={options.length - 1} step={1} value={index} aria-label={label} aria-valuetext={words(options[index])}
                onChange={(e) => onChange(options[Number(e.target.value)])} />
            <div className="steps-labels">
                {options.map((id, i) => (
                    <button key={id} className="steps-stop" aria-pressed={i === index} onClick={() => onChange(id)}>{words(id)}</button>
                ))}
            </div>
        </div>
    );
}

/** The style cards of one section: each shows only that element, close up, all at the same scale. */
function OptionGrid({ section, look, current, choose }: {
    section: Section;
    look: ResolvedAvatarConfig;
    current: string;
    choose: (field: Field, value: string) => void;
}) {
    const element = ELEMENT_OF[section.field];
    // Hair too short to tie up only offers loose hair.
    const options =
        section.field === "backHairStyle"
            ? backHairStylesFor(look.hairLength)
            : // Only loose hair has some left to hang behind, so a tail only has over or behind.
              section.field === "hairDrape" && !isLooseHair(look.backHairStyle)
              ? section.options.filter((id) => id !== "overAndBehindShoulder")
              : section.options;
    // A one-row skirt has no shape, so the cards show each shape at knee length until a longer skirt is picked.
    // Pants at the shortest length are short pants, so their card shows them at ankle length.
    const shown = section.field === "skirtShape" && look.bottomLength === "short" ? { bottomLength: "calf" as const } : {};
    const arts = options.map((id) =>
        section.field === "growthStage" ? buildAvatar({ ...look, headOrientation: "front", growthStage: id as ResolvedAvatarConfig["growthStage"] }) : element && id !== "none"
            ? elementArt(resolveAvatarConfig({ ...look, ...shown, ...(section.field === "bottomStyle" && id === "pants" && look.bottomLength === "short" ? { bottomLength: "ankle" as const } : {}), [section.field]: id }), element)
            : null
    );
    // One pixel size for the whole row, so a short style does not look bigger than a long one.
    const biggest = arts.reduce((m, a) => ({ w: Math.max(m.w, a?.width ?? 0), h: Math.max(m.h, a?.height ?? 0) }), { w: 1, h: 1 });
    const px = Math.max(1, Math.floor(Math.min(92 / biggest.w, 56 / biggest.h)));
    return (
        <div className="opt-grid">
            {options.map((id, i) => {
                const selected = id === current;
                const art = arts[i];
                return (
                    <button key={id} className="opt" aria-pressed={selected} onClick={() => choose(section.field, id)}>
                        <span className="opt-art" aria-hidden>
                            {art ? <PixelImage raster={art} pixelSize={px} /> : <span className="opt-none">–</span>}
                        </span>
                        <span>{id === "none" ? "None" : words(id)}</span>
                    </button>
                );
            })}
        </div>
    );
}

export function AvatarsPage({ route }: { route: Route }) {
    const [cfg, setCfg] = useState<AvatarConfig>(loadLook);
    const [tabId, setTabId] = useState(TABS[0].id);
    const [copied, setCopied] = useState(false);
    const [custom, setCustom] = useState<Custom>(loadCustom);
    const [userMap, setUserMap] = useState<ColorMap>({});
    // The same width as the stylesheet's, where the scene shrinks to 190px, so the avatar is sized for the scene it is in.
    const compactScene = useMediaQuery("(max-width: 900px)");
    // The walk is only for looking: it is not saved with the look or put in the copied code.
    const [walking, setWalking] = useState(false);
    const [frame, setFrame] = useState(0);
    // Or sleeping or eating: the frames of that cycle in turn, round and round.
    const [mood, setMood] = useState<Mood | undefined>(undefined);
    const [moodFrame, setMoodFrame] = useState(0);
    // And now and then it blinks.
    const [blinkTick, setBlinkTick] = useState(0);

    useEffect(() => {
        if (!walking) return;
        const timer = setInterval(() => setFrame((f) => (f + 1) % walkCycle.length), WALK_FRAME_MS);
        return () => clearInterval(timer);
    }, [walking]);

    useEffect(() => {
        if (!mood) return;
        const timer = setInterval(() => setMoodFrame((f) => (f + 1) % MOODS[mood].cycle.length), MOODS[mood].ms);
        return () => clearInterval(timer);
    }, [mood]);

    useEffect(() => {
        const timer = setInterval(() => setBlinkTick((n) => (n + 1) % BLINK_EVERY), BLINK_TICK_MS);
        return () => clearInterval(timer);
    }, []);

    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
        } catch {
            // Nothing to do: the look just is not remembered.
        }
    }, [cfg]);

    useEffect(() => {
        try {
            localStorage.setItem(CUSTOM_KEY, JSON.stringify(custom));
        } catch {
            // Not remembered.
        }
    }, [custom]);

    const tab = TABS.find((t) => t.id === tabId) ?? TABS[0];
    const look = resolveAvatarConfig(cfg);
    const variant = variantOf(route);
    const legPose = walking ? walkCycle[frame] : look.legPose;
    // A blink closes the eyes for a tick; a mood takes over the face (and the head) for as long as it plays.
    const blinking: AvatarFrame = blinkTick === 10 ? { eyePose: "closed" } : {};
    const moodFrameNow: AvatarFrame = mood ? MOODS[mood].cycle[moodFrame] : {};
    const posed: ResolvedAvatarConfig = { ...look, legPose, ...blinking, ...moodFrameNow };
    const full = buildAvatar(posed);
    // Custom colours are studio-only: picked per part, then any colour tweaks or palette on top.
    const prepared = prepare(posed, custom);
    const parted = recolor(Object.keys(custom).length ? buildAvatar(prepared.render) : full, prepared.map);
    const shown = toVariant(recolor(parted, userMap), variant);
    const hasCustom = Object.keys(custom).length > 0 || Object.keys(userMap).length > 0;
    // Sized from the same avatar without hair, so the scale stays the same however much hair sticks out; a tall
    // style just rises higher in the scene instead of shrinking everything. It is the adult's size, whatever the stage, so a
    // child or teen stands smaller beside the adult instead of being zoomed up to fill the scene.
    const bare = toVariant(buildAvatar({ ...look, hairLength: "bald", growthStage: "adult" }), variant);
    const px = Math.max(1, Math.floor((compactScene ? 130 : 230) / Math.max(bare.width, bare.height)));
    const facing = FACING.indexOf(look.headOrientation as (typeof FACING)[number]);

    const choose = (field: Field, value: string) => {
        if (isColourField(field)) setCustom((prev) => { const { [field]: _gone, ...rest } = prev; return rest; });
        setCfg((prev) => {
            const next: AvatarConfig = {
                ...prev,
                [field]: value,
                // A one-row skirt has no shape, so picking one lengthens the skirt to show it.
                ...(field === "skirtShape" && resolveAvatarConfig(prev).bottomLength === "short" ? { bottomLength: "calf" as const } : {}),
                // Pants of the shortest length are short pants, so picking pants from another bottom lengthens them to the ankle.
                ...(field === "bottomStyle" && value === "pants" && resolveAvatarConfig(prev).bottomStyle !== "pants" && resolveAvatarConfig(prev).bottomLength === "short" ? { bottomLength: "ankle" as const } : {})
            };
            return next;
        });
    };
    const turn = (by: number) => setCfg((prev) => ({ ...prev, headOrientation: FACING[(Math.max(0, facing) + by + FACING.length) % FACING.length] }));

    const changed = Object.entries(look).filter(([k, v]) => v !== (defaultAvatarConfig as Record<string, unknown>)[k]);
    const props = changed.map(([k, v]) => `${k}="${v}"`);
    const opts = [variant.size && `size={${variant.size}}`, variant.bits && `bits={${variant.bits}}`, variant.palette && `palette="${variant.palette}"`].filter(Boolean) as string[];
    const jsx = `<Avatar${[...props, ...opts].map((p) => `\n  ${p}`).join("")}${props.length + opts.length ? "\n" : " "}/>`;

    return (
        <div className="stack">
            <div>
                <h1 className="h" style={{ fontSize: 18 }}>Avatars</h1>
                <p className="muted" style={{ maxWidth: 720, marginTop: 4 }}>
                    Make your character: pick a tab, tap what you like, and turn them around. Your look is saved in this browser.
                </p>
            </div>
            <VariantBar route={route} native={full} />

            <div className="creator">
                <div className="stage-col">
                    <section className="panel stage-card" aria-label="Your character">
                        <div className="scene" style={{ "--sky": tilePalettes.summer.sky, "--grass": tilePalettes.summer.grass } as React.CSSProperties}>
                            <div className="scene-avatar">
                                <PixelImage raster={shown} pixelSize={px} title="Your avatar" />
                            </div>
                            <div className="scene-shadow" />
                            <button className="btn turn turn-left" onClick={() => turn(-1)} aria-label="Turn left">◀</button>
                            <button className="btn turn turn-right" onClick={() => turn(1)} aria-label="Turn right">▶</button>
                            <span className="scene-label">Facing {look.headOrientation}{walking ? `, ${words(legPose)}` : ""}</span>
                        </div>
                    </section>
                    <div className="stage-actions">
                        <button className="btn primary" onClick={() => { setCfg((prev) => shuffled(prev)); setCustom({}); setUserMap({}); }}>Random</button>
                        <button className="btn" aria-pressed={walking} onClick={() => { setFrame(0); setWalking((w) => !w); setMood(undefined); }}>{walking ? "Stop walking" : "Walk"}</button>
                        {(Object.keys(MOODS) as Mood[]).map((m) => (
                            <button key={m} className="btn" aria-pressed={mood === m} onClick={() => { setMoodFrame(0); setMood((now) => (now === m ? undefined : m)); setWalking(false); }}>{mood === m ? MOODS[m].stop : MOODS[m].label}</button>
                        ))}
                        <button className="btn" onClick={() => { setCfg({ ...defaultAvatarConfig }); setCustom({}); setUserMap({}); }}>Reset</button>
                        <SaveMenu onPng={() => downloadPng("avatar", shown, 10)} onSvg={() => downloadSvg("avatar", shown, 10)} />
                        <button className="btn" onClick={() => copy(toSvg(shown, 10)).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1200); })}>
                            {copied ? "Copied" : "Copy SVG"}
                        </button>
                    </div>
                </div>

                <section className="panel dressing" aria-label="Customise">
                    <div className="ctabs" role="tablist" aria-label="What to change">
                        {TABS.map((t) => (
                            <button key={t.id} role="tab" className="ctab" aria-selected={t.id === tab.id} onClick={() => setTabId(t.id)}>
                                <ElementIcon look={look} element={t.id} />
                                <span>{t.label}</span>
                            </button>
                        ))}
                    </div>
                    {tab.sections.filter((section) => !(look.hairLength === "bald" && (section.field === "frontHairStyle" || section.field === "backHairStyle" || section.field === "hairTexture")) && !(section.field === "hairDrape" && (!hairDrapeApplies(look.hairLength) || isMiddlePonytail(look.backHairStyle))) && !(section.field === "hairAccessoryColor" && look.hairAccessory === "none") && !(section.field === "headscarfStyle" && look.hairAccessory !== "headscarf") && !((section.field === "topLength" || section.field === "sleeveLength" || section.field === "collar") && look.topStyle !== "top") && !(section.field === "sleeveLength" && !collarHasSleeves(look.collar)) && !(section.field === "armSide" && !(look.armPose === "wave" || look.armPose === "drink" || look.armPose === "point")) && !(section.field === "legs" && look.bodyPose !== "sitFloor") && !(section.field === "lieSide" && look.bodyPose !== "lie") && !(section.field === "tuck" && (look.topStyle !== "top" || look.bottomStyle === "none")) && !(section.field === "bottomColor" && look.tuck === "onePiece") && !(section.field === "skirtShape" && look.bottomStyle !== "skirt") && !(section.field === "bottomLength" && (look.bottomStyle !== "skirt" && look.bottomStyle !== "pants"))).map((section) => {
                        // Tying accessories need tied hair; a headscarf goes with any.
                        const options = section.field === "hairAccessory" && !hairAccessoryApplies(look.hairLength, look.backHairStyle) ? section.options.filter((id) => id === "none" || id === "headscarf") : section.options;
                        // A piece without a colour of its own shows the clothes colour.
                        const current = (look[section.field] ?? (isPieceColour(section.field) ? look.clothesColor : undefined)) as string;
                        return (
                            <div key={section.field} className="opt-section">
                                <div className="h opt-title">{section.title}</div>
                                {section.hint && <p className="muted opt-note">{section.hint}</p>}
                                {section.slider ? (
                                    <StepSlider options={options} current={current} label={section.title} onChange={(id) => choose(section.field, id)} />
                                ) : section.colors ? (
                                    <div className="swatches">
                                        {options.map((id) => {
                                            const name = NAMES[section.field]?.[id] ?? words(id);
                                            const active = id === current && !custom[section.field as ColourField];
                                            return (
                                                <div key={id} className="swatch-item">
                                                    <button className="swatch" aria-pressed={active} aria-label={name} title={name}
                                                        style={{ background: section.colors![id].base }} onClick={() => choose(section.field, id)} />
                                                    <span className="swatch-name">{name}</span>
                                                </div>
                                            );
                                        })}
                                        {isColourField(section.field) && (
                                            <div className="swatch-item">
                                                <label className="swatch swatch-custom" aria-pressed={!!custom[section.field]} title="Pick any colour (studio only)"
                                                    style={{ background: custom[section.field] ?? "conic-gradient(#e24d4d, #e8c557, #5e9a55, #3e9c9a, #4a6fa5, #8a63b0, #e24d4d)" }}>
                                                    <input type="color" aria-label={`Custom ${section.title.toLowerCase()}`} value={custom[section.field] ?? norm(presetBase(section.field, current))}
                                                        onChange={(e) => setCustom((prev) => ({ ...prev, [section.field as ColourField]: norm(e.target.value) }))} />
                                                </label>
                                                <span className="swatch-name">custom</span>
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <OptionGrid section={section} look={look} current={current} choose={choose} />
                                )}
                            </div>
                        );
                    })}
                </section>
            </div>

            <div className="panel">
                <CustomColours raster={parted} map={userMap} onChange={setUserMap} />
            </div>
            <div className="panel stack">
                <span className="h">Code</span>
                <CodeBlock code={`import { Avatar } from "@ragtechdev/pixel-sprites/react";\n\n${jsx}`} />
                {hasCustom && <p className="muted">You used custom colours. They are in the preview and in Save PNG, but not in this code: the library only uses its fixed colours.</p>}
            </div>
            <div className="panel stack">
                <span className="h">All variants</span>
                <VariantMatrix raster={full} />
            </div>
        </div>
    );
}

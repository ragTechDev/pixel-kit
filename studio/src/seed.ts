// The small pieces every seeded generator shares: a seeded random number generator and names for seeds. Nothing here knows about tracks or
// worlds, so a page that only needs a seed does not load the code of another.

/** A small seeded generator (mulberry32): a number in [0, 1) each call. */
export function random(seed: number): () => number {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const colours = ["amber", "azure", "beige", "bronze", "cobalt", "coral", "cream", "crimson", "denim", "ember", "emerald", "golden", "hazel", "indigo", "ivory", "jade", "lilac", "lime", "maroon", "mint", "navy", "olive", "peach", "pearl", "plum", "rose", "ruby", "russet", "sage", "scarlet", "silver", "teal"];
const animals = ["badger", "beetle", "bison", "bunny", "camel", "cat", "chick", "cricket", "crow", "deer", "dove", "duck", "eagle", "falcon", "finch", "firefly", "fox", "frog", "gecko", "goat", "goose", "hare", "hedgehog", "heron", "horse", "koala", "lamb", "lark", "lizard", "llama", "mole", "moth", "newt", "otter", "owl", "panda", "parrot", "pony", "puffin", "quail", "robin", "seal", "sheep", "sparrow", "squirrel", "stoat", "swan", "tortoise", "trout", "turtle", "vole", "wren", "yak", "zebra", "bat", "bee", "crab", "dolphin", "hen", "kitten", "mouse", "pigeon", "pup", "toad"];
const things = ["acorn", "anchor", "basket", "bell", "bridge", "button", "candle", "clover", "compass", "cookie", "feather", "fern", "flute", "garden", "harbour", "kettle", "key", "kite", "lantern", "leaf", "lighthouse", "lily", "map", "marble", "meadow", "mill", "mirror", "mushroom", "orchard", "pebble", "pond", "puddle", "quilt", "rainbow", "river", "scarf", "shell", "sundial", "teacup", "thimble", "tulip", "umbrella", "violin", "wagon", "well", "willow", "window", "windmill", "acre", "arch", "barn", "bench", "cabin", "cart", "chimney", "cottage", "fountain", "gate", "hill", "lamp", "nest", "path", "pier", "tower"];

export const nameWords = { colours, animals, things } as const;

const LONGEST = 40;

/** A name as it is compared: lower-case letters and digits, with any run of anything else becoming one hyphen. "Amber Fox!" and "amber-fox" are the same name. Empty when nothing is left. */
export function cleanName(text: string): string {
    return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, LONGEST).replace(/-+$/, "");
}

/** The seed a name stands for, a whole number from 0 to 2^32 - 1 (the 32-bit FNV-1a hash of the cleaned name), or `undefined` for a name with nothing in it. */
export function seedFromName(text: string): number | undefined {
    const name = cleanName(text);
    if (!name) return undefined;
    let h = 0x811c9dc5;
    for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 0x01000193) >>> 0;
    return h;
}

/** A suggested name, colour-animal-thing, drawn from a generator of `random(seed)`'s kind. */
export function randomName(next: () => number): string {
    const pick = (list: readonly string[]) => list[Math.floor(next() * list.length)]!;
    return `${pick(colours)}-${pick(animals)}-${pick(things)}`;
}

/** A fresh suggested name, from the browser's own randomness. */
export const freshName = () => randomName(random(Math.floor(Math.random() * 2 ** 32)));


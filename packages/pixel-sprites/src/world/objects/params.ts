import type { ColorName } from "../../core/colors";
import type { ObjectInfo } from "./objects";
import type { ObjectPart } from "./objectParts";
import type { ObjectRampId } from "./ramps";

/** The choices of an object that comes in more than one form, by name: `{ pattern: "stripe", size: "large" }` for a rug. */
export type ObjectParams = Readonly<Record<string, string>>;

/**
 * An object that is one item with parameters, such as a rug with a pattern and a size or a mattress with a size. `params` lists each parameter's
 * fixed values, the first being the default; `info` and `parts` give the footprint and the picture for one choice of them, so the footprint can
 * change with the size. A value that is missing or not in the list becomes the default, like every other option in the library.
 */
export interface Family {
    readonly params: Readonly<Record<string, readonly string[]>>;
    readonly info: (params: ObjectParams) => ObjectInfo;
    readonly parts: (params: ObjectParams) => readonly ObjectPart[];
    /** The common colours it can be shown in, and the ramps `color` replaces for one choice of the parameters. */
    readonly color?: { readonly names: readonly ColorName[]; readonly ramps: (params: ObjectParams) => readonly ObjectRampId[] };
}

/** The default choice of every parameter. */
export const defaultParams = (family: Pick<Family, "params">): ObjectParams => Object.fromEntries(Object.entries(family.params).map(([name, values]) => [name, values[0]!]));

/** The choices to draw: every parameter has a value from its list, the default when it was left out or is not one of them. Names that are not parameters are dropped. */
export const resolveParams = (family: Pick<Family, "params">, given?: ObjectParams): ObjectParams =>
    Object.fromEntries(Object.entries(family.params).map(([name, values]) => [name, values.includes(given?.[name] as string) ? given![name]! : values[0]!]));

/** The same choices as one string, for a cache key. */
export const paramsKey = (params: ObjectParams): string => Object.entries(params).map(([k, v]) => `${k}=${v}`).join(",");

/** Memoises a function of the choices, so a map that draws the same rug a hundred times builds it once. */
export function byParams<T>(make: (params: ObjectParams) => T): (params: ObjectParams) => T {
    const made = new Map<string, T>();
    return (params) => {
        const key = paramsKey(params);
        let value = made.get(key);
        if (value === undefined) made.set(key, (value = make(params)));
        return value;
    };
}

/** The common colours of cloth, for the things made of it. */
export const clothColors: readonly ColorName[] = ["red", "orange", "yellow", "green", "teal", "blue", "purple", "pink", "brown", "grey"];

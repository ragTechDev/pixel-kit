// Built-in tracks (issue #45), as plain data for the sequencer.
import type { Track } from "./music";

export const tracks: Record<"town" | "house" | "jingle", Track> = {} as never;

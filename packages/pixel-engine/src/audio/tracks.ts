// Built-in tracks (issue #45), as plain data for the sequencer.
//
// Licence: these tracks are original compositions and count as code, so they are
// MIT like the rest of this package (see LICENSE). They are not covered by the
// art licence (CC BY 4.0, packages/pixel-sprites/LICENSE-ART.md).
//
// Every pattern in a track has a step count that divides the longest one, so all
// patterns end on the same boundary and a looping track repeats without a gap.
import type { Track } from "./music";

const _ = null;

export const tracks: Record<"town" | "house" | "jingle", Track> = {
  // A bright walking tune in C major pentatonic. 32 steps, two bars of 16.
  town: {
    tempo: 112,
    scale: [0, 2, 4, 7, 9],
    root: 72,
    patterns: [
      {
        instrument: "square",
        volume: 0.5,
        steps: [
          0, _, 2, _, 4, _, 2, _, 3, _, 4, _, 2, _, _, _,
          4, _, 3, _, 2, _, 0, _, 1, _, 2, _, 0, _, _, _,
        ],
      },
      {
        instrument: "triangle",
        volume: 0.7,
        steps: [0, _, _, _, 2, _, _, _, 0, _, _, _, 3, _, _, _],
      },
      {
        instrument: "noise",
        volume: 0.2,
        steps: [_, _, 0, _, _, _, 0, _],
      },
    ],
  },

  // A slow, soft tune in A minor pentatonic. 32 steps: a lead that moves every
  // four steps or so, over a sparse counter-line.
  house: {
    tempo: 76,
    scale: [0, 3, 5, 7, 10],
    root: 69,
    patterns: [
      {
        instrument: "triangle",
        volume: 0.6,
        steps: [
          0, _, _, _, 2, _, _, _, 3, _, 2, _, _, _, _, _,
          4, _, _, _, 3, _, _, _, 1, _, 0, _, 2, _, _, _,
        ],
      },
      {
        instrument: "square",
        volume: 0.25,
        steps: [_, _, 2, _, _, _, 4, _, _, _, 3, _, _, _, 1, _],
      },
    ],
  },

  // A short rising fanfare that lands on a high chord. Plays once, and sounds right up to its last step.
  jingle: {
    tempo: 140,
    scale: [0, 2, 4, 7, 9],
    root: 72,
    loop: false,
    patterns: [
      {
        instrument: "square",
        volume: 0.5,
        steps: [0, 1, 2, 3, 4, _, 3, 4, 2, _, 3, _, 4, 4, 4, _],
      },
      {
        instrument: "triangle",
        volume: 0.7,
        steps: [0, _, _, _, 2, _, _, _, 0, _, _, _, 4, _, _, _],
      },
    ],
  },
};

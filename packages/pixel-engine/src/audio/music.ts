// The music sequencer (issue #44). A track is plain data; the instruments are a fixed set.

export type Instrument = "square" | "triangle" | "noise";

export interface TrackPattern {
  instrument: Instrument;
  /** One entry per step: a scale degree (0 is the root), or null for a rest. */
  steps: (number | null)[];
  /** 0..1, default 1. */
  volume?: number;
}

export interface Track {
  /** Beats per minute. */
  tempo: number;
  /** Semitone offsets of the scale, for example [0, 2, 4, 7, 9]. */
  scale: number[];
  /** MIDI note of scale degree 0. */
  root: number;
  patterns: TrackPattern[];
  /** Loop the track, default true. A jingle sets false. */
  loop?: boolean;
}

export interface Music {
  play(track: Track): void;
  stop(): void;
  volume: number;
  readonly playing: boolean;
}

// Stub: replaced by the sequencer PR (#59, issue #44).
export function createMusic(_audio: import("./synth").Audio): Music {
  throw new Error("not implemented: issue #44");
}

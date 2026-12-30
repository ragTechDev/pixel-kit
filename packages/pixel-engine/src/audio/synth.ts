// The synth core (issue #43): a small Web Audio wrapper. Browser-only, so it
// lives in the `/audio` entry and never in the pure core.

/** Fixed sound-effect names. No audio data is ever accepted. */
export type SoundName = "whoosh" | "pop" | "coin" | "jump" | "hit" | "footstep" | "click";

export interface PlayOptions {
  /** A multiplier on the sound's pitch, clamped to 0.5..2. */
  pitch?: number;
  /** 0..1, clamped. */
  volume?: number;
}

export interface Audio {
  /** False when there is no `AudioContext`; every method is then a no-op. */
  readonly supported: boolean;
  /** The underlying context, or null when unsupported. */
  readonly context: AudioContext | null;
  /** The master gain node, or null when unsupported. */
  readonly output: GainNode | null;
  /** Resume the context. Call it from a user gesture (a key, a tap). */
  unlock(): Promise<void>;
  /** The master volume, 0..1. */
  volume: number;
  muted: boolean;
  play(name: SoundName, options?: PlayOptions): void;
}

export interface AudioOptions {
  volume?: number;
  muted?: boolean;
}

// Stub: replaced by the synth PR (#58, issue #43).
export function createAudio(_options: AudioOptions = {}): Audio {
  throw new Error("not implemented: issue #43");
}

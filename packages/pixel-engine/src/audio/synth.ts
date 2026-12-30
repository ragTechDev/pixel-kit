// The synth core (issue #43): a small Web Audio wrapper. Browser-only, so it
// lives in the `/audio` entry and never in the pure core. Sounds are built from
// an oscillator or noise, a filter and an envelope; the presets are fixed data
// and no audio data or code is ever accepted.

/** Fixed sound-effect names. No audio data is ever accepted. */
export type SoundName = "whoosh" | "thud" | "pop" | "coin" | "jump" | "hit" | "footstep" | "clink" | "click" | "success" | "fail" | "explosion";

export interface PlayOptions {
  /** A multiplier on the sound's pitch, clamped to 0.5..2. Default 1. */
  pitch?: number;
  /** 0..1, clamped. Default 1. */
  volume?: number;
}

export interface Audio {
  /** False when there is no `AudioContext`; every method is then a no-op. */
  readonly supported: boolean;
  /** The `AudioContext`, or null when unsupported. Used by the music sequencer. */
  readonly context: AudioContext | null;
  /** The master gain node every sound is routed through, or null when unsupported. */
  readonly output: GainNode | null;
  /**
   * Resume the context. Call it from a user gesture (a key, a tap). It can be
   * needed more than once: a browser may suspend the context again (a tab in
   * the background, an interruption on iOS Safari), and sounds are dropped until
   * it runs again, so call it from every gesture. It does nothing when the
   * context is already running.
   */
  unlock(): Promise<void>;
  /** The master volume, 0..1. */
  volume: number;
  muted: boolean;
  play(name: SoundName, options?: PlayOptions): void;
  /** Silences every sound effect that is still playing (it does not touch music). */
  stop(): void;
  /** True while a sound effect started by `play` is still sounding. */
  readonly playing: boolean;
}

export interface AudioOptions {
  volume?: number;
  muted?: boolean;
}

// [wave, from Hz, to Hz, seconds, gain, delay seconds, filter, filter from Hz, filter to Hz, filter Q, attack seconds]
// "n" is white noise (its frequencies are the filter's). A filter is optional.
type Voice = [wave: "sine" | "square" | "triangle" | "n", from: number, to: number, dur: number, gain: number, delay?: number, filter?: BiquadFilterType, f0?: number, f1?: number, q?: number, attack?: number];

const PRESETS: Record<SoundName, Voice[]> = {
  whoosh: [["n", 0, 0, 0.45, 1.6, 0, "bandpass", 500, 1800, 4, 0.1], ["n", 0, 0, 0.45, 0.6, 0, "bandpass", 1000, 3200, 4, 0.1]],
  thud: [["n", 0, 0, 0.35, 1.3, 0, "bandpass", 300, 2400]],
  pop: [["sine", 300, 900, 0.07, 0.6]],
  coin: [["square", 988, 988, 0.07, 0.3], ["square", 1319, 1319, 0.28, 0.3, 0.07]],
  jump: [["square", 220, 660, 0.18, 0.3]],
  hit: [["n", 0, 0, 0.16, 0.7, 0, "lowpass", 1500, 200], ["square", 160, 50, 0.16, 0.4]],
  footstep: [["n", 0, 0, 0.07, 2.2, 0, "lowpass", 1100, 400]],
  // A light clink, like a fingertip on glass: a fast-decaying sine with a tiny noise burst at the start.
  clink: [["sine", 2600, 2600, 0.065, 0.4], ["n", 0, 0, 0.004, 0.15]],
  // A mouse-button click: a high tone (1050 Hz) and a lower one (630 Hz) that starts 11 ms later, so the two
  // blend into one short click.
  click: [["sine", 1050, 1050, 0.05, 0.4], ["sine", 630, 630, 0.05, 0.4, 0.011]],
  // An ascending jingle (C5 E5 G5 C6), each note with a quieter octave overtone; the last is held.
  success: [
    ["sine", 523.3, 523.3, 0.13, 0.3, 0], ["sine", 1046.6, 1046.6, 0.13, 0.09, 0],
    ["sine", 659.3, 659.3, 0.13, 0.3, 0.13], ["sine", 1318.6, 1318.6, 0.13, 0.09, 0.13],
    ["sine", 784, 784, 0.13, 0.3, 0.26], ["sine", 1568, 1568, 0.13, 0.09, 0.26],
    ["sine", 1046.5, 1046.5, 0.3, 0.3, 0.39], ["sine", 2093, 2093, 0.3, 0.09, 0.39]
  ],
  // The opposite: a slower falling phrase (G4 E4 C4), the last held and fading.
  fail: [
    ["sine", 392, 392, 0.16, 0.3, 0], ["sine", 784, 784, 0.16, 0.09, 0],
    ["sine", 329.6, 329.6, 0.16, 0.3, 0.16], ["sine", 659.2, 659.2, 0.16, 0.09, 0.16],
    ["sine", 261.6, 261.6, 0.45, 0.3, 0.32], ["sine", 523.2, 523.2, 0.45, 0.09, 0.32]
  ],
  // A small explosion: a bright burst, a blast that darkens, and a falling rumble. The
  // layer peaks sum to 1.4, under the 1.5 the test allows, so it does not clip.
  explosion: [
    ["n", 0, 0, 0.04, 0.4, 0, "bandpass", 1500, 1500],
    ["n", 0, 0, 0.6, 0.5, 0, "lowpass", 2400, 200],
    ["sine", 150, 44, 0.65, 0.5]
  ]
};

const clamp = (v: unknown, lo: number, hi: number, fallback: number): number =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback;

export function createAudio(options: AudioOptions = {}): Audio {
  const Ctor = (globalThis as { AudioContext?: new () => AudioContext }).AudioContext;
  let ctx: AudioContext | null = null;
  try {
    if (typeof Ctor === "function") ctx = new Ctor();
  } catch {
    ctx = null;
  }
  let volume = clamp(options.volume, 0, 1, 1);
  let muted = options.muted === true;
  let master: GainNode | null = null;
  let noise: AudioBuffer | null = null;
  const live = new Set<AudioScheduledSourceNode>();
  if (ctx) {
    master = ctx.createGain();
    master.connect(ctx.destination);
  }
  const apply = () => {
    if (master) master.gain.value = muted ? 0 : volume;
  };
  apply();

  const voice = (c: AudioContext, v: Voice, pitch: number, vol: number, t0: number) => {
    const [wave, from, to, dur, gain, delay = 0, filter, f0 = 0, f1 = 0, q, attack = 0.005] = v;
    const t = t0 + delay;
    const end = t + dur;
    const rise = Math.min(attack, dur / 2);
    let source: AudioScheduledSourceNode;
    if (wave === "n") {
      if (!noise) {
        noise = c.createBuffer(1, Math.ceil(c.sampleRate * 0.5), c.sampleRate);
        const d = noise.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      const s = c.createBufferSource();
      s.buffer = noise;
      source = s;
    } else {
      const o = c.createOscillator();
      o.type = wave;
      o.frequency.setValueAtTime(from * pitch, t);
      o.frequency.exponentialRampToValueAtTime(to * pitch, end);
      source = o;
    }
    // The envelope: a short attack (5 ms unless the voice says otherwise), then an exponential fall to near silence.
    const env = c.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(gain * vol, t + rise);
    env.gain.exponentialRampToValueAtTime(0.0001, end);
    let head: AudioNode = source;
    if (filter) {
      const f = c.createBiquadFilter();
      f.type = filter;
      if (q) f.Q.value = q;
      f.frequency.setValueAtTime(f0 * pitch, t);
      f.frequency.exponentialRampToValueAtTime(f1 * pitch, end);
      head.connect(f);
      head = f;
    }
    head.connect(env);
    env.connect(master as GainNode);
    live.add(source);
    source.onended = () => live.delete(source);
    source.start(t);
    source.stop(end + 0.02);
  };

  return {
    supported: ctx !== null,
    get context() {
      return ctx;
    },
    get output() {
      return master;
    },
    async unlock() {
      if (!ctx || ctx.state === "running") return;
      try {
        await ctx.resume();
      } catch {
        // Autoplay was refused; a later gesture can try again.
      }
    },
    get volume() {
      return volume;
    },
    set volume(v: number) {
      volume = clamp(v, 0, 1, volume);
      apply();
    },
    get muted() {
      return muted;
    },
    set muted(m: boolean) {
      muted = m === true;
      apply();
    },
    stop() {
      for (const s of live) {
        try {
          s.stop();
        } catch {
          // Already ended.
        }
      }
      live.clear();
    },
    get playing() {
      return live.size > 0;
    },
    play(name, opts) {
      const c = ctx;
      const voices = Object.prototype.hasOwnProperty.call(PRESETS, name) ? PRESETS[name] : null;
      if (!c || !master || !voices || muted || c.state !== "running") return;
      const pitch = clamp(opts?.pitch, 0.5, 2, 1);
      const vol = clamp(opts?.volume, 0, 1, 1);
      try {
        for (const v of voices) voice(c, v, pitch, vol, c.currentTime);
      } catch {
        // A browser quirk must never take the game down.
      }
    }
  };
}

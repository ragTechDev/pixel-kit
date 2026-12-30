// The music sequencer (issue #44). A track is plain data; the instruments are a fixed set.
//
// Steps are scheduled ahead of the audio clock: a timer wakes every 25 ms and queues every
// step that starts within the next 150 ms, with each step's time computed from the start
// time (start + n * stepLength) rather than accumulated, so a loop never drifts or gaps.
import type { Audio } from "./synth";

/**
 * The fixed instruments. `square`, `triangle` and `noise` are the classic chip channels; `pulse` is the thin 25% pulse; `hat` is a short
 * hi-hat tick (drums, like `noise`, ignore the note). `flute`, `strings`, `piano`, `bell` and `pluck` are synthesised stand-ins in the
 * spirit of an SNES or Genesis soundtrack, made from oscillators and filters: no samples, no audio data.
 */
export type Instrument = "square" | "triangle" | "noise" | "pulse" | "flute" | "strings" | "piano" | "bell" | "pluck" | "hat";

export interface TrackPattern {
  instrument: Instrument;
  /**
   * One entry per step (a sixteenth note): a scale degree (0 is the root), or null for a rest.
   * The loop is as long as the longest pattern; a shorter pattern restarts each time it runs out,
   * so it only stays in step with the others when its length divides the longest.
   */
  steps: (number | null)[];
  /** 0..1, default 1. */
  volume?: number;
}

export interface Track {
  /** Beats per minute, 30..300. */
  tempo: number;
  /** Semitone offsets of the scale, for example [0, 2, 4, 7, 9]. */
  scale: number[];
  /** MIDI note of scale degree 0, 0..127. */
  root: number;
  patterns: TrackPattern[];
  /** Loop the track, default true. A jingle sets false. */
  loop?: boolean;
}

export interface Music {
  /** Validates the track (throws a TypeError if it is not valid) and starts it, replacing any track playing. */
  play(track: Track): void;
  stop(): void;
  /** 0..1, clamped. */
  volume: number;
  readonly playing: boolean;
}

/** Replaces the timer, so tests can drive the scheduler by hand. */
export interface MusicScheduler {
  set(fn: () => void, ms: number): unknown;
  clear(handle: unknown): void;
}

export interface MusicOptions {
  scheduler?: MusicScheduler;
}

export const INSTRUMENTS: readonly Instrument[] = ["square", "triangle", "noise", "pulse", "flute", "strings", "piano", "bell", "pluck", "hat"];

/** The instruments that make an unpitched sound, so a step's degree only says whether it plays. */
export const UNPITCHED: readonly Instrument[] = ["noise", "hat"];

// How each instrument's volume envelope goes: the peak, the attack in seconds, whether it holds until the release (a held note) or
// starts to fall at once (a struck one), an optional knee [share of the note, share of the peak] for a quick first drop, and `ring`,
// how many times the step's length the note may sound for.
interface Envelope { peak: number; attack: number; hold: boolean; knee?: [number, number]; ring: number }
const ENVELOPES: Record<Instrument, Envelope> = {
  square: { peak: 0.18, attack: 0.005, hold: false, ring: 1 },
  triangle: { peak: 0.3, attack: 0.005, hold: false, ring: 1 },
  noise: { peak: 0.3, attack: 0.005, hold: false, ring: 1 },
  pulse: { peak: 0.16, attack: 0.005, hold: false, ring: 1 },
  flute: { peak: 0.28, attack: 0.05, hold: true, ring: 1 },
  strings: { peak: 0.14, attack: 0.09, hold: true, ring: 1 },
  piano: { peak: 0.32, attack: 0.003, hold: false, knee: [0.2, 0.45], ring: 1.8 },
  bell: { peak: 0.28, attack: 0.002, hold: false, knee: [0.1, 0.35], ring: 2.5 },
  pluck: { peak: 0.3, attack: 0.002, hold: false, knee: [0.15, 0.3], ring: 1 },
  hat: { peak: 0.22, attack: 0.002, hold: false, ring: 1 },
};
const HAT_LENGTH = 0.05;

const TICK_MS = 25;
const LOOK_AHEAD = 0.15;
const START_DELAY = 0.05;
const LIMITS = { tempo: [30, 300], scale: 24, patterns: 8, steps: 256, degree: 64 } as const;

const fail = (what: string): never => {
  throw new TypeError(`Invalid track: ${what}`);
};
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** Checks a track and returns a clean copy: tempo, root and volumes clamped, anything else rejected. */
export function validateTrack(track: unknown): Required<Track> {
  if (typeof track !== "object" || track === null) return fail("not an object");
  const t = track as Record<string, unknown>;
  if (typeof t.tempo !== "number" || !Number.isFinite(t.tempo)) fail("tempo must be a finite number");
  if (typeof t.root !== "number" || !Number.isFinite(t.root)) fail("root must be a finite number");
  if (!Array.isArray(t.scale) || t.scale.length < 1 || t.scale.length > LIMITS.scale) fail("scale must have 1 to 24 offsets");
  const scale = (t.scale as unknown[]).map((s) => {
    if (typeof s !== "number" || !Number.isInteger(s) || s < -48 || s > 48) fail("scale offsets must be whole semitones");
    return s as number;
  });
  if (!Array.isArray(t.patterns) || t.patterns.length < 1 || t.patterns.length > LIMITS.patterns) fail("patterns must have 1 to 8 entries");
  if (t.loop !== undefined && typeof t.loop !== "boolean") fail("loop must be a boolean");
  const patterns = (t.patterns as unknown[]).map((p): TrackPattern => {
    if (typeof p !== "object" || p === null) return fail("a pattern is not an object");
    const q = p as Record<string, unknown>;
    if (typeof q.instrument !== "string" || !INSTRUMENTS.includes(q.instrument as Instrument)) fail("unknown instrument");
    if (!Array.isArray(q.steps) || q.steps.length < 1 || q.steps.length > LIMITS.steps) fail("steps must have 1 to 256 entries");
    if (q.volume !== undefined && (typeof q.volume !== "number" || !Number.isFinite(q.volume))) fail("pattern volume must be a number");
    const steps = (q.steps as unknown[]).map((s) => {
      if (s === null) return null;
      if (typeof s !== "number" || !Number.isInteger(s) || Math.abs(s) > LIMITS.degree) fail("a step must be null or a whole scale degree");
      return s as number;
    });
    return { instrument: q.instrument as Instrument, steps, volume: clamp((q.volume as number | undefined) ?? 1, 0, 1) };
  });
  return {
    tempo: clamp(t.tempo as number, LIMITS.tempo[0], LIMITS.tempo[1]),
    root: clamp(Math.round(t.root as number), 0, 127),
    scale,
    patterns,
    loop: (t.loop as boolean | undefined) ?? true,
  };
}

/** MIDI note of a scale degree; degrees past the scale climb (or fall) by octaves. */
export function degreeToMidi(track: Pick<Track, "scale" | "root">, degree: number): number {
  const n = track.scale.length;
  const octave = Math.floor(degree / n);
  const midi = track.root + track.scale[degree - octave * n]! + 12 * octave;
  return clamp(midi, 0, 127);
}

export const midiToHz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

type Ctx = NonNullable<Audio["context"]>;

export function createMusic(audio: Audio, options: MusicOptions = {}): Music {
  const scheduler: MusicScheduler = options.scheduler ?? {
    set: (fn, ms) => setInterval(fn, ms),
    clear: (h) => clearInterval(h as ReturnType<typeof setInterval>),
  };
  let volume = 1;
  let session: { stop(): void } | null = null;
  let liveBus: GainNode | null = null;

  function start(track: Required<Track>, ctx: Ctx, out: AudioNode): { stop(): void } {
    const bus = ctx.createGain();
    bus.gain.value = volume;
    bus.connect(out);
    liveBus = bus;
    const live = new Set<AudioScheduledSourceNode>();
    const gains = new Set<GainNode>();
    let noise: AudioBuffer | null = null;
    const stepLen = 60 / track.tempo / 4;
    const length = Math.max(...track.patterns.map((p) => p.steps.length));
    const t0 = ctx.currentTime + START_DELAY;
    let next = 0;
    let finished = false;
    let handle: unknown = null;

    let pulseWave: PeriodicWave | null = null;

    function note(instrument: Instrument, midi: number, at: number, step: number, vol: number) {
      const env = ENVELOPES[instrument];
      const dur = instrument === "hat" ? Math.min(step, HAT_LENGTH) : step * env.ring;
      const gain = ctx.createGain();
      const end = at + dur;
      const hz = midiToHz(midi);
      const sources: AudioScheduledSourceNode[] = [];
      const nodes: AudioNode[] = [gain];
      const osc = (type: OscillatorType, freq: number, detune = 0): OscillatorNode => {
        const o = ctx.createOscillator();
        o.type = type;
        o.frequency.value = freq;
        if (detune) o.detune.value = detune;
        sources.push(o);
        return o;
      };
      const wire = (from: AudioNode, to: AudioNode, level?: number) => {
        let n = from;
        if (level !== undefined && level !== 1) {
          const g = ctx.createGain();
          g.gain.value = level;
          from.connect(g);
          nodes.push(g);
          n = g;
        }
        n.connect(to);
      };
      const filter = (type: BiquadFilterType, freq: number): BiquadFilterNode => {
        const f = ctx.createBiquadFilter();
        f.type = type;
        f.frequency.value = freq;
        nodes.push(f);
        return f;
      };
      const noiseSource = (): AudioBufferSourceNode => {
        noise ??= makeNoise(ctx);
        const s = ctx.createBufferSource();
        s.buffer = noise;
        s.loop = true;
        sources.push(s);
        return s;
      };

      switch (instrument) {
        case "noise":
          wire(noiseSource(), gain);
          break;
        case "hat": {
          const hp = filter("highpass", 7000);
          wire(noiseSource(), hp);
          wire(hp, gain);
          break;
        }
        case "pulse": {
          pulseWave ??= makePulseWave(ctx, 0.25);
          const o = osc("square", hz);
          if (pulseWave) o.setPeriodicWave(pulseWave);
          wire(o, gain);
          break;
        }
        case "flute": {
          // A sine with a gentle vibrato, and a breath of filtered noise as each note begins.
          const o = osc("sine", hz);
          const lfo = osc("sine", 5);
          const depth = ctx.createGain();
          depth.gain.value = 14; // cents
          nodes.push(depth);
          lfo.connect(depth);
          depth.connect(o.detune);
          wire(o, gain);
          const bp = filter("bandpass", Math.min(hz * 2, 9000));
          const breath = ctx.createGain();
          breath.gain.setValueAtTime(0.5, at);
          breath.gain.linearRampToValueAtTime(0, at + 0.09);
          nodes.push(breath);
          wire(noiseSource(), bp);
          bp.connect(breath);
          breath.connect(gain);
          break;
        }
        case "strings": {
          // Two saws a few cents apart, softened by a low-pass filter.
          const lp = filter("lowpass", Math.min(hz * 4, 3200));
          wire(osc("sawtooth", hz, -7), lp, 0.5);
          wire(osc("sawtooth", hz, 7), lp, 0.5);
          wire(lp, gain);
          break;
        }
        case "piano": {
          // A triangle with a quieter octave above it.
          wire(osc("triangle", hz), gain);
          wire(osc("sine", hz * 2), gain, 0.35);
          break;
        }
        case "bell": {
          // A sine with an inharmonic partial above it, which is what makes it ring like metal.
          wire(osc("sine", hz), gain);
          wire(osc("sine", hz * 2.76), gain, 0.3);
          break;
        }
        case "pluck": {
          // A saw whose low-pass filter closes as the note dies away.
          const lp = filter("lowpass", Math.min(hz * 8, 8000));
          lp.frequency.setValueAtTime(Math.min(hz * 8, 8000), at);
          lp.frequency.linearRampToValueAtTime(Math.max(hz, 200), end);
          wire(osc("sawtooth", hz), lp);
          wire(lp, gain);
          break;
        }
        default:
          wire(osc(instrument, hz), gain);
      }

      const peak = vol * env.peak;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(peak, at + env.attack);
      if (env.hold) gain.gain.setValueAtTime(peak, Math.max(at + env.attack, end - 0.06));
      if (env.knee) gain.gain.linearRampToValueAtTime(peak * env.knee[1], at + dur * env.knee[0]);
      gain.gain.linearRampToValueAtTime(0, end);
      gain.connect(bus);
      for (const s of sources) {
        live.add(s);
        s.start(at);
        s.stop(end + 0.01);
      }
      gains.add(gain);
      // Every source stops at the same time; free the nodes once the last one has ended.
      let remaining = sources.length;
      for (const s of sources) {
        s.onended = () => {
          live.delete(s);
          s.disconnect();
          if (--remaining > 0) return;
          gains.delete(gain);
          for (const n of nodes) n.disconnect();
        };
      }
    }

    function pump() {
      const horizon = ctx.currentTime + LOOK_AHEAD;
      while (!finished) {
        const n = next;
        if (!track.loop && n >= length) break;
        const at = t0 + n * stepLen;
        if (at >= horizon) return;
        // After a stall (a hidden tab, say) skip steps already in the past rather than playing a burst.
        if (at < ctx.currentTime) {
          next++;
          continue;
        }
        const pos = n % length;
        for (const p of track.patterns) {
          const degree = p.steps[pos % p.steps.length];
          if (degree === null || degree === undefined) continue;
          note(p.instrument, degreeToMidi(track, degree), at, stepLen * 0.9, p.volume ?? 1);
        }
        next++;
      }
      // A one-shot track ends when its last step has been queued and the clock has passed it.
      if (!track.loop && ctx.currentTime >= t0 + length * stepLen) stop();
    }

    function stop() {
      if (finished) return;
      finished = true;
      if (handle !== null) scheduler.clear(handle);
      for (const s of live) {
        s.onended = null;
        try { s.stop(); } catch { /* not started yet */ }
        s.disconnect();
      }
      for (const g of gains) g.disconnect();
      live.clear();
      gains.clear();
      bus.disconnect();
      if (liveBus === bus) liveBus = null;
      if (session === handle_) session = null;
    }

    const handle_ = { stop };
    session = handle_;
    pump();
    if (!finished) handle = scheduler.set(pump, TICK_MS);
    return handle_;
  }

  return {
    play(track) {
      const clean = validateTrack(track);
      session?.stop();
      const ctx = audio.context;
      const out = audio.output;
      if (!audio.supported || !ctx || !out || ctx.state !== "running") return;
      start(clean, ctx, out);
    },
    stop() {
      session?.stop();
    },
    get volume() {
      return volume;
    },
    set volume(v) {
      volume = Number.isFinite(v) ? clamp(v, 0, 1) : volume;
      if (liveBus) liveBus.gain.value = volume;
    },
    get playing() {
      return session !== null;
    },
  };
}

function makeNoise(ctx: Ctx): AudioBuffer {
  const buf = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate / 2)), ctx.sampleRate);
  const data = buf.getChannelData(0);
  let seed = 1;
  for (let i = 0; i < data.length; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0; // fixed seed, so the noise is the same every time
    data[i] = seed / 0x80000000 - 1;
  }
  return buf;
}

/** A pulse wave with the given duty (0.25 is the thin one), as the Fourier series of a pulse; null where the browser cannot make one. */
function makePulseWave(ctx: Ctx, duty: number): PeriodicWave | null {
  if (typeof ctx.createPeriodicWave !== "function") return null;
  const n = 48;
  const real = new Float32Array(n);
  const imag = new Float32Array(n);
  for (let k = 1; k < n; k++) {
    real[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty);
    imag[k] = (2 / (k * Math.PI)) * (1 - Math.cos(k * Math.PI * duty));
  }
  return ctx.createPeriodicWave(real, imag);
}

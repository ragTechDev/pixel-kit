import { useEffect, useSyncExternalStore } from "react";
import { createAudio, createMusic, tracks, type SoundName, type Track } from "@ragtechdev/pixel-engine/audio";
import { createSoundSystem, GESTURE_EVENTS, primeOutput } from "./soundCore";
import type { PlayEvent, PlayEventDetail } from "./play/game";

const system = createSoundSystem({
    create() {
        const audio = createAudio();
        return { audio, music: createMusic(audio) };
    },
    available: () => typeof window !== "undefined" && ("AudioContext" in window || "webkitAudioContext" in window),
    storage: typeof localStorage === "undefined" ? undefined : localStorage,
    prime: (audio) => primeOutput(audio, { navigator, Audio: typeof Audio === "undefined" ? undefined : Audio }),
    track: (name) => (tracks as Record<string, Track | undefined>)[name]
});

export const soundSupported = system.supported;
export const unlockSound = system.unlock;
export const previewSound = (name: SoundName, options?: { pitch?: number; volume?: number }) => system.preview(name, options);
export const previewTrack = system.previewTrack;
/** Whether a previewed effect or tune is sounding now. */
export const isPlaying = system.isPlaying;
export const setMuted = system.setMuted;
export const turnSoundOn = system.turnOn;
/** Pass this as `onSound` to `createPlay`. */
export const playEvent = (event: PlayEvent, detail?: PlayEventDetail) => system.playEvent(event, detail);

export const trackNames = () => Object.keys(tracks ?? {}) as Array<keyof typeof tracks>;
export const trackOf = (name: string): Track | undefined => (tracks as Record<string, Track | undefined>)[name];

/** The world's music plays while this is mounted (the Play page and its handheld): the town tune outdoors and the house tune in every interior. */
export function useWorldMusic() {
    useEffect(() => {
        system.openWorld();
        return () => system.closeWorld();
    }, []);
}

export function useMuted(): boolean {
    return useSyncExternalStore(system.subscribe, system.muted, () => true);
}

/** What the sound switch says: "off", "waiting" (on, but a browser needs a key or a tap before it can play) or "on". */
export function useSoundState(): "off" | "waiting" | "on" {
    return useSyncExternalStore(system.subscribe, system.state, () => "off");
}

/**
 * Starts the sound on a key, click or touch anywhere on the page while the caller is mounted: a browser will not start audio before one, and
 * until then the world is silent. A bare Shift or Ctrl does not count. The listeners stay for as long as the page is mounted, because a browser
 * can suspend the audio again (a background tab, an interruption on a phone) and the next gesture has to start it once more.
 */
export function useUnlockOnGesture(active = true) {
    useEffect(() => {
        if (!active) return;
        // Which event starts the audio depends on the browser (see `GESTURE_EVENTS`): every one is tried, and the system ignores the ones that do not count.
        const onGesture = (event: Event) => {
            void system.gesture({ type: event.type, key: (event as KeyboardEvent).key });
        };
        // Coming back to the page after a lock or a call, the audio may have been stopped: the switch then asks for the next tap.
        const onVisible = () => {
            if (document.visibilityState === "visible") system.recheck();
        };
        GESTURE_EVENTS.forEach((e) => window.addEventListener(e, onGesture, true));
        document.addEventListener("visibilitychange", onVisible);
        return () => {
            GESTURE_EVENTS.forEach((e) => window.removeEventListener(e, onGesture, true));
            document.removeEventListener("visibilitychange", onVisible);
        };
    }, [active]);
}

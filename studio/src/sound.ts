import { useEffect, useSyncExternalStore } from "react";
import { createAudio, createMusic, tracks, type SoundName, type Track } from "@ragtechdev/pixel-engine/audio";
import { createSoundSystem } from "./soundCore";
import type { PlayEvent } from "./play/game";

const system = createSoundSystem({
    create() {
        const audio = createAudio();
        return { audio, music: createMusic(audio) };
    },
    available: () => typeof window !== "undefined" && ("AudioContext" in window || "webkitAudioContext" in window),
    storage: typeof localStorage === "undefined" ? undefined : localStorage
});

export const soundSupported = system.supported;
export const unlockSound = system.unlock;
export const previewSound = (name: SoundName, options?: { pitch?: number; volume?: number }) => system.preview(name, options);
export const previewTrack = system.previewTrack;
export const isTrackPlaying = system.isTrackPlaying;
export const setVolume = system.setVolume;
export const volumeNow = system.volume;
export const setMuted = system.setMuted;
/** Pass this as `onSound` to `createPlay`. */
export const playEvent = (event: PlayEvent) => system.playEvent(event);

export const trackNames = () => Object.keys(tracks ?? {}) as Array<keyof typeof tracks>;
export const trackOf = (name: string): Track | undefined => (tracks as Record<string, Track | undefined>)[name];

export function useMuted(): boolean {
    return useSyncExternalStore(system.subscribe, system.muted, () => false);
}

/**
 * Starts the sound on the first key, click or touch anywhere on the page while the caller is mounted: a browser will not start audio before one,
 * and until then the world is silent. A bare Shift or Ctrl does not count, and the listeners stay until a gesture has really started the audio.
 */
export function useUnlockOnGesture(active = true) {
    useEffect(() => {
        if (!active || system.unlocked()) return;
        const events = ["pointerdown", "keydown", "touchstart"] as const;
        const remove = () => events.forEach((e) => window.removeEventListener(e, onGesture, true));
        const onGesture = (event: Event) => {
            void system.gesture({ type: event.type, key: (event as KeyboardEvent).key }).then((done) => {
                if (done) remove();
            });
        };
        events.forEach((e) => window.addEventListener(e, onGesture, true));
        return remove;
    }, [active]);
}

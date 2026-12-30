import { setMuted, soundSupported, turnSoundOn, useSoundState } from "../sound";

/**
 * The world's sound switch. It starts off, so "Sound on" is only ever shown when it is true, and turning it on is the gesture that starts the
 * audio. When it was left on from an earlier visit a browser still wants a key or a tap first, and the button says so. Left out where the
 * browser cannot make sound.
 */
export function SoundToggle({ className = "gb-exit" }: { className?: string }) {
    const state = useSoundState();
    if (!soundSupported()) return null;
    return (
        <button
            type="button"
            className={`${className} sound-toggle`}
            data-sound={state}
            aria-pressed={state !== "off"}
            aria-label="Sound"
            title={state === "waiting" ? "Press a key or tap the game to start the sound" : undefined}
            onClick={() => {
                // Pressing it while it waits for a gesture is that gesture, so it starts the sound rather than turning it off.
                if (state !== "on") void turnSoundOn();
                else setMuted(true);
            }}
        >
            {state === "off" ? "Sound off" : state === "waiting" ? "Sound on: press a key" : "Sound on"}
        </button>
    );
}

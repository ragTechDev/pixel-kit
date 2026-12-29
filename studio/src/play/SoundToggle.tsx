import { setMuted, soundSupported, unlockSound, useMuted } from "../sound";

/**
 * The world's mute switch. Turning sound on is a gesture, so it also unlocks the audio. Left out where the browser cannot make sound.
 */
export function SoundToggle({ className = "gb-exit" }: { className?: string }) {
    const muted = useMuted();
    if (!soundSupported()) return null;
    return (
        <button
            type="button"
            className={className}
            aria-pressed={!muted}
            aria-label={muted ? "Sound is off. Turn sound on" : "Sound is on. Turn sound off"}
            onClick={() => {
                if (muted) void unlockSound();
                setMuted(!muted);
            }}
        >
            {muted ? "Sound off" : "Sound on"}
        </button>
    );
}

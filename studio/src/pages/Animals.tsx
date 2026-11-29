import { useEffect, useState } from "react";
import { PixelImage } from "@ragtechdev/pixel-sprites/react";
import {
    animalChoices,
    animalCoatsFor,
    animalSize,
    animalSpecies,
    buildAnimal,
    chickenCombs,
    cowHorns,
    defaultAnimalConfig,
    dogEars,
    randomAnimal,
    resolveAnimalConfig,
    toVariant,
    walkCycle,
    type AnimalConfig,
    type HeadOrientation,
    type ResolvedAnimalConfig
} from "@ragtechdev/pixel-sprites";
import { useWidth } from "../hooks";
import { variantOf, type Route } from "../router";
import { CodeBlock, SaveMenu, VariantBar, downloadPng, downloadSvg } from "../ui";

const STORAGE_KEY = "pixel-kit-studio:animal";
const ORIENTATIONS: readonly HeadOrientation[] = ["right", "left", "front", "back"];
/** Seconds between steps of the walk. */
const STEP = 0.18;

const CHOICES = {
    comb: { title: "Comb", hint: "A rooster's crest.", options: chickenCombs },
    ears: { title: "Ears", hint: "Hanging or pricked up.", options: dogEars },
    horns: { title: "Horns", hint: "A cow with or without horns.", options: cowHorns }
} as const;

function loadLook(): AnimalConfig {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        // resolveAnimalConfig drops anything that is not in the fixed lists.
        if (saved) return resolveAnimalConfig(JSON.parse(saved));
    } catch {
        // No storage (private window, blocked): start from the default.
    }
    return {};
}

function Options<T extends string>({ title, hint, options, value, make, onPick }: { title: string; hint?: string; options: readonly T[]; value: T; make: (option: T) => ReturnType<typeof buildAnimal>; onPick: (option: T) => void }) {
    return (
        <div className="opt-section">
            <div className="h opt-title">{title}</div>
            {hint && <p className="muted opt-note">{hint}</p>}
            <div className="opt-grid">
                {options.map((o) => (
                    <button key={o} className="opt" aria-pressed={value === o} onClick={() => onPick(o)}>
                        <span className="opt-art" aria-hidden><PixelImage raster={make(o)} pixelSize={3} /></span>
                        <span>{o}</span>
                    </button>
                ))}
            </div>
        </div>
    );
}

export function AnimalsPage({ route }: { route: Route }) {
    const [cfg, setCfg] = useState<AnimalConfig>(loadLook);
    const [walking, setWalking] = useState(false);
    const [step, setStep] = useState(0);
    const [stage, stageWidth] = useWidth<HTMLDivElement>();

    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
        } catch {
            // Not remembered.
        }
    }, [cfg]);

    // The walk plays the same four poses as an avatar's.
    useEffect(() => {
        if (!walking) return;
        const id = setInterval(() => setStep((s) => (s + 1) % walkCycle.length), STEP * 1000);
        return () => clearInterval(id);
    }, [walking]);

    const look = resolveAnimalConfig(cfg);
    const shownLook: ResolvedAnimalConfig = walking ? { ...look, legPose: walkCycle[step] } : look;
    const variant = variantOf(route);
    const raster = toVariant(buildAnimal(shownLook), variant);
    const { width, height } = animalSize(look.species);
    const px = Math.max(1, Math.floor(Math.min(Math.max(stageWidth - 16, 1) / raster.width, 360 / raster.height)));
    const choose = <K extends keyof AnimalConfig>(field: K, value: AnimalConfig[K]) => setCfg((prev) => ({ ...resolveAnimalConfig(prev), [field]: value }));
    // Changing species keeps what carries over (the way it faces) and lets the rest fall back.
    const pickSpecies = (species: ResolvedAnimalConfig["species"]) => setCfg((prev) => ({ headOrientation: resolveAnimalConfig(prev).headOrientation, species }));
    const own = animalChoices[look.species] as readonly (keyof typeof CHOICES)[];

    const changed = (Object.keys(defaultAnimalConfig) as (keyof ResolvedAnimalConfig)[])
        .filter((k) => k === "species" || k === "coat" || own.includes(k as keyof typeof CHOICES) || k === "headOrientation")
        .filter((k) => k === "species" || look[k] !== (k === "coat" ? animalCoatsFor(look.species)[0] : defaultAnimalConfig[k]));
    const props = changed.map((k) => `${k}="${look[k]}"`).join(" ");

    return (
        <div className="stack">
            <p className="muted" style={{ maxWidth: 720 }}>
                Animals are drawn like avatars: from fixed masks and fixed colours, from the front, the side and the back, with the same walk poses. Each species has its own coats and choices. Your animal is saved in this browser.
            </p>
            <VariantBar route={route} native={{ width, height }} sizeLabel="Pixels" />

            <div className="creator">
                <div className="stage-col">
                    <div className="tools" style={{ marginBottom: 0 }}>
                        <button className="btn" aria-pressed={walking} onClick={() => setWalking((w) => !w)}>{walking ? "Stop walking" : "Walk"}</button>
                    </div>
                    <section className="panel stage-card" aria-label="Your animal">
                        <div ref={stage} className="stage checker" style={{ minHeight: 280, padding: 8 }}>
                            <PixelImage raster={raster} pixelSize={px} title={`Your ${look.species}`} />
                        </div>
                    </section>
                    <div className="stage-actions">
                        <button className="btn" onClick={() => setCfg(randomAnimal(look.species))}>Randomize</button>
                        <button className="btn" onClick={() => setCfg({})}>Reset</button>
                        <SaveMenu onPng={() => downloadPng(look.species, raster, 4)} onSvg={() => downloadSvg(look.species, raster, 4)} />
                    </div>
                </div>

                <section className="panel dressing" aria-label="Customise">
                    <Options title="Species" options={animalSpecies} value={look.species} make={(species) => buildAnimal({ species })} onPick={pickSpecies} />
                    <Options title="Coat" hint="Each species has its own colours." options={animalCoatsFor(look.species)} value={look.coat} make={(coat) => buildAnimal({ ...look, coat, headOrientation: "right" })} onPick={(coat) => choose("coat", coat)} />
                    {own.map((field) => (
                        <Options key={field} title={CHOICES[field].title} hint={CHOICES[field].hint} options={CHOICES[field].options as readonly string[]} value={look[field]}
                            make={(option) => buildAnimal({ ...look, [field]: option, headOrientation: "right" })} onPick={(option) => choose(field, option as never)} />
                    ))}
                    <Options title="Facing" options={ORIENTATIONS} value={look.headOrientation} make={(o) => buildAnimal({ ...look, headOrientation: o })} onPick={(o) => choose("headOrientation", o)} />
                </section>
            </div>

            <div className="panel stack">
                <span className="h">Code</span>
                <CodeBlock code={`import { Animal } from "@ragtechdev/pixel-sprites/react";\n\n<Animal ${props} pixelSize={4} />`} />
                <p className="muted">Without React, <code>buildAnimal(config)</code> returns the picture, and <code>randomAnimal("{look.species}")</code> a random one. For a walk, step <code>legPose</code> through <code>walkCycle</code>, as for an avatar.</p>
            </div>
        </div>
    );
}

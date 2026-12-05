import { useEffect, useMemo, useRef, useState } from "react";
import {
    DEFAULT_LIGHT,
    SHADOW_ALPHA,
    TILE_SIZE,
    avatarShadow,
    defineMap,
    mapDrawables,
    mapTileSize,
    placeAvatar,
    quantizeLight,
    randomAvatar,
    setLight,
    sunLight,
    townTileset,
    type AvatarConfig,
    type Light,
    type Raster
} from "@ragtechdev/pixel-sprites";
import { drawRaster } from "@ragtechdev/pixel-sprites/canvas";
import { useWidth } from "../hooks";
import { CodeBlock } from "../ui";

/** A small camp to light: a house, a tent, trees, a box, a kettle and two people, on grass. */
const rows = Array.from({ length: 8 }, () => "g".repeat(12));
const map = defineMap(
    townTileset,
    rows,
    [
        { id: "tree", x: 20, y: 1 },
        { id: "tree", x: 21, y: 8 },
        { id: "box", x: 12, y: 3 },
        { id: "kettle", x: 8, y: 11 }
    ],
    [{ config: {}, x: 1, y: 2 }],
    [{ config: {}, x: 14, y: 9 }]
);
const people: { look: AvatarConfig; x: number; y: number }[] = [
    { look: randomAvatar(), x: 10, y: 7 },
    { look: randomAvatar(), x: 5, y: 10 }
];

function draw(ctx: CanvasRenderingContext2D, light: Light, shadeToo: boolean, scale: number) {
    // Shading is drawn into the pictures and snaps to eight directions; shadows follow the light exactly.
    setLight(shadeToo ? light : DEFAULT_LIGHT);
    const { width, height } = mapTileSize(map);
    ctx.clearRect(0, 0, width * TILE_SIZE * scale, height * TILE_SIZE * scale);
    const drawables = mapDrawables(map, "summer", undefined, { light });
    drawRaster(ctx, drawables.ground, 0, 0, scale);
    ctx.globalAlpha = SHADOW_ALPHA;
    for (const s of drawables.shadows) drawRaster(ctx, s.raster, s.x * scale, s.y * scale, scale);
    for (const p of people) {
        const shadow = avatarShadow(p.look, "down", light);
        if (shadow) drawRaster(ctx, shadow.raster, (p.x * TILE_SIZE + shadow.x) * scale, (p.y * TILE_SIZE + shadow.y) * scale, scale);
    }
    ctx.globalAlpha = 1;
    const things: { sortY: number; raster: Raster; x: number; y: number }[] = [
        ...drawables.standing.map((d) => ({ sortY: d.sortY, raster: d.raster, x: d.x, y: d.y })),
        ...people.map((p) => {
            const at = placeAvatar(p.look, "down");
            return { sortY: (p.y + 1) * TILE_SIZE, raster: at.raster, x: p.x * TILE_SIZE + at.x, y: p.y * TILE_SIZE + at.y };
        })
    ].sort((a, b) => a.sortY - b.sortY);
    for (const t of things) drawRaster(ctx, t.raster, t.x * scale, t.y * scale, scale);
}

const clock = (hour: number) => `${String(Math.floor(hour)).padStart(2, "0")}:${String(Math.round((hour % 1) * 60)).padStart(2, "0")}`;

export function LightPage() {
    const [mode, setMode] = useState<"sun" | "manual">("sun");
    const [hour, setHour] = useState(15);
    const [azimuth, setAzimuth] = useState(DEFAULT_LIGHT.azimuth);
    const [elevation, setElevation] = useState(DEFAULT_LIGHT.elevation);
    const [shadeToo, setShadeToo] = useState(true);
    const [playing, setPlaying] = useState(false);
    const [stage, stageWidth] = useWidth<HTMLDivElement>();
    const canvas = useRef<HTMLCanvasElement>(null);
    const { width, height } = mapTileSize(map);
    const scale = Math.max(1, Math.min(6, Math.floor(stageWidth / (width * TILE_SIZE))));

    // A day goes by in about twenty seconds.
    useEffect(() => {
        if (!playing) return;
        const timer = window.setInterval(() => setHour((h) => (h >= 19 ? 5 : h + 0.1)), 80);
        return () => window.clearInterval(timer);
    }, [playing]);

    const exact: Light = mode === "sun" ? sunLight(hour) : { azimuth, elevation };
    // The sun is snapped a little, so a moving light reuses the shadows it has already made.
    const light = useMemo(() => quantizeLight(exact, 3, 2), [exact.azimuth, exact.elevation]);

    useEffect(() => {
        const ctx = canvas.current?.getContext("2d");
        if (!ctx) return;
        ctx.imageSmoothingEnabled = false;
        draw(ctx, light, shadeToo, scale);
    }, [light, shadeToo, scale]);
    // Other pages show the art in its own light.
    useEffect(() => () => setLight(DEFAULT_LIGHT), []);

    return (
        <div className="stack">
            <div>
                <h1 className="h" style={{ fontSize: 18 }}>Light</h1>
                <p className="muted" style={{ maxWidth: 720, marginTop: 4 }}>
                    One light for the whole scene. Every object, building, tent and character casts a shadow on the ground, as long as it is tall and as the light is low, and the art
                    is shaded to face the light. Move the sun through the day or set the direction by hand.
                </p>
            </div>
            <div className="tools">
                <label>
                    Light
                    <button className="chip" aria-pressed={mode === "sun"} onClick={() => setMode("sun")}>Sun</button>
                    <button className="chip" aria-pressed={mode === "manual"} onClick={() => setMode("manual")}>By hand</button>
                </label>
                {mode === "sun" ? (
                    <>
                        <label>
                            Time {clock(hour)}
                            <input type="range" min={5} max={19} step={0.05} value={hour} aria-label="Time of day" onChange={(e) => setHour(Number(e.target.value))} />
                        </label>
                        <button className="chip" aria-pressed={playing} onClick={() => setPlaying(!playing)}>{playing ? "Pause" : "Play the day"}</button>
                    </>
                ) : (
                    <>
                        <label>
                            Direction {Math.round(azimuth)}°
                            <input type="range" min={0} max={359} step={1} value={azimuth} aria-label="Direction the light comes from" onChange={(e) => setAzimuth(Number(e.target.value))} />
                        </label>
                        <label>
                            Height {Math.round(elevation)}°
                            <input type="range" min={6} max={90} step={1} value={elevation} aria-label="Height of the light" onChange={(e) => setElevation(Number(e.target.value))} />
                        </label>
                    </>
                )}
                <label>
                    <input type="checkbox" checked={shadeToo} onChange={(e) => setShadeToo(e.target.checked)} />
                    Shade the art by the light
                </label>
            </div>
            <p className="muted">
                The light comes from {Math.round(light.azimuth)}° (0 is the top of the picture, 90 the right) and stands {Math.round(light.elevation)}° high.
                Shading snaps to eight directions; shadows follow the light exactly.
            </p>
            <div ref={stage} className="scroll-stage">
                <canvas ref={canvas} width={width * TILE_SIZE * scale} height={height * TILE_SIZE * scale} style={{ imageRendering: "pixelated", maxWidth: "100%" }} role="img" aria-label="A camp lit by the light above" />
            </div>
            <CodeBlock
                code={`import { castShadow, avatarShadow, mapDrawables, quantizeLight, setLight, sunLight, SHADOW_ALPHA } from "@ragtechdev/pixel-sprites";

const light = sunLight(15.5);              // { azimuth, elevation }: east at sunrise, south at noon, west at sunset
setLight(light);                           // shade avatars, objects, buildings and icons to face it (snaps to 8 directions)
const { ground, shadows, standing } = mapDrawables(map, "summer", undefined, { light: quantizeLight(light) });
// draw ground, then shadows at SHADOW_ALPHA, then everything that stands
const shadow = castShadow(raster, { light, height: 24 });   // any picture, as tall as you say
const mine = avatarShadow(avatarConfig, "down", light);     // a character's, from their tile's corner`}
            />
        </div>
    );
}

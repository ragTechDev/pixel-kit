import { useEffect, useMemo, useRef, useState } from "react";
import {
    DEFAULT_LIGHT,
    SHADOW_ALPHA,
    TILE_SIZE,
    avatarShadow,
    buildDarkness,
    buildSceneShadows,
    buildTentWalls,
    buildGlow,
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
    type PointLight,
    type Raster
} from "@ragtechdev/pixel-sprites";
import { drawRaster } from "@ragtechdev/pixel-sprites/canvas";
import { useWidth } from "../hooks";
import { CodeBlock } from "../ui";

/**
 * A small camp to light, with everything close together so that shadows fall on each other: two tents, a box and a kettle beside them, a tree
 * and two people, one beside each side of the first tent.
 */
const rows = Array.from({ length: 5 }, () => "g".repeat(7));
const map = defineMap(
    townTileset,
    rows,
    [
        { id: "tree", x: 1, y: 2 },
        { id: "box", x: 10, y: 5 },
        { id: "kettle", x: 9, y: 7 }
    ],
    [],
    [
        { config: {}, x: 4, y: 3 },
        { config: { color: "blue" }, x: 10, y: 7 }
    ]
);
const people: { look: AvatarConfig; x: number; y: number }[] = [
    { look: randomAvatar(), x: 3, y: 5 },
    { look: randomAvatar(), x: 8, y: 4 }
];

function draw(ctx: CanvasRenderingContext2D, light: Light, shadeToo: boolean, onThings: boolean, scale: number) {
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
    // Shadows on things: a person walking past a tent shades its front, a tent shades the box beside it. The ground already has its own.
    const onto = onThings
        ? buildSceneShadows({ width: width * TILE_SIZE, height: height * TILE_SIZE, sun: light, ground: false, casters: things.map((t) => ({ raster: t.raster, x: t.x, y: t.y, depth: t.raster.width >= 48 ? 24 : 8 })) }).onCaster
        : [];
    things.forEach((t, i) => {
        drawRaster(ctx, t.raster, t.x * scale, t.y * scale, scale);
        const on = onto[i];
        if (on) {
            ctx.globalAlpha = SHADOW_ALPHA + 0.1;
            drawRaster(ctx, on, t.x * scale, t.y * scale, scale);
            ctx.globalAlpha = 1;
        }
    });
}

/** A small room to light from inside: a lamp hangs in it, and everything in it throws a shadow away from the lamp. */
const roomMap = defineMap(
    townTileset,
    Array.from({ length: 3 }, () => "g".repeat(4)),
    [
        { id: "box", x: 6, y: 4 },
        { id: "kettle", x: 3, y: 4 },
        { id: "box", x: 1, y: 2 }
    ],
    [],
    []
);

const ROOM = { width: 128, height: 96, wall: 28, side: 5, gapFrom: 48, gapTo: 80 } as const;
const roomPeople: { look: AvatarConfig; x: number; y: number }[] = [
    { look: randomAvatar(), x: 5, y: 3 },
    { look: randomAvatar(), x: 3, y: 3 }
];

function drawRoom(ctx: CanvasRenderingContext2D, lamps: PointLight[], ambient: number, scale: number) {
    setLight(DEFAULT_LIGHT);
    const { width, height } = mapTileSize(roomMap);
    const w = width * TILE_SIZE;
    const h = height * TILE_SIZE;
    ctx.clearRect(0, 0, w * scale, h * scale);
    const drawables = mapDrawables(roomMap, "summer");
    drawRaster(ctx, drawables.ground, 0, 0, scale);
    const walls = buildTentWalls({ ...ROOM, color: "canvas" });
    drawRaster(ctx, walls.back, 0, 0, scale);
    // Everything that stands is a cut-out on its foot line: the objects and the people.
    const things = [
        ...drawables.standing.map((d) => ({ raster: d.raster, x: d.x, y: d.y, sortY: d.sortY })),
        ...roomPeople.map((p) => {
            const at = placeAvatar(p.look, "down");
            return { raster: at.raster, x: p.x * TILE_SIZE + at.x, y: p.y * TILE_SIZE + at.y, sortY: (p.y + 1) * TILE_SIZE };
        })
    ].sort((a, b) => a.sortY - b.sortY);
    // One set of shadows per lamp: on the floor and wall, then on each thing that another thing is in front of.
    const sets = lamps.map((lamp) =>
        buildSceneShadows({ light: lamp, width: w, height: h, wallY: ROOM.wall, casters: things.map((t) => ({ raster: t.raster, x: t.x, y: t.y })) })
    );
    // The floor and the back wall take the shadows, not the thin side walls.
    ctx.save();
    ctx.beginPath();
    ctx.rect(ROOM.side * scale, 0, (ROOM.width - 2 * ROOM.side) * scale, h * scale);
    ctx.clip();
    ctx.globalAlpha = SHADOW_ALPHA + 0.1;
    for (const set of sets) if (set.surface) drawRaster(ctx, set.surface, 0, 0, scale);
    ctx.restore();
    things.forEach((t, i) => {
        drawRaster(ctx, t.raster, t.x * scale, t.y * scale, scale);
        ctx.globalAlpha = SHADOW_ALPHA + 0.1;
        for (const set of sets) {
            const on = set.onCaster[i];
            if (on) drawRaster(ctx, on, t.x * scale, t.y * scale, scale);
        }
        ctx.globalAlpha = 1;
    });
    drawRaster(ctx, walls.front, 0, 0, scale);
    for (const lamp of lamps)
        drawRaster(ctx, buildGlow(lamp, { intensity: 0.4 + ambient * 0.6 }), (lamp.x - lamp.radius) * scale, (lamp.y - lamp.radius) * scale, scale);
    drawRaster(ctx, buildDarkness(w, h, lamps, { ambient }), 0, 0, scale);
}

function RoomLight() {
    const [x, setX] = useState(64);
    const [y, setY] = useState(40);
    const [lampHeight, setLampHeight] = useState(40);
    const [radius, setRadius] = useState(56);
    const [second, setSecond] = useState(false);
    const [x2, setX2] = useState(16);
    const [y2, setY2] = useState(72);
    const [ambient, setAmbient] = useState(0.7);
    const [stage, stageWidth] = useWidth<HTMLDivElement>();
    const canvas = useRef<HTMLCanvasElement>(null);
    const { width, height } = mapTileSize(roomMap);
    const scale = Math.max(1, Math.min(6, Math.floor(stageWidth / (width * TILE_SIZE))));
    useEffect(() => {
        const ctx = canvas.current?.getContext("2d");
        if (!ctx) return;
        ctx.imageSmoothingEnabled = false;
        const lamps: PointLight[] = [{ x, y, height: lampHeight, radius }];
        if (second) lamps.push({ x: x2, y: y2, height: lampHeight, radius, color: "#ffb36b" });
        drawRoom(ctx, lamps, ambient, scale);
    }, [x, y, x2, y2, second, lampHeight, radius, ambient, scale]);
    return (
        <div className="stack">
            <h2 className="h" style={{ fontSize: 16 }}>Indoors: a point light</h2>
            <p className="muted" style={{ maxWidth: 720 }}>
                A lamp has a place, so shadows fan away from it, a tall thing throws a long one that climbs the back wall, and one thing can throw its shadow on another. Its glow is warm and fades into the dark of the
                room; the darker the room, the more the lamp matters. Add a second lamp: each throws its own shadows. Slide the room from daylight to night.
            </p>
            <div className="tools">
                <label>Lamp across {x}<input type="range" min={0} max={width * TILE_SIZE} value={x} aria-label="Lamp across" onChange={(e) => setX(Number(e.target.value))} /></label>
                <label>Lamp down {y}<input type="range" min={0} max={height * TILE_SIZE} value={y} aria-label="Lamp down" onChange={(e) => setY(Number(e.target.value))} /></label>
                <label>Hangs at {lampHeight}<input type="range" min={12} max={80} value={lampHeight} aria-label="Lamp height" onChange={(e) => setLampHeight(Number(e.target.value))} /></label>
                <label>Reach {radius}<input type="range" min={16} max={120} value={radius} aria-label="Lamp reach" onChange={(e) => setRadius(Number(e.target.value))} /></label>
                <label><input type="checkbox" checked={second} onChange={(e) => setSecond(e.target.checked)} />Second lamp</label>
                {second && (
                    <>
                        <label>Second across {x2}<input type="range" min={0} max={width * TILE_SIZE} value={x2} aria-label="Second lamp across" onChange={(e) => setX2(Number(e.target.value))} /></label>
                        <label>Second down {y2}<input type="range" min={0} max={height * TILE_SIZE} value={y2} aria-label="Second lamp down" onChange={(e) => setY2(Number(e.target.value))} /></label>
                    </>
                )}
                <label>Dark {Math.round(ambient * 100)}%<input type="range" min={0.1} max={0.9} step={0.05} value={ambient} aria-label="How dark the room is" onChange={(e) => setAmbient(Number(e.target.value))} /></label>
            </div>
            <div ref={stage} className="scroll-stage">
                <canvas ref={canvas} width={width * TILE_SIZE * scale} height={height * TILE_SIZE * scale} style={{ imageRendering: "pixelated", maxWidth: "100%" }} role="img" aria-label="A room lit by a lamp" />
            </div>
            <CodeBlock
                code={`import { buildDarkness, buildGlow, buildSceneShadows } from "@ragtechdev/pixel-sprites";

const lamp = { x: 64, y: 40, height: 40, radius: 56 };
const { surface, onCaster } = buildSceneShadows({ light: lamp, width, height, wallY: 28, casters });   // casters: [{ raster, x, y }]
// draw surface (floor and back wall) at SHADOW_ALPHA, then each caster, then onCaster[i] over it: shadows fall on the floor, the wall and each other
drawRaster(ctx, buildGlow(lamp), lamp.x - lamp.radius, lamp.y - lamp.radius);
drawRaster(ctx, buildDarkness(width, height, [lamp], { ambient: 0.7 }), 0, 0);   // night strong, day faint`}
            />
        </div>
    );
}

const clock = (hour: number) => `${String(Math.floor(hour)).padStart(2, "0")}:${String(Math.round((hour % 1) * 60)).padStart(2, "0")}`;

export function LightPage() {
    const [mode, setMode] = useState<"sun" | "manual">("sun");
    const [hour, setHour] = useState(7.5);
    const [azimuth, setAzimuth] = useState(DEFAULT_LIGHT.azimuth);
    const [elevation, setElevation] = useState(DEFAULT_LIGHT.elevation);
    const [shadeToo, setShadeToo] = useState(true);
    const [onThings, setOnThings] = useState(true);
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
        draw(ctx, light, shadeToo, onThings, scale);
    }, [light, shadeToo, onThings, scale]);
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
                <label>
                    <input type="checkbox" checked={onThings} onChange={(e) => setOnThings(e.target.checked)} />
                    Shadows on tents and things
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
            <RoomLight />
        </div>
    );
}

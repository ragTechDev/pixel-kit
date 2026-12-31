import { useMemo, useState } from "react";
import { PixelImage } from "@ragtechdev/pixel-sprites/react";
import { TILE_SIZE, defaultTileTheme, tileEdges, type TileEdges, buildMap, defineMap, mapTileSize, toMapVariant } from "@ragtechdev/pixel-sprites";
import { useWidth } from "../hooks";
import { damageOf, setQuery, worldKeys, themeOf, tileColorsOf, variantOf, type Route } from "../router";
import { cleanName, freshName } from "../seed";
import { defaultKind, defaultSize, generateWorld, kindLabels, sizeLabels, worldCode, worldFromQuery, worldKinds, worldQuery, worldSizes, type WorldKind, type WorldSize } from "../worldGenerator";
import { CustomColours } from "../CustomColours";
import { recolor, type ColorMap } from "../recolor";
import { Chips, CodeBlock, TileColours, VariantBar } from "../ui";
import { worlds, type WorldName } from "../worlds";

const MAX_FIT = 24;

export function WorldsPage({ route }: { route: Route }) {
    const [name, setName] = useState<WorldName>("Town");
    // undefined means "fit": the biggest whole number of screen pixels per art pixel that fits the screen.
    const [zoom, setZoom] = useState<number | undefined>(undefined);
    const [edges, setEdges] = useState<TileEdges>("hard");
    const [stage, stageWidth] = useWidth<HTMLDivElement>();
    const theme = themeOf(route);
    const variant = variantOf(route);
    // A world made from a seed name in the address. A bad name, kind or size in a link gives no world, so the page shows the sample map.
    const settings = worldFromQuery(route.query);
    const generated = useMemo(() => settings && generateWorld(settings), [settings?.name, settings?.kind, settings?.size]);
    const [draft, setDraft] = useState<{ kind: WorldKind; size: WorldSize }>({ kind: defaultKind, size: defaultSize });
    const kind = settings?.kind ?? draft.kind;
    const span = settings?.size ?? draft.size;
    const [typed, setTyped] = useState("");
    // The generated worlds have no damage to show: the sample maps do.
    const damage = generated ? undefined : damageOf(route);
    // Every building and object on the map, damaged the same way: the map is made again with `damage` on each.
    const whole = generated?.map ?? worlds[name];
    const map = useMemo(
        () => damage === undefined ? whole : defineMap(whole.tileset, whole.rows, whole.objects.map((o) => ({ ...o, damage })), whole.buildings.map((b) => ({ ...b, config: { ...b.config, damage } })), whole.tents.map((t) => ({ ...t, config: { ...t.config, damage: "ruin" as const } }))),
        [whole, damage]
    );
    const colors = tileColorsOf(route);
    const full = buildMap(map, theme, colors, { edges });
    const mapped = toMapVariant(full, variant);
    // These pickers recolour the picture and what you save; the code above only has the tile colours and seasons.
    const [edits, setEdits] = useState<{ key: string; colours: ColorMap }>({ key: "", colours: {} });
    // Single-colour edits belong to the map they were made on, however the map changed (a button, Back or a new link).
    const mapKey = generated ? `${settings!.name}/${settings!.kind}/${settings!.size}` : name;
    const custom = edits.key === mapKey ? edits.colours : {};
    const setCustom = (colours: ColorMap) => setEdits({ key: mapKey, colours });
    const raster = recolor(mapped, custom);
    const tiles = mapTileSize(map);

    // Zoom is measured against the full-size map, so changing the pixels per tile changes how
    // coarse the art is, not how big the map is on screen: 8 per tile is drawn at twice the pixel size.
    const coarseness = TILE_SIZE / (variant.size ?? TILE_SIZE);
    const fitted = Math.max(1, Math.min(MAX_FIT, Math.floor(stageWidth / full.width)));
    const pixelSize = (zoom ?? fitted) * coarseness;
    const overflows = pixelSize * raster.width > stageWidth && stageWidth > 0;
    const make = (next: { name?: string; kind?: WorldKind; size?: WorldSize }) => {
        const seedName = cleanName(next.name ?? (typed || settings?.name) ?? "") || freshName();
        const chosen = { kind: next.kind ?? kind, size: next.size ?? span };
        setDraft(chosen);
        setQuery(route, worldQuery({ name: seedName, ...chosen }));
        if (next.name !== undefined) setTyped("");
    };
    const options = [edges !== "hard" && `edges="${edges}"`, variant.size && `size={${variant.size}}`, variant.bits && `bits={${variant.bits}}`, variant.palette && `palette="${variant.palette}"`].filter(Boolean) as string[];

    return (
        <div className="stack">
            <div>
                <h1 className="h" style={{ fontSize: 18 }}>Worlds</h1>
                <p className="muted" style={{ maxWidth: 720, marginTop: 4 }}>
                    A map is one character per block of terrain, with objects placed on top. A palette recolours the whole map at once.
                </p>
            </div>
            <div>
                <div className="tools" style={{ marginBottom: 8 }}>
                    <Chips label="Map" value={generated ? undefined : name} options={Object.keys(worlds) as WorldName[]} onPick={(n) => { if (!n) return; setName(n); setTyped(""); if (settings) setDraft({ kind: settings.kind, size: settings.size }); if (worldKeys.some((k) => route.query.has(k))) setQuery(route, { world: undefined, kind: undefined, span: undefined }); }} nativeLabel={false} />
                </div>
                <div className="tools" style={{ marginBottom: 8 }}>
                    <Chips label="Kind" value={kind} options={worldKinds} show={(k) => kindLabels[k]} onPick={(k) => { if (!k) return; if (settings) make({ kind: k }); else setDraft({ ...draft, kind: k }); }} nativeLabel={false} />
                    <Chips label="Size" value={span} options={worldSizes} show={(z) => sizeLabels[z]} onPick={(z) => { if (!z) return; if (settings) make({ size: z }); else setDraft({ ...draft, size: z }); }} nativeLabel={false} />
                </div>
                <form className="tools" style={{ marginBottom: 8 }} onSubmit={(e) => { e.preventDefault(); if (!typed || cleanName(typed)) make({ name: cleanName(typed) || freshName() }); }}>
                    <button type="submit" className="btn primary">Generate world</button>
                    <label>Seed name
                        <input aria-describedby="seed-hint" className="search" style={{ width: 240, maxWidth: "100%" }} type="text" maxLength={40} placeholder={settings?.name ?? "amber-fox-lantern"} value={typed} onChange={(e) => setTyped(e.target.value)} />
                    </label>
                    <span id="seed-hint" className="muted" role="status">{typed && !cleanName(typed) ? "Use the letters a to z or digits." : ""}</span>
                    {!settings && <span className="muted">Kind and Size apply to the next world you generate.</span>}
                </form>
                <VariantBar route={route} themes damage={!generated} native={{ width: 16, height: 16 }} sizeLabel="Pixels per tile" />
                <div className="tools" style={{ marginBottom: 8 }}>
                    <Chips label="Borders" value={edges === "hard" ? undefined : edges} options={tileEdges.filter((e) => e !== "hard")} onPick={(e) => setEdges(e ?? "hard")} nativeLabel="Hard" />
                </div>
                <TileColours route={route} />
                <div className="tools" style={{ marginBottom: 0 }}>
                    <Chips label="Zoom" value={zoom} options={[1, 2, 3, 4] as const} show={(z) => `${z}x`} nativeLabel={`Fit (${fitted}x)`} onPick={setZoom} />
                </div>
            </div>
            <div className="panel">
                <div className="row" style={{ justifyContent: "space-between", marginBottom: 12 }}>
                    <span className="h">{generated ? `${kindLabels[generated.kind]}: ${settings!.name}` : name}</span>
                    <span className="muted">{generated && `Start at tile (${generated.start.x}, ${generated.start.y}). `}{tiles.width} x {tiles.height} tiles, {raster.width} x {raster.height} px</span>
                </div>
                <div className="stage world-stage checker">
                    <div ref={stage} className="world-fit">
                        <PixelImage raster={raster} pixelSize={pixelSize} title={`${generated ? settings!.name : name} map`} />
                    </div>
                </div>
                {overflows && <p className="muted" style={{ marginTop: 8 }}>Drag to pan, or choose Fit to see the whole map.</p>}
            </div>
            <div className="panel">
                <CustomColours raster={mapped} map={custom} onChange={setCustom} />
            </div>
            <div className="panel stack">
                <span className="h">Code</span>
                <CodeBlock code={`import { World } from "@ragtechdev/pixel-sprites/react";
${generated ? worldCode(generated) : `import { defineMap, townTileset } from "@ragtechdev/pixel-sprites";

const map = defineMap(townTileset, ["ggg", "gpg"], [{ id: "tree", x: 0, y: 0${damage ? `, damage: "${damage}"` : ""} }]);`}

<World map={map}${[theme === defaultTileTheme ? "" : `theme="${theme}"`, colors && `colors={{ ${Object.entries(colors).map(([g, hex]) => `${g}: "${hex}"`).join(", ")} }}`, ...options, `pixelSize={${pixelSize}}`].filter(Boolean).map((p) => ` ${p}`).join("")} />`} />
            </div>
        </div>
    );
}

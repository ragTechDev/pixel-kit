import { avatarEatCycle, avatarSleepCycle, defineMap, mapDrawables, mapTileSize, objectInfo, produceLimits, randomAvatar, tileSeasons, TILE_SIZE, type AnimalGrass, type AvatarConfig, type AvatarFrame, type Box, type ObjectId, type PlacedObject, type Raster, type TileMap } from "@ragtechdev/pixel-sprites";
import { drawRaster } from "@ragtechdev/pixel-sprites/canvas";
import { createCamera, createCarry, createGame, createPopups, createMover, isOpen, legPoseOf, overlaps, type Camera, type Direction, type Game, type Mover, type Scene } from "@ragtechdev/pixel-engine";
import { createHerd, type Critter, type Herd } from "./herd";
import { heroLook, places, start, type Npc, type Place, type PlaceId, type Spawn } from "./maps";
import { avatarFrame, bittenObject, trimmedIcon, trimmedObject, type Trimmed } from "./sprites";
import { drawMenu, menu, plateOf } from "./menu";

export interface View {
    readonly width: number;
    readonly height: number;
}

/** The picture on a page: 15 by 9 tiles. */
export const DESKTOP_VIEW: View = { width: 240, height: 144 };
/** The picture on a handheld: 10 by 9 tiles, the resolution of a classic handheld's screen. */
export const HANDHELD_VIEW: View = { width: 160, height: 144 };

/** Seconds a place takes to fade in. */
const FADE = 0.3;
/** Holding B walks this much faster. */
const RUN = 2;
/** An avatar is a tile and a half tall, so it stands this many pixels above its tile. */
const LIFT = 8;
const BACKDROP = "#1e1e2e";
/** The grass a grazing cow eats, for the season: fresh and bright in spring, green in summer, going olive in autumn and dry in winter. */
const seasonGrass: Record<string, AnimalGrass> = { spring: "lime", summer: "green", autumn: "olive", winter: "hay" };

/** Seconds between two bumps while a direction is held against something solid, so holding a key against a wall does not machine-gun. */
const BUMP_GAP = 0.6;

const OPPOSITE: Record<Direction, Direction> = { up: "down", down: "up", left: "right", right: "left" };

export interface PlayOptions {
    /** A tile palette name (`tileThemes`). Read on every frame, so it can change while playing. */
    theme: string;
    /** Called when the player changes the season from inside the world (START), so a page can keep its own copy in step. */
    onTheme?: (theme: string) => void;
    /**
     * Called when something happens that a page may want to sound: a footstep as a foot lands, a door, a change of season, and what the hero does
     * with things and characters (see `PlayEvent`). The world makes no sound itself and knows nothing of audio, so a page that wants sound passes
     * this, and a headless test or a page with sound off does not.
     */
    onSound?: (event: PlayEvent, detail?: PlayEventDetail) => void;
}

/**
 * What the world reports through `onSound`. `step` fires on the frame a foot lands in the hero's walk (the same frame the avatar draws
 * `contactLeft` or `contactRight`), so running steps faster. `bump` is walking into something solid (water, a tree, a wall, a character, the edge
 * of the map), at most once every 0.6 s while a key is held. `talk` is speaking to a character, `give` handing one the held item, `pet` a
 * heart or a comment from an animal, `feed` an animal taking food, `pickup` taking a crop or a tree's fruit, `putdown` setting the held item
 * down, `eat` a bite, `menu` opening the till's menu, `order` choosing a dish, and `place` the hero arriving in a map (at the start and
 * after every door), with `detail.place` its id, so a page can change the music.
 */
export type PlayEvent = "step" | "door" | "season" | "talk" | "give" | "pet" | "feed" | "pickup" | "putdown" | "eat" | "menu" | "order" | "bump" | "place";

/** Extra for an event: which foot a `step` is, so a page can vary its pitch from one foot to the other. */
export interface PlayEventDetail {
    foot?: "left" | "right";
    /** For `place`: the id of the map the hero is now in. */
    place?: string;
}

export interface Play {
    readonly game: Game<CanvasRenderingContext2D>;
    readonly hero: Mover;
    readonly camera: Camera;
    readonly options: PlayOptions;
    /** Size of the picture in game pixels. */
    readonly view: View;
    /** The place the hero is in. */
    place(): PlaceId;
    /** Which way a character is facing. Characters start facing down and turn when the hero speaks to them. */
    facing(npc: Npc): Direction;
    /** Gives the hero and every character a new random look. */
    randomize(): void;
    /** The map of the place the hero is in, as it is now: what has been picked is gone. */
    map(): TileMap;
    /** What the hero is holding (or picking up), if anything. */
    carrying(): ObjectId | undefined;
    /** The animals in the pen of the place the hero is in, where they are now. */
    critters(): readonly Critter[];
    /** What the hero is doing with their face: dozing, chewing a bite, or awake. */
    mood(): "awake" | "napping" | "eating";
    /** The dish being chosen from the menu, as an index into `menu`, while the menu is open. */
    ordering(): number | undefined;
}

/** What the hero holds. A plate of food is eaten in two bites, so it remembers how many are gone. */
interface Held {
    id: ObjectId;
    bites: number;
}

/** Seconds the hero is busy with one bite. */
const BITE = 0.4;
/** Seconds left alone before the hero dozes off, and how long each frame of that and of a chew lasts. */
const NAP_AFTER = 20;
const NAP_STEP = 0.6;
const CHEW_STEP = 0.2;
/** A blink: how long the eyes are shut, and the gap between blinks, which differs from one person to the next so they do not all blink together. */
const BLINK_TIME = 0.14;
const blinking = (clock: number, who: number) => (clock + who * 1.3) % (3.4 + 0.5 * (who % 3)) < BLINK_TIME;

/**
 * What a crop or a tree gives when it is picked, and what is left in its place. A tree or a bush (tomato, corn) carries a count of fruit and gives
 * one at a time, and with none left it stays, bare. The other crops give their vegetable and are gone.
 */
function harvest(o: PlacedObject): { item: ObjectId; left: PlacedObject | null } | undefined {
    const limit = produceLimits[o.id];
    // A tree or a bush carries a count of fruit: picking takes one, and when none are left it bears nothing. A tomato or corn plant stays in the
    // field, bare; the other crops come up whole.
    if (limit !== undefined) {
        const bush = o.id.startsWith("crop_");
        const stock = Math.min(o.count ?? limit, limit);
        const ripe = bush ? o.bearing !== "none" : (o.stage ?? "mature") === "mature" && o.bearing === "fruit";
        if (!ripe || stock <= 0) return undefined;
        const item = (bush ? `veg_${o.id.slice(5)}` : `fruit_${o.crop ?? "apple"}`) as ObjectId;
        return { item, left: stock === 1 ? { ...o, count: 0, bearing: "none" } : { ...o, count: stock - 1 } };
    }
    if (o.id.startsWith("crop_")) return { item: `veg_${o.id.slice(5)}` as ObjectId, left: null };
    return undefined;
}

/**
 * A small world to try the sprites and the engine together: a town and the inside of two buildings (a restaurant and a grocer), joined by
 * doors. The hero walks freely, a pixel at a time, right up to the outline of water, trees, walls and other
 * characters, behind a building (its roof covers them) and through a door to warp. A speaks to the character in front (they turn to face you) or, in front of a crop or a tree bearing fruit, picks it
 * and holds it (the engine's `createCarry`), and a heart (if the hero was holding something, which is given away) or a comment appears over a character (`createPopups`), holding B runs, and START changes the season. Nothing here knows about React or the page.
 */
export function createPlay(options: PlayOptions = { theme: "summer" }, view: View = DESKTOP_VIEW): Play {
    const hero = createMover({ x: start.spawn.x * TILE_SIZE, y: start.spawn.y * TILE_SIZE, facing: start.spawn.facing, assist: 3 });
    const camera = createCamera(view, mapPixels(places[start.place]));
    const turned = new Map<Npc, Direction>();
    // What has been picked is gone from the map, so each place keeps its own map as it is now.
    const maps = new Map<PlaceId, TileMap>();
    const carry = createCarry<Held>();
    // The menu is open while this is a number (the dish chosen); the hero stands still, and the world waits.
    let choosing: number | undefined;
    // Seconds left of a bite.
    let chewing = 0;
    // Time in the world, for the blinks; and the seconds the hero has been left alone and whether that has put them to sleep.
    let clock = 0;
    let alone = 0;
    let napping = false;
    let napClock = 0;
    // Pictures that appear over a character for a moment: a comment when the hero speaks to them, a heart when the hero holds something for them.
    const popups = createPopups<Trimmed>();
    // The animals of each place's pens, which keep wandering where they were.
    const herds = new Map<PlaceId, Herd[]>();
    const herdsOf = (place: Place) => {
        let found = herds.get(place.id);
        if (!found) {
            found = (place.pens ?? []).map((pen) => createHerd(pen));
            herds.set(place.id, found);
        }
        return found;
    };
    const facing = (npc: Npc): Direction => turned.get(npc) ?? "down";
    let current: PlaceId = start.place;
    // The looks are this world's own, so a new random one changes nothing for another world made from the same maps.
    let heroLookNow: AvatarConfig = heroLook;
    const npcLooks = new Map<Npc, AvatarConfig>();
    const lookOf = (npc: Npc) => npcLooks.get(npc) ?? npc.look;
    const randomize = () => {
        heroLookNow = randomAvatar();
        for (const place of Object.values(places)) for (const npc of place.npcs) npcLooks.set(npc, randomAvatar());
    };

    const nextSeason = () => {
        const next = tileSeasons[(tileSeasons.indexOf(options.theme as (typeof tileSeasons)[number]) + 1) % tileSeasons.length];
        options.theme = next;
        options.onTheme?.(next);
        options.onSound?.("season");
    };
    // The leg frame the hero was last drawn in while walking (undefined when standing), so a footstep sounds once as each foot lands.
    let lastLeg: string | undefined;
    let lastFacing: Direction | undefined;
    // Seconds until the next bump may sound.
    let bumpWait = 0;

    const placeScene = (game: Game<CanvasRenderingContext2D>, place: Place, spawn: Spawn): Scene<CanvasRenderingContext2D> => {
        let fade = FADE;
        // A character fills its tile.
        const mapNow = () => maps.get(place.id) ?? place.map;
        const npcBoxes: Box[] = place.npcs.map((npc) => ({ x: npc.x * TILE_SIZE, y: npc.y * TILE_SIZE + (npc.dy ?? 0), width: TILE_SIZE, height: TILE_SIZE }));
        // The animals in the pens block the hero like a character does, by their feet.
        const critters = () => herdsOf(place).flatMap((h) => h.critters);
        const open = (box: Box) => isOpen(mapNow(), box, [...npcBoxes, ...herdsOf(place).flatMap((h) => h.critters.filter((c) => !c.inside).map((c) => h.feetOf(c)))]);
        const speakToAhead = () => {
            const point = hero.ahead(12);
            const npc = place.npcs.find((n) => point.x >= n.x * TILE_SIZE && point.x < (n.x + 1) * TILE_SIZE && point.y >= n.y * TILE_SIZE && point.y < (n.y + 1) * TILE_SIZE);
            if (npc) {
                turned.set(npc, OPPOSITE[hero.facing]);
                // Over the character's own picture, where it is drawn. A character who is spoken to again gets a fresh popup, not a second one.
                const raster = avatarFrame(lookOf(npc), facing(npc));
                const box = { x: npc.x * TILE_SIZE + Math.floor((TILE_SIZE - raster.width) / 2), y: npc.y * TILE_SIZE + (npc.dy ?? 0) - LIFT, width: raster.width, height: raster.height };
                // Holding something is giving it: it goes to them, and a heart shows instead of a comment.
                const icon = carry.item ? trimmedIcon("heart", "red") : trimmedIcon("comment");
                options.onSound?.(carry.item ? "give" : "talk");
                carry.drop();
                popups.show(icon, box, icon, npc);
            }
            return npc !== undefined;
        };
        // The animal in front of the hero, with the herd it is in: a stride away is near enough to pet or feed.
        const animalAhead = () => {
            const points = [hero.ahead(4), hero.ahead(12)];
            for (const herd of herdsOf(place)) {
                const critter = herd.critters.find((c) => {
                    if (c.inside) return false;
                    // Near enough in front of what is drawn: its lower part, not the empty corners of the picture.
                    const body = herd.bodyOf(c);
                    return points.some((p) => p.x >= body.x && p.x < body.x + body.width && p.y >= body.y + body.height - 14 && p.y < body.y + body.height);
                });
                if (critter) return { herd, critter };
            }
            return undefined;
        };
        // Speaking to an animal pets it: it stops and turns to the hero, and a heart rises. Holding something it likes (a vegetable, a fruit, a
        // plate of food) feeds it: the animal takes it. Anything else it turns away from, with a comment.
        const treat = (id: ObjectId) => id.startsWith("veg_") || id.startsWith("fruit_") || (id.startsWith("serve_"));
        const tendAnimal = (found: { herd: Herd; critter: Critter }) => {
            const { herd, critter } = found;
            const feed = carry.item && treat(carry.item.id);
            herd.attend(critter, OPPOSITE[hero.facing], feed ? 2 : 1.2);
            const icon = carry.item && !feed ? trimmedIcon("comment") : trimmedIcon("heart", "red");
            if (feed) carry.drop();
            options.onSound?.(feed ? "feed" : "pet");
            // Over what is drawn of it, not over its whole picture: a calf or a lamb is drawn on the canvas of a cow or a sheep, with empty rows above its head, and the icon would float over them.
            popups.show(icon, () => {
                const body = herd.bodyOf(critter);
                return { x: body.x, y: body.y - 2, width: body.width, height: body.height };
            }, icon, critter);
        };
        // The cashier whose till is in front of the hero: speaking across the counter orders food.
        const tillAhead = () => {
            const points = [hero.ahead(4), hero.ahead(12)];
            return place.npcs.find((n) => n.till && points.some((p) => Math.floor(p.x / TILE_SIZE) === n.till!.x && Math.floor(p.y / TILE_SIZE) === n.till!.y));
        };
        // The crop or tree in front of the hero that has something to pick, with the tile it covers.
        // Right up against a plant is a few pixels from its tile's edge, and from further back it is a stride away: look at both.
        const pickableAhead = () => {
            const points = [hero.ahead(4), hero.ahead(12)];
            return mapNow().objects.find((o) => {
                const { width, height } = objectInfo[o.id];
                return harvest(o) && points.some((p) => {
                    const tx = Math.floor(p.x / TILE_SIZE);
                    const ty = Math.floor(p.y / TILE_SIZE);
                    return tx >= o.x && tx < o.x + width && ty >= o.y && ty < o.y + height;
                });
            });
        };
        // What the hero's face is doing: asleep (eyes shut, a snot bubble swelling and shrinking), chewing (the mouth opening and closing), or awake, when the
        // eyes shut for a moment now and then.
        const heroFace = (): AvatarFrame => {
            if (napping) return avatarSleepCycle[Math.floor(napClock / NAP_STEP) % avatarSleepCycle.length]!;
            if (chewing > 0) return avatarEatCycle[Math.floor((BITE - chewing) / CHEW_STEP) % avatarEatCycle.length]!;
            return blinking(clock, 0) ? { eyePose: "closed" } : {};
        };
        // The avatar's picture and where it is drawn, for the pose of whatever it carries (and where something is picked up from).
        const heroBox = () => {
            const raster = avatarFrame(heroLookNow, hero.facing);
            return { raster, x: hero.x + Math.floor((TILE_SIZE - raster.width) / 2), y: hero.y - LIFT };
        };
        // The hero is handed the dish at the till: it comes up from the counter into their hands.
        const order = (cashier: Npc, index: number) => {
            const dish = plateOf(menu[index].dish);
            const { width, height } = trimmedObject(dish);
            const box = heroBox();
            const till = cashier.till!;
            if (carry.pickUp({ id: dish, bites: 0 }, { x: Math.round((till.x + 0.5) * TILE_SIZE - width / 2 - box.x), y: Math.round((till.y + 0.4) * TILE_SIZE - height / 2 - box.y) })) {
                options.onSound?.("order");
                // The money goes over the hero's head as the plate comes up.
                const money = trimmedIcon("money", undefined, 20);
                popups.show(money, () => ({ x: hero.x, y: hero.y - LIFT, width: TILE_SIZE, height: box.raster.height }), money);
            }
        };
        // One bite of the food held: a bite out of it, then nothing left but the plate.
        const eat = () => {
            const held = carry.item;
            if (!held || carry.busy || held.id === "plate" || !held.id.startsWith("serve_")) return false;
            held.bites += 1;
            chewing = BITE;
            options.onSound?.("eat");
            if (held.bites >= 2) {
                held.id = "plate";
                const yum = trimmedIcon("heart", "red");
                popups.show(yum, () => ({ x: hero.x, y: hero.y - LIFT, width: TILE_SIZE, height: heroBox().raster.height }), yum, hero);
            }
            return true;
        };
        const pickUp = (o: PlacedObject) => {
            const found = harvest(o)!;
            const { width, height } = trimmedObject(found.item);
            // A crop is picked from the middle of the plant; fruit comes off the crown of the tree.
            const info = objectInfo[o.id];
            const centreX = (o.x + info.width / 2) * TILE_SIZE;
            const centreY = o.id === "fruit_tree" ? (o.y + 1) * TILE_SIZE - 4 : (o.y + info.height / 2) * TILE_SIZE;
            const box = heroBox();
            if (!carry.pickUp({ id: found.item, bites: 0 }, { x: Math.round(centreX - width / 2 - box.x), y: Math.round(centreY - height / 2 - box.y) })) return;
            options.onSound?.("pickup");
            const map = mapNow();
            maps.set(place.id, defineMap(map.tileset, map.rows, found.left ? map.objects.map((x) => (x === o ? found.left! : x)) : map.objects.filter((x) => x !== o), map.buildings));
        };
        // The exit the hero's feet are on, by its tile: a door, or a gap in a wall.
        const doorUnderfoot = () => place.exits.find((e) => overlaps(hero.feet, { x: e.x * TILE_SIZE, y: e.y * TILE_SIZE, width: TILE_SIZE, height: TILE_SIZE }));
        return {
            enter() {
                current = place.id;
                options.onSound?.("place", { place: place.id });
                popups.clear();
                choosing = undefined;
                hero.teleport(spawn.x * TILE_SIZE, spawn.y * TILE_SIZE, spawn.facing);
                camera.setBounds(mapPixels(place));
                camera.follow(hero.x + TILE_SIZE / 2, hero.y + TILE_SIZE / 2);
            },
            update(dt) {
                const input = game.input;
                fade = Math.max(0, fade - dt);
                if (input.wasPressed("start")) nextSeason();
                chewing = Math.max(0, chewing - dt);
                clock += dt;
                // Left alone for a while, the hero dozes off standing; any button wakes them.
                const touched = input.heldDirection() !== undefined || input.wasPressed("a") || input.wasPressed("b") || input.wasPressed("start") || choosing !== undefined;
                if (touched || carry.busy || chewing > 0) {
                    alone = 0;
                    napping = false;
                } else {
                    alone += dt;
                    if (alone > NAP_AFTER) {
                        if (!napping) napClock = 0;
                        napping = true;
                        napClock += dt;
                    }
                }
                if (choosing !== undefined) {
                    // The menu: up and down choose, A orders, B goes back. The world waits behind it.
                    if (input.wasPressed("up")) choosing = (choosing + menu.length - 1) % menu.length;
                    if (input.wasPressed("down")) choosing = (choosing + 1) % menu.length;
                    if (input.wasPressed("b")) choosing = undefined;
                    else if (input.wasPressed("a")) {
                        const cashier = tillAhead();
                        if (cashier) order(cashier, choosing);
                        choosing = undefined;
                    }
                    carry.update(dt);
                    popups.update(dt);
                    return;
                }
                // A speaks to the character in front, else orders at a till, else picks what is in front (a crop or a tree's fruit), else eats what is
                // held (a plate of food), else puts down what is held.
                if (input.wasPressed("a") && !carry.busy && chewing === 0 && !speakToAhead()) {
                    const cashier = tillAhead();
                    const target = pickableAhead();
                    const animal = animalAhead();
                    if (animal) tendAnimal(animal);
                    else if (cashier && !carry.item) {
                        turned.set(cashier, OPPOSITE[hero.facing]);
                        choosing = 0;
                        options.onSound?.("menu");
                    } else if (target && !carry.item) pickUp(target);
                    else if (!target && !eat()) {
                        if (carry.item) options.onSound?.("putdown");
                        carry.drop();
                    }
                }
                carry.update(dt);
                popups.update(dt);
                for (const herd of herdsOf(place)) herd.update(dt, [hero.feet]);
                // The hero stands still while picking something up, or taking a bite. Holding B runs: the same walk, faster.
                const fromX = hero.x;
                const fromY = hero.y;
                const direction = carry.busy || chewing > 0 ? null : input.heldDirection();
                hero.step(dt, direction, open, input.isDown("b") ? RUN : 1);
                bumpWait = Math.max(0, bumpWait - dt);
                if (hero.x !== fromX || hero.y !== fromY) {
                    bumpWait = 0;
                    // The leg frame the avatar is drawn in now (as if walking, since a step that moved nothing is not drawn walking): a foot lands when it
                    // becomes a contact frame, and turning round starts the count again.
                    const leg = legPoseOf({ x: hero.x, y: hero.y, facing: hero.facing, moving: true });
                    if (leg !== lastLeg && (lastFacing === undefined || lastFacing === hero.facing) && (leg === "contactLeft" || leg === "contactRight")) {
                        options.onSound?.("step", { foot: leg === "contactLeft" ? "left" : "right" });
                    }
                    lastLeg = leg;
                    lastFacing = hero.facing;
                } else {
                    lastLeg = undefined;
                    lastFacing = undefined;
                    // Pushing against something solid: a bump, then again after a pause for as long as the key is held.
                    if (direction && bumpWait === 0) {
                        options.onSound?.("bump");
                        bumpWait = BUMP_GAP;
                    }
                }
                // Reaching a door is the moment to warp.
                const exit = doorUnderfoot();
                if (exit) {
                    options.onSound?.("door");
                    const next = places[exit.to];
                    game.scenes.replace(placeScene(game, next, exit.spawn ?? next.arrive));
                    return;
                }
                camera.follow(hero.x + TILE_SIZE / 2, hero.y + TILE_SIZE / 2);
            },
            render(ctx) {
                ctx.fillStyle = BACKDROP;
                ctx.fillRect(0, 0, view.width, view.height);
                const drawables = mapDrawables(mapNow(), options.theme);
                drawRaster(ctx, drawables.ground, -camera.x, -camera.y);

                // Everything that stands is drawn back to front by the line it stands on, so a building covers a character
                // behind it and a character in front covers the building. The legs come from how far the hero has walked (`legPoseOf`).
                const legPose = legPoseOf(hero);
                // Rasters are cropped to their content (hair and a side view change the width), so centre each avatar on its tile.
                const centred = (raster: { width: number }) => Math.floor((TILE_SIZE - raster.width) / 2);
                const stand = (raster: Raster, x: number, y: number) => (ctx: CanvasRenderingContext2D) => drawRaster(ctx, raster, x - camera.x, y - camera.y);
                const things: { sortY: number; draw: (ctx: CanvasRenderingContext2D) => void }[] = [
                    ...drawables.standing.map((d) => ({ sortY: d.sortY, draw: stand(d.raster, d.x, d.y) })),
                    ...herdsOf(place).flatMap((herd) =>
                        herd.critters.flatMap((c) => {
                            if (c.inside) return [];
                            const grass = seasonGrass[options.theme];
                            const at = [Math.round(c.x), Math.round(c.y)] as const;
                            const front = herd.headLine(c);
                            // At the trough she is behind it (and so, on her way to it and away from it, once she is over it), and her head is drawn after the trough so it dips over it.
                            const sortY = herd.bodyLine(c) ?? Math.round(c.y) + c.height;
                            if (front === undefined) return [{ sortY, draw: stand(herd.frame(c, grass), at[0], at[1]) }];
                            const { body, head } = herd.parts(c, grass);
                            return [
                                { sortY, draw: stand(body, at[0], at[1]) },
                                { sortY: front, draw: stand(head, at[0], at[1]) }
                            ];
                        })
                    ),
                    ...place.npcs.map((npc, i) => {
                        const raster = avatarFrame(lookOf(npc), facing(npc), "neutral", blinking(clock, i + 1) ? { eyePose: "closed" } : {});
                        return { sortY: (npc.y + 1) * TILE_SIZE + (npc.dy ?? 0), draw: stand(raster, npc.x * TILE_SIZE + centred(raster), npc.y * TILE_SIZE + (npc.dy ?? 0) - LIFT) };
                    }),
                    (() => {
                        const raster = avatarFrame(heroLookNow, hero.facing, legPose, heroFace());
                        const x = hero.x + centred(raster);
                        const y = hero.y - LIFT;
                        // What the hero carries, in the avatar's own pixels: it is drawn behind the avatar when the avatar has its back turned.
                        const held = carry.item && (carry.item.bites === 1 ? bittenObject(carry.item.id, options.theme) : trimmedObject(carry.item.id, options.theme));
                        const pose = held ? carry.pose(raster, held, hero.facing) : undefined;
                        const item = held && pose ? stand(held.raster, x + pose.x - held.left, y + pose.y - held.top) : undefined;
                        const avatar = stand(raster, x, y + (pose?.crouch ?? 0));
                        return {
                            sortY: hero.y + TILE_SIZE,
                            draw: (c: CanvasRenderingContext2D) => {
                                if (pose?.behind) item?.(c);
                                avatar(c);
                                if (!pose?.behind) item?.(c);
                            }
                        };
                    })()
                    // Stable: at the same line a character goes after what is built there, since the sort keeps the order above.
                ].sort((a, b) => a.sortY - b.sortY);
                for (const thing of things) thing.draw(ctx);

                // Over everything, so a character in front of the one spoken to does not hide it.
                for (const popup of popups.active) {
                    ctx.globalAlpha = popup.alpha;
                    drawRaster(ctx, popup.item.raster, popup.x - popup.item.left - camera.x, popup.y - popup.item.top - camera.y);
                }
                ctx.globalAlpha = 1;

                if (choosing !== undefined) drawMenu(ctx, view.width, view.height, choosing);

                if (fade > 0) {
                    ctx.fillStyle = `rgba(0, 0, 0, ${fade / FADE})`;
                    ctx.fillRect(0, 0, view.width, view.height);
                }
            }
        };
    };

    const game = createGame<CanvasRenderingContext2D>({
        scene: (g) => placeScene(g, places[start.place], start.spawn)
    });
    return { game, hero, camera, options, view, place: () => current, facing, randomize, carrying: () => carry.item?.id, critters: () => herdsOf(places[current]).flatMap((h) => h.critters), ordering: () => choosing, mood: () => (napping ? "napping" : chewing > 0 ? "eating" : "awake"), map: () => maps.get(current) ?? places[current].map };
}

function mapPixels(place: Place) {
    const tiles = mapTileSize(place.map);
    return { width: tiles.width * TILE_SIZE, height: tiles.height * TILE_SIZE };
}

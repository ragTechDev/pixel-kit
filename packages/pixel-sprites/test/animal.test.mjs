import assert from "node:assert/strict";
import test from "node:test";
import { capybaraHeadItems, animalBlushes, capybaraStages, dogStages, dogMarkings, dogTails, dogEars, dogFurs, dogLegLengths, dogMuzzles, dogBreeds, earPerkCycle, duckStages, animalSwimPoses, swimCycle, dabbleCycle, duckPatterns, duckCollars, duckBreeds, scratchCycle, animalScratchPoses, peckCycle, animalTailPoses, chickenCombShades, chickenCombColours, chickenCombs, chickenWattles, chickenTails, chickenTailPlumages, chickenChestPlumages, chickenWingPlumages, chickenHeadPlumages, chickenHacklePlumages, chickenSaddlePlumages, chickenLegShades, chickenLegColours, chickenCrests, chickenMuffs, chickenLegFeathers, chickenFluffs, chickenBeakShades, chickenFaceShades, chickenEarlobes, chickenBeakColours, chickenFaceColours, chickenEarlobeColours, chickenBreeds, chickenStages, chickenSleepCycle, chickenChickCoats, chickenDown, chickenPlumage, sheepStages, animalChoices, animalWingPoses, flapCycle, spreadCycle, foldCycle, animalFleeces, animalStages, SPOT_SEEDS, blinkCycle, drinkCycle, sleepCycle, animalCoats, animalGrass, earCycle, eatCycle, tailCycle, animalCoatsFor, animalInk, sheepFaces, sheepSkins, animalKey, animalSize, animalSpecies, buildAnimal, buildAnimalParts, defaultAnimalConfig, randomAnimal, resolveAnimalConfig, walkCycle } from "../dist/index.js";

const allowed = new Set([...Object.values(animalCoats).flatMap((r) => Object.values(r)), ...Object.values(animalInk.comb), ...Object.values(animalInk.muzzle), ...Object.values(animalInk.patch), animalInk.beak, animalInk.legs, animalInk.horn, animalInk.eye, animalInk.nose, animalInk.capybaraNose, animalInk.blush]);
const shape = (r) => [...r.px].map((p) => (p ? 1 : 0)).join("");

/** The choices a duck has in common with a chicken: the colours of its head, chest, wings, tail, bill and legs. */
const duckShares = ["tailPlumage", "tailColor", "chestPlumage", "chestColor", "wingPlumage", "wingColor", "headPlumage", "headColor", "beakShade", "beakColor", "legShade", "legColor"];
const othersWithout = (choice) => ["capybara", "cow", "dog", "duck", "sheep"].filter((o) => o !== "duck" || !duckShares.includes(choice));

test("the species are capybara, chicken, cow, dog, duck and sheep", () => {
    assert.deepEqual([...animalSpecies].sort(), ["capybara", "chicken", "cow", "dog", "duck", "sheep"]);
});

test("every species draws every view and pose on its own canvas, in fixed colours only", () => {
    for (const species of animalSpecies) {
        const { width, height } = animalSize(species);
        for (const coat of animalCoatsFor(species)) {
            for (const headOrientation of ["front", "back", "left", "right"]) {
                for (const legPose of ["neutral", "contactLeft", "contactRight"]) {
                    const r = buildAnimal({ species, coat, headOrientation, legPose });
                    assert.deepEqual([r.width, r.height], [width, height], `${species} ${coat} ${headOrientation} ${legPose}`);
                    assert.ok(r.px.some(Boolean), "something is drawn");
                    for (const c of r.colors.filter(Boolean)) assert.ok(allowed.has(c), `${c} is a fixed colour`);
                }
            }
        }
    }
});

test("facing left is facing right flipped, and a step changes the legs only", () => {
    for (const species of animalSpecies) {
        const right = buildAnimal({ species, headOrientation: "right" });
        const left = buildAnimal({ species, headOrientation: "left" });
        for (let y = 0; y < right.height; y += 1) {
            for (let x = 0; x < right.width; x += 1) assert.equal(Boolean(left.px[y * left.width + x]), Boolean(right.px[y * right.width + (right.width - 1 - x)]));
        }
        const step = buildAnimal({ species, headOrientation: "right", legPose: "contactLeft" });
        assert.notEqual(shape(step), shape(right), `${species} moves its feet`);
        // The top of the picture (a head, a comb, a back) stays put; a tail swishing lower down may move.
        const top = (r) => shape(r).slice(0, Math.floor(r.height / 4) * r.width);
        assert.equal(top(step), top(right), `${species} keeps its head still`);
    }
    assert.equal(walkCycle.length, 4);
});

test("a config resolves to the fixed tables, and equivalent configs share a key", () => {
    assert.deepEqual(resolveAnimalConfig(), defaultAnimalConfig);
    const bad = resolveAnimalConfig({ species: "unicorn", coat: "pink", headOrientation: "up", comb: "huge" });
    assert.deepEqual(bad, defaultAnimalConfig);
    // A coat the species does not have becomes its first, and a choice it does not have is ignored.
    assert.equal(resolveAnimalConfig({ species: "dog", coat: "tan" }).coat, animalCoatsFor("dog")[0]);
    assert.equal(animalKey({ species: "dog", horns: "none" }), animalKey({ species: "dog" }));
    assert.notEqual(animalKey({ species: "dog", ears: "pointed" }), animalKey({ species: "dog" }));
    assert.equal(buildAnimal({ species: "cow" }), buildAnimal({ species: "cow", comb: "tall", wattle: "long" }), "memoised");
});

test("choices change the picture", () => {
    // A comb is painted over the outline of the head, so compare colours, not only which pixels are filled.
    const look = (r) => [...r.px].map((p) => r.colors[p]).join(",");
    assert.notEqual(look(buildAnimal({ species: "chicken", comb: "short" })), look(buildAnimal({ species: "chicken" })));
    assert.notEqual(shape(buildAnimal({ species: "dog", ears: "pointed" })), shape(buildAnimal({ species: "dog" })));
    assert.notEqual(shape(buildAnimal({ species: "cow", horns: "none" })), shape(buildAnimal({ species: "cow" })));
    assert.notDeepEqual(buildAnimal({ species: "chicken", coat: "black" }).colors, buildAnimal({ species: "chicken", coat: "white" }).colors);
});

test("a random animal is valid, the same for a seed, and of the species asked for", () => {
    assert.deepEqual(randomAnimal("cow", 7), randomAnimal("cow", 7));
    for (let seed = 0; seed < 30; seed += 1) {
        const a = randomAnimal(undefined, seed);
        assert.deepEqual(resolveAnimalConfig(a), a);
        assert.equal(randomAnimal("dog", seed).species, "dog");
    }
});

test("a cow's head moves on its own: a head pose shifts the head and leaves the body and legs where they are", () => {
    const rows = (r, from, to) => [...r.px].slice(from * r.width, to * r.width).map((p) => r.colors[p]).join(",");
    for (const headOrientation of ["right", "front", "back"]) {
        const level = buildAnimal({ species: "cow", headOrientation });
        const raised = buildAnimal({ species: "cow", headOrientation, headPose: "raised" });
        const lowered = buildAnimal({ species: "cow", headOrientation, headPose: "lowered" });
        assert.deepEqual([raised.width, raised.height], [level.width, level.height], "same canvas");
        assert.notDeepEqual([...raised.px], [...level.px], `${headOrientation}: raised differs`);
        // From behind the head is behind the body, so lowering it changes nothing you can see; raising it shows the horns over the top.
        if (headOrientation !== "back") assert.notDeepEqual([...lowered.px], [...level.px], `${headOrientation}: lowered differs`);
        else assert.deepEqual([...lowered.px], [...level.px], "back: a lowered head stays hidden behind the body");
        // The feet are the same in every head pose (a lowered head can reach down over the top of the legs, but not to the ground).
        assert.equal(rows(raised, level.height - 1, level.height), rows(level, level.height - 1, level.height), `${headOrientation}: legs stay put`);
        assert.equal(rows(lowered, level.height - 1, level.height), rows(level, level.height - 1, level.height));
    }
    assert.equal(resolveAnimalConfig({ species: "cow", headPose: "raised" }).headPose, "raised");
    assert.equal(resolveAnimalConfig({ species: "cow", headPose: "up" }).headPose, "level");
});

test("a species' canvas is the smallest that holds every view, pose and choice: nothing touches the edge on all four sides except what it must", () => {
    for (const species of animalSpecies) {
        const { width, height } = animalSize(species);
        const pictures = [];
        for (const headOrientation of ["front", "right", "left", "back"]) {
            for (const legPose of ["neutral", "contactLeft", "contactRight"]) {
                // A chicken's wing poses go with the head poses, one for one, so a pose is not left out and the number of pictures is the same.
                for (const [pi, headPose] of ["level", "raised", "lowered"].entries()) {
                    const wingPose = animalWingPoses[pi];
                    // And her tail poses, one for each, for a chicken shakes her tail.
                    const tailPose = animalTailPoses[pi];
                    // A chicken's combs and wattles go together, one for one, the tallest comb with the longest wattle, so the number of pictures is the same.
                    for (const [ci, comb] of chickenCombs.entries()) {
                        const wattle = chickenWattles[ci];
                        // And her tails: the long sickle goes with the taller combs, the normal tail with the shortest.
                        const tail = chickenTails[Math.min(ci, chickenTails.length - 1)];
                        for (const ears of ["floppy", "pointed"]) {
                            for (const horns of ["horns", "none"]) for (const [at, stage] of animalStages.entries()) {
                                // A sheep's stages go with the cow's, one for one (calf and lamb, the two juveniles, adult, mother and pregnant).
                                const sheepStage = sheepStages[at];
                                pictures.push(buildAnimal({ species, headOrientation, legPose, headPose, tailPose, comb, wattle, tail, ears, horns, stage, sheepStage, chickenStage: chickenStages[at % chickenStages.length], wingPose }));
                                // And with the most on the face and at the mouth, which the canvas has room for as well.
                                for (const extra of [{ eatPose: "reach" }, { tonguePose: "out", eyePose: "closed" }, { snot: "large", snotNostril: "left" }, { snot: "large", snotNostril: "right" }, { earPose: "up" }, ...dogTails.map((dogTail) => ({ dogTail })), ...dogFurs.map((dogFur) => ({ dogFur })), ...dogLegLengths.map((dogLegs) => ({ dogLegs })), ...dogMuzzles.map((dogMuzzle) => ({ dogMuzzle, tonguePose: "out" }))]) pictures.push(buildAnimal({ species, headOrientation, legPose, headPose, tailPose, comb, wattle, tail, ears, horns, stage, sheepStage, chickenStage: chickenStages[at % chickenStages.length], wingPose, ...extra }));
                            }
                        }
                    }
                }
            }
        }
        // A capybara also sits and wears things on its head, which the canvas has room for (the tallest, a crown or a bush, is what the top row is for).
        if (species === "capybara") for (const sitPose of ["none", "sit"]) for (const headItem of capybaraHeadItems) for (const headOrientation of ["front", "right", "left", "back"]) pictures.push(buildAnimal({ species, headOrientation, sitPose, headItem }));
        // Every picture has the canvas's size, and across all of them something is drawn in the first and last row and column (so it is no bigger than it needs to be).
        for (const r of pictures) assert.deepEqual([r.width, r.height], [width, height], species);
        const used = (pick) => pictures.some((r) => pick(r));
        const at = (r, x, y) => r.px[y * r.width + x] !== 0;
        assert.ok(used((r) => [...Array(r.width).keys()].some((x) => at(r, x, 0))), `${species}: the top row is used`);
        assert.ok(used((r) => [...Array(r.width).keys()].some((x) => at(r, x, r.height - 1))), `${species}: the bottom row is used`);
        assert.ok(used((r) => [...Array(r.height).keys()].some((y) => at(r, 0, y))), `${species}: the left column is used`);
        assert.ok(used((r) => [...Array(r.height).keys()].some((y) => at(r, r.width - 1, y))), `${species}: the right column is used`);
    }
});

test("a cow's coat is a colour, and its spots are none, some or many, from a seed that makes the same spots every time", () => {
    assert.deepEqual([...animalCoatsFor("cow")].sort(), ["black", "brown", "cream", "red", "tan", "white"]);
    const look = (r) => [...r.px].map((p) => r.colors[p]).join(",");
    for (const coat of animalCoatsFor("cow")) {
        for (const headOrientation of ["front", "right", "back"]) {
            const plain = buildAnimal({ species: "cow", coat, spots: "none", headOrientation });
            const some = buildAnimal({ species: "cow", coat, spots: "some", spotSeed: 3, headOrientation });
            const many = buildAnimal({ species: "cow", coat, spots: "many", spotSeed: 3, headOrientation });
            assert.notEqual(look(plain), look(some), `${coat} ${headOrientation}: some spots show`);
            assert.notEqual(look(some), look(many), `${coat} ${headOrientation}: many differs from some`);
            // Spots are a different colour from the coat, never outside the cow, and the same size of picture.
            assert.deepEqual([some.width, some.height], [plain.width, plain.height]);
            assert.deepEqual([...some.px].map(Boolean), [...plain.px].map(Boolean), `${coat} ${headOrientation}: spots stay inside the cow`);
        }
        // More spots cover more of the coat.
        const covered = (spots) => {
            const r = buildAnimal({ species: "cow", coat, spots, spotSeed: 7, headOrientation: "right" });
            const base = buildAnimal({ species: "cow", coat, spots: "none", headOrientation: "right" });
            return [...r.px].filter((p, i) => p && r.colors[p] !== base.colors[base.px[i]]).length;
        };
        assert.ok(covered("many") > covered("some"), `${coat}: many covers more than some`);
    }
    // The same seed is the same cow, and different seeds are different cows.
    const a = buildAnimal({ species: "cow", spots: "many", spotSeed: 11, headOrientation: "right" });
    assert.equal(look(a), look(buildAnimal({ species: "cow", spots: "many", spotSeed: 11, headOrientation: "right" })));
    const distinct = new Set(Array.from({ length: 40 }, (_, seed) => look(buildAnimal({ species: "cow", spots: "many", spotSeed: seed, headOrientation: "right" }))));
    assert.ok(distinct.size >= 38, `40 seeds make ${distinct.size} different cows`);
    // A seed outside the range, or not a whole number, is 0; a species with no spots ignores both choices.
    assert.equal(resolveAnimalConfig({ species: "cow", spotSeed: SPOT_SEEDS }).spotSeed, 0);
    assert.equal(resolveAnimalConfig({ species: "cow", spotSeed: 1.5 }).spotSeed, 0);
    assert.equal(resolveAnimalConfig({ species: "cow", spotSeed: SPOT_SEEDS - 1 }).spotSeed, SPOT_SEEDS - 1);
    assert.equal(resolveAnimalConfig({ species: "sheep", spots: "many", spotSeed: 9 }).spotSeed, 0);
    assert.equal(animalKey({ species: "sheep", spots: "many", spotSeed: 9 }), animalKey({ species: "sheep" }));
    // A random cow is valid and its seed is kept.
    assert.deepEqual(resolveAnimalConfig(randomAnimal("cow", 5)), randomAnimal("cow", 5));
});

test("a cow's tail swishes when it walks and when it stands, and only a cow has a tail pose", () => {
    const look = (r) => [...r.px].map((p) => r.colors[p]).join(",");
    for (const headOrientation of ["right", "back"]) {
        const level = buildAnimal({ species: "cow", headOrientation });
        const left = buildAnimal({ species: "cow", headOrientation, tailPose: "left" });
        const right = buildAnimal({ species: "cow", headOrientation, tailPose: "right" });
        assert.equal(left.width, level.width, "the same canvas");
        assert.notEqual(look(left), look(level), `${headOrientation}: tail left differs`);
        assert.notEqual(look(right), look(level), `${headOrientation}: tail right differs`);
        assert.notEqual(look(left), look(right), `${headOrientation}: the two sides differ`);
        // A step swings the tail the same way a tail pose does, and a tail pose wins over the step.
        assert.equal(look(buildAnimal({ species: "cow", headOrientation, legPose: "contactLeft" })).length > 0, true);
        assert.notEqual(look(buildAnimal({ species: "cow", headOrientation, legPose: "contactLeft" })), look(level));
    }
    // The front view has no tail to see.
    assert.equal(look(buildAnimal({ species: "cow", headOrientation: "front", tailPose: "left" })), look(buildAnimal({ species: "cow", headOrientation: "front" })));
    assert.deepEqual([...tailCycle], ["left", "level", "right", "level"]);
    assert.equal(resolveAnimalConfig({ species: "cow", tailPose: "up" }).tailPose, "level");
});

test("a cow's ears can be flicked up or down, and the two together are a wiggle", () => {
    const look = (r) => [...r.px].map((p) => r.colors[p]).join(",");
    for (const headOrientation of ["front", "right"]) {
        const level = buildAnimal({ species: "cow", headOrientation });
        const up = buildAnimal({ species: "cow", headOrientation, earPose: "up" });
        const down = buildAnimal({ species: "cow", headOrientation, earPose: "down" });
        assert.deepEqual([up.width, up.height], [level.width, level.height], "the same canvas");
        assert.notEqual(look(up), look(level), `${headOrientation}: ears up differ`);
        assert.notEqual(look(down), look(level), `${headOrientation}: ears down differ`);
        assert.notEqual(look(up), look(down), `${headOrientation}: up and down differ`);
        // Only the head moves: the feet are the same.
        const feet = (r) => [...r.px].slice((r.height - 1) * r.width).map((p) => r.colors[p]).join(",");
        assert.equal(feet(up), feet(level));
    }
    // From behind the ears are behind the body, so a wiggle cannot be seen there.
    assert.equal(look(buildAnimal({ species: "cow", headOrientation: "back", earPose: "up" })), look(buildAnimal({ species: "cow", headOrientation: "back" })));
    assert.deepEqual([...earCycle], ["up", "down"]);
    assert.equal(resolveAnimalConfig({ species: "cow", earPose: "sideways" }).earPose, "level");
});

test("a cow eats grass: the head goes down, a tuft of the chosen colour is in her mouth, and it shrinks as she chews", () => {
    const look = (r) => [...r.px].map((p) => r.colors[p]).join(",");
    assert.deepEqual(Object.keys(animalGrass), ["green", "lime", "olive", "hay"]);
    assert.deepEqual([...eatCycle], ["reach", "chew", "chew2", "chew", "chew2"]);
    for (const headOrientation of ["front", "right"]) {
        const none = buildAnimal({ species: "cow", headOrientation });
        const reach = buildAnimal({ species: "cow", headOrientation, eatPose: "reach" });
        const chew = buildAnimal({ species: "cow", headOrientation, eatPose: "chew" });
        const chew2 = buildAnimal({ species: "cow", headOrientation, eatPose: "chew2" });
        for (const r of [reach, chew, chew2]) assert.deepEqual([r.width, r.height], [none.width, none.height], "the same canvas");
        assert.notEqual(look(reach), look(none), `${headOrientation}: eating differs from standing`);
        assert.notEqual(look(chew), look(chew2), `${headOrientation}: the two chews differ`);
        // The tuft is in the grass colour, and a different colour is a different picture with the same shape.
        for (const [name, hex] of Object.entries(animalGrass)) {
            const r = buildAnimal({ species: "cow", headOrientation, eatPose: "reach", grass: name });
            assert.ok(r.colors.includes(hex), `${headOrientation}: the ${name} tuft is drawn`);
        }
        const green = buildAnimal({ species: "cow", headOrientation, eatPose: "reach", grass: "green" });
        const hay = buildAnimal({ species: "cow", headOrientation, eatPose: "reach", grass: "hay" });
        assert.deepEqual([...green.px], [...hay.px], "the grass colour changes the colour only");
        assert.notEqual(look(green), look(hay));
        // The tuft gets shorter: fewer grass pixels in each pose from the bite to the chews.
        const grassPixels = (r) => [...r.px].filter((p) => r.colors[p] === animalGrass.green).length;
        assert.ok(grassPixels(reach) > grassPixels(chew) && grassPixels(chew) > grassPixels(chew2), `${headOrientation}: the tuft shrinks`);
    }
    // The feet stay where they are, and without eating there is no grass.
    assert.ok(!buildAnimal({ species: "cow", headOrientation: "right" }).colors.includes(animalGrass.green));
    // Only a cow eats, and anything else is no pose and green grass.
    assert.equal(resolveAnimalConfig({ species: "cow", eatPose: "gobble" }).eatPose, "none");
    assert.equal(resolveAnimalConfig({ species: "cow", grass: "purple" }).grass, "green");
    assert.equal(resolveAnimalConfig({ species: "dog", eatPose: "reach", grass: "hay" }).eatPose, "none");
    assert.equal(buildAnimal({ species: "dog", eatPose: "reach", grass: "hay" }), buildAnimal({ species: "dog" }));
});

test("a cow can close her eyes, put her tongue out and have a snot bubble at either nostril, from the front and the side", () => {
    const look = (r) => [...r.px].map((p) => r.colors[p]).join(",");
    for (const headOrientation of ["front", "right"]) {
        const plain = buildAnimal({ species: "cow", headOrientation });
        const closed = buildAnimal({ species: "cow", headOrientation, eyePose: "closed" });
        const tongue = buildAnimal({ species: "cow", headOrientation, tonguePose: "out" });
        assert.deepEqual([closed.width, closed.height, tongue.width], [plain.width, plain.height, plain.width], "the same canvas");
        assert.notEqual(look(closed), look(plain), `${headOrientation}: closed eyes`);
        assert.notEqual(look(tongue), look(plain), `${headOrientation}: tongue out`);
        assert.ok(tongue.colors.includes("#E2607A"), "the tongue is pink");
        // A bubble is at one nostril or the other, and larger when large.
        const bubble = (snot, snotNostril) => buildAnimal({ species: "cow", headOrientation, snot, snotNostril });
        assert.notEqual(look(bubble("small", "left")), look(plain));
        assert.notEqual(look(bubble("small", "left")), look(bubble("small", "right")), `${headOrientation}: the two nostrils differ`);
        assert.notEqual(look(bubble("small", "left")), look(bubble("large", "left")));
        const lit = (r) => [...r.px].filter((p) => r.colors[p] === "#CFE9F7").length;
        assert.ok(lit(bubble("large", "right")) > lit(bubble("small", "right")) && lit(bubble("small", "right")) > 0, "a large bubble is bigger than a small one");
        assert.equal(lit(plain), 0, "no bubble, no bubble colour");
    }
    // Only a cow has them.
    assert.equal(resolveAnimalConfig({ species: "cow", eyePose: "squint" }).eyePose, "open");
    assert.equal(resolveAnimalConfig({ species: "cow", snot: "huge" }).snot, "none");
});

test("the sleep, drink and blink cycles are frames to spread into a cow's config", () => {
    const look = (r) => [...r.px].map((p) => r.colors[p]).join(",");
    // Sleeping: always head down with eyes shut, and the bubble goes none, small, large, large at one nostril and then the other.
    assert.equal(sleepCycle.length, 8);
    assert.ok(sleepCycle.every((f) => f.eyePose === "closed" && f.headPose === "lowered"));
    assert.deepEqual(sleepCycle.map((f) => f.snot), ["none", "small", "large", "large", "none", "small", "large", "large"]);
    assert.deepEqual(sleepCycle.map((f) => f.snotNostril), ["left", "left", "left", "left", "right", "right", "right", "right"]);
    // Drinking: head down, eyes shut, the tongue slowly appearing (in, peek, half) and going back, never all the way out.
    assert.deepEqual(drinkCycle.map((f) => f.tonguePose), ["in", "peek", "half", "peek"]);
    assert.ok(drinkCycle.every((f) => f.eyePose === "closed" && f.headPose === "lowered"));
    // A blink is open, then closed.
    assert.deepEqual(blinkCycle.map((f) => f.eyePose), ["open", "closed"]);
    // Every frame draws, on the same canvas, and a held frame repeats.
    const level = buildAnimal({ species: "cow", headOrientation: "right" });
    for (const cycle of [sleepCycle, drinkCycle, blinkCycle]) {
        for (const frame of cycle) assert.deepEqual([buildAnimal({ species: "cow", headOrientation: "right", ...frame }).width, buildAnimal({ species: "cow", headOrientation: "right", ...frame }).height], [level.width, level.height]);
    }
    assert.equal(new Set(sleepCycle.map((f) => look(buildAnimal({ species: "cow", headOrientation: "right", ...f })))).size, 5, "sleeping has five different pictures: no bubble, then a small and a large one at each nostril (a held frame repeats)");
    assert.equal(new Set(drinkCycle.map((f) => look(buildAnimal({ species: "cow", ...f })))).size, 3, "three different pictures: in, peek, half");
    assert.ok(drinkCycle.every((f) => f.tonguePose !== "out"), "the tongue does not reach all the way out");
});

test("a cow's tongue comes out of the middle of her muzzle in stages, a row at a time", () => {
    const TONGUE = "#E2607A";
    const muzzle = new Set(Object.values(animalInk.muzzle));
    const pink = (r, colours) => {
        const points = [];
        for (let y = 0; y < r.height; y += 1) for (let x = 0; x < r.width; x += 1) if (colours(r.colors[r.px[y * r.width + x]])) points.push([x, y]);
        return points;
    };
    for (const headOrientation of ["front", "right"]) {
        const stage = (tonguePose) => buildAnimal({ species: "cow", headOrientation, tonguePose });
        const sizes = ["in", "peek", "half", "out"].map((pose) => pink(stage(pose), (c) => c === TONGUE).length);
        assert.equal(sizes[0], 0, `${headOrientation}: tongue in is no tongue`);
        assert.ok(sizes[1] > 0 && sizes[1] < sizes[2] && sizes[2] < sizes[3], `${headOrientation}: it grows with each stage (${sizes.join(", ")})`);
        // The first row to show is the top one, and each stage adds a row below, so the tongue slides down out of the muzzle.
        const rowsOf = (pose) => [...new Set(pink(stage(pose), (c) => c === TONGUE).map(([, y]) => y))].sort((a, b) => a - b);
        const [peek, half, out] = ["peek", "half", "out"].map(rowsOf);
        assert.deepEqual(half.slice(0, peek.length), peek);
        assert.deepEqual(out.slice(0, half.length), half);
        assert.ok(out.length > half.length && half.length > peek.length);
        // It is in the middle of the muzzle: the middle of its columns is within half a pixel of the middle of the muzzle's.
        const middle = (points) => {
            const xs = points.map(([x]) => x);
            return (Math.min(...xs) + Math.max(...xs)) / 2;
        };
        const full = stage("out");
        assert.ok(Math.abs(middle(pink(full, (c) => c === TONGUE)) - middle(pink(full, (c) => muzzle.has(c)))) <= 0.5, `${headOrientation}: centred on the muzzle`);
    }
    assert.equal(resolveAnimalConfig({ species: "cow", tonguePose: "long" }).tonguePose, "in");
    assert.equal(resolveAnimalConfig({ species: "cow", tonguePose: "half" }).tonguePose, "half");
});

test("an animal can be had in two parts, body and head, which put together are the animal", () => {
    for (const species of animalSpecies) {
        for (const headOrientation of ["front", "right", "left"]) {
            const config = { species, headOrientation, ...(species === "cow" ? { headPose: "lowered", tonguePose: "out" } : {}) };
            const whole = buildAnimal(config);
            const { body, head } = buildAnimalParts(config);
            for (const part of [body, head]) assert.deepEqual([part.width, part.height], [whole.width, whole.height], `${species} ${headOrientation}: the same canvas`);
            // The head over the body is the whole animal, pixel for pixel in colour (the order is the species' own, which is body then head from the front and the side).
            const over = [...whole.px].map((_, i) => (head.px[i] ? head.colors[head.px[i]] : body.px[i] ? body.colors[body.px[i]] : ""));
            const all = [...whole.px].map((p) => (p ? whole.colors[p] : ""));
            assert.deepEqual(over, all, `${species} ${headOrientation}: body and head make the animal`);
        }
    }
    // A cow's head is only the head, with her tongue on it: not her feet, and the body has none of her face.
    const { body, head } = buildAnimalParts({ species: "cow", headOrientation: "right", tonguePose: "out", headPose: "lowered" });
    const rows = (r) => [...Array(r.height).keys()].filter((y) => [...Array(r.width).keys()].some((x) => r.px[y * r.width + x]));
    assert.ok(rows(head).at(-1) < rows(body).at(-1), "her feet are in the body, below her head");
    assert.ok(head.colors.includes("#E2607A") && !body.colors.includes("#E2607A"), "the tongue is part of the head");
});

test("from the side a walking cow's legs swing: the ones on the ground go back, the lifted ones forward, and they stand where they were when neutral", () => {
    const outline = animalCoats.brown.outline;
    let footRow;
    const footColumns = (pose) => {
        const r = buildAnimal({ species: "cow", coat: "brown", spots: "none", headOrientation: "right", legPose: pose });
        // The feet are the last row with anything in it (the canvas has room below for a mother's udder).
        const rowsUsed = [...Array(r.height).keys()].filter((yy) => [...Array(r.width).keys()].some((x) => r.px[yy * r.width + x]));
        const y = footRow ?? (footRow = rowsUsed.at(-1));
        return [...Array(r.width).keys()].filter((x) => r.colors[r.px[y * r.width + x]] === outline);
    };
    const neutral = footColumns("neutral");
    const left = footColumns("contactLeft");
    const right = footColumns("contactRight");
    assert.equal(neutral.length, 8, "four legs two pixels wide");
    // In a step the lifted legs are off the last row, so the feet on it are the planted ones, which have swung back. The two steps swing the other way, so
    // the feet go back in step with the body going forward, and neither is the standing pose.
    assert.ok(left.length > 0 && right.length > 0);
    assert.notDeepEqual(left, neutral, "a step is not the standing feet");
    assert.notDeepEqual(right, neutral);
    assert.notDeepEqual(left, right, "and the two steps are not the same");
});

test("a cow grows through four stages: calf, juvenile, adult and mother, each a size of the same cow", () => {
    assert.deepEqual([...animalStages], ["calf", "juvenile", "adult", "mother"]);
    const look = (r) => [...r.px].map((p) => r.colors[p]).join(",");
    const size = (r) => [...r.px].filter(Boolean).length;
    for (const headOrientation of ["front", "right", "back"]) {
        const at = Object.fromEntries(animalStages.map((stage) => [stage, buildAnimal({ species: "cow", headOrientation, stage })]));
        // An adult is the cow as she was drawn, and the stage names are the only difference.
        assert.equal(look(at.adult), look(buildAnimal({ species: "cow", headOrientation })), `${headOrientation}: an adult is the default cow`);
        // A calf is smaller than a juvenile, who is smaller than an adult; a mother is the adult's size (see below).
        assert.ok(size(at.calf) < size(at.juvenile) && size(at.juvenile) < size(at.adult), `${headOrientation}: ${["calf", "juvenile", "adult"].map((s) => size(at[s])).join(" < ")}`);
        // The mother is the same size as the adult: the same outline, except for the udder that hangs at the back of her belly from the side.
        const outline = (r) => [...r.px].map(Boolean);
        const differing = outline(at.mother).filter((on, i) => on !== outline(at.adult)[i]).length;
        assert.ok(differing <= (headOrientation === "right" ? 12 : 0), `${headOrientation}: the mother's outline differs from the adult's by ${differing} pixels`);
        // They all stand on the same ground: the feet are on the picture's last used row (the canvas is the same for all).
        const lastRow = (r) => [...Array(r.height).keys()].filter((y) => [...Array(r.width).keys()].some((x) => r.px[y * r.width + x])).at(-1);
        for (const stage of animalStages) assert.deepEqual([at[stage].width, at[stage].height], [at.adult.width, at.adult.height], `${stage}: the same canvas`);
        assert.ok(lastRow(at.calf) >= lastRow(at.adult) - 1 && lastRow(at.calf) <= lastRow(at.adult) + 1, `${headOrientation}: the calf is on the same ground`);
    }
    // A calf's head is big for her body: more of her is head than in an adult.
    const share = (stage) => {
        const { body, head } = buildAnimalParts({ species: "cow", headOrientation: "right", stage });
        const n = (r) => [...r.px].filter(Boolean).length;
        return n(head) / (n(head) + n(body));
    };
    assert.ok(share("calf") > share("adult"), "a calf has a big head");
    // No horns on a calf; a juvenile and the rest have them, and spots go with her through every stage.
    const hornColour = animalInk.horn;
    assert.ok(!buildAnimal({ species: "cow", headOrientation: "front", stage: "calf" }).colors.includes(hornColour), "a calf has no horns");
    for (const stage of ["juvenile", "adult", "mother"]) assert.ok(buildAnimal({ species: "cow", headOrientation: "front", stage }).colors.includes(hornColour), `${stage}: horns`);
    for (const stage of animalStages) assert.ok(buildAnimal({ species: "cow", coat: "brown", spots: "many", spotSeed: 4, headOrientation: "right", stage }).colors.includes(animalCoats.white.base), `${stage}: spots`);
    // A mother's belly shows its bulge in one thin curved line in the coat's shadow colour, from every side: a line and not a patch, a small share of the body.
    const shadow = (r) => [...r.px].filter((p) => r.colors[p] === animalCoats.brown.shadow).length;
    for (const headOrientation of ["front", "right", "back"]) {
        const lines = shadow(buildAnimal({ species: "cow", coat: "brown", spots: "none", headOrientation, stage: "mother" })) - shadow(buildAnimal({ species: "cow", coat: "brown", spots: "none", headOrientation, stage: "adult" }));
        const body = [...buildAnimal({ species: "cow", coat: "brown", spots: "none", headOrientation, stage: "adult" }).px].filter(Boolean).length;
        assert.ok(lines >= 6 && lines <= body * 0.1, `${headOrientation}: ${lines} pixels of belly line in ${body}, not none and not a patch`);
    }
    // From behind the line is in three pieces with gaps between: one up each side and one along the underbelly.
    const shadowAt = (r) => r.px.map((p) => (r.colors[p] === animalCoats.brown.shadow ? 1 : 0));
    const [mother, adult] = ["mother", "adult"].map((stage) => buildAnimal({ species: "cow", coat: "brown", spots: "none", headOrientation: "back", stage }));
    const added = shadowAt(mother).map((on, i) => (on && !shadowAt(adult)[i] ? 1 : 0));
    const seen = new Set();
    let pieces = 0;
    added.forEach((on, start) => {
        if (!on || seen.has(start)) return;
        pieces += 1;
        const stack = [start];
        while (stack.length) {
            const i = stack.pop();
            if (seen.has(i) || !added[i]) continue;
            seen.add(i);
            const [x, y] = [i % mother.width, Math.floor(i / mother.width)];
            for (const dy of [-1, 0, 1]) for (const dx of [-1, 0, 1]) if (x + dx >= 0 && x + dx < mother.width && y + dy >= 0) stack.push((y + dy) * mother.width + x + dx);
        }
    });
    assert.equal(pieces, 3, "a piece on each side and one underneath, with gaps between them");
    // And from the side too: one at the back, one underneath and one at the front, low enough that the head does not cover it.
    const [sideMother, sideAdult] = ["mother", "adult"].map((stage) => buildAnimal({ species: "cow", coat: "brown", spots: "none", headOrientation: "right", stage }));
    const sideAdded = shadowAt(sideMother).map((on, i) => (on && !shadowAt(sideAdult)[i] ? 1 : 0));
    const sideSeen = new Set();
    const sideColumns = [];
    sideAdded.forEach((on, start) => {
        if (!on || sideSeen.has(start)) return;
        const stack = [start];
        const xs = [];
        while (stack.length) {
            const i = stack.pop();
            if (sideSeen.has(i) || !sideAdded[i]) continue;
            sideSeen.add(i);
            const [x, y] = [i % sideMother.width, Math.floor(i / sideMother.width)];
            xs.push(x);
            for (const dy of [-1, 0, 1]) for (const dx of [-1, 0, 1]) if (x + dx >= 0 && x + dx < sideMother.width && y + dy >= 0) stack.push((y + dy) * sideMother.width + x + dx);
        }
        sideColumns.push(xs.reduce((a, b) => a + b, 0) / xs.length);
    });
    assert.equal(sideColumns.length, 3, "three pieces from the side");
    const sorted = [...sideColumns].sort((a, b) => a - b);
    // One towards each end of the belly and one between: the back one, the underbelly one and the front one.
    assert.ok(sorted[1] - sorted[0] > 4 && sorted[2] - sorted[1] > 4, `spread along the belly: ${sorted.map((x) => x.toFixed(1)).join(", ")}`);
    // A mother, from the side, has an udder: pink at the back of her belly that an adult has not.
    const udderColours = new Set(Object.values(animalInk.muzzle));
    const pink = (r) => [...r.px].filter((p) => udderColours.has(r.colors[p])).length;
    assert.ok(pink(buildAnimal({ species: "cow", headOrientation: "right", stage: "mother" })) > pink(buildAnimal({ species: "cow", headOrientation: "right", stage: "adult" })), "a mother has an udder");
    assert.equal(pink(buildAnimal({ species: "cow", headOrientation: "right", stage: "calf" })) <= pink(buildAnimal({ species: "cow", headOrientation: "right", stage: "adult" })), true);
    // The eyes keep their size (a calf's are not tiny), and a stage works with every pose.
    assert.ok(buildAnimal({ species: "cow", headOrientation: "front", stage: "calf", eyePose: "closed", tonguePose: "out", snot: "small", headPose: "lowered" }).width > 0);
    // Only a cow has stages.
    assert.equal(resolveAnimalConfig({ species: "cow", stage: "elder" }).stage, "adult");
    assert.equal(resolveAnimalConfig({ species: "dog", stage: "calf" }).stage, "adult");
    assert.equal(buildAnimal({ species: "dog", stage: "calf" }), buildAnimal({ species: "dog" }));
});

test("at every stage a cow's legs move when she walks: a small cow's lift and swing are never scaled away to nothing", () => {
    for (const stage of animalStages) {
        for (const headOrientation of ["right", "front", "back"]) {
            // The feet: the bottom rows of the picture that has anything in them, in the outline colour the legs are drawn in.
            const feet = (legPose) => {
                const r = buildAnimal({ species: "cow", coat: "brown", spots: "none", headOrientation, stage, legPose });
                const used = [...Array(r.height).keys()].filter((y) => [...Array(r.width).keys()].some((x) => r.px[y * r.width + x]));
                return used.slice(-4).map((y) => [...Array(r.width).keys()].map((x) => (r.px[y * r.width + x] ? r.colors[r.px[y * r.width + x]] : "")).join("|")).join("/");
            };
            const [neutral, left, right] = ["neutral", "contactLeft", "contactRight"].map(feet);
            assert.notEqual(left, neutral, `${stage} ${headOrientation}: the legs move on the left step`);
            assert.notEqual(right, neutral, `${stage} ${headOrientation}: the legs move on the right step`);
            assert.notEqual(left, right, `${stage} ${headOrientation}: and the two steps differ`);
        }
    }
});

test("seen from the front a cow's two legs are the same at every stage: one is the other flipped, at any size", () => {
    for (const stage of animalStages) {
        const r = buildAnimal({ species: "cow", coat: "brown", spots: "none", headOrientation: "front", stage });
        const used = [...Array(r.height).keys()].filter((y) => [...Array(r.width).keys()].some((x) => r.px[y * r.width + x]));
        // Each row of the feet is two runs of pixels, one for each leg, of the same length.
        for (const y of used.slice(-2)) {
            const runs = [];
            let start = -1;
            for (let x = 0; x <= r.width; x += 1) {
                const on = x < r.width && r.px[y * r.width + x] !== 0;
                if (on && start < 0) start = x;
                if (!on && start >= 0) {
                    runs.push(x - start);
                    start = -1;
                }
            }
            if (runs.length === 2) assert.equal(runs[0], runs[1], `${stage}: the two legs are the same width (${runs.join(" and ")})`);
        }
        // The last row is the feet: two legs.
        const feetRuns = used.slice(-1).map((y) => [...Array(r.width).keys()].filter((x) => r.px[y * r.width + x]).length);
        assert.ok(feetRuns[0] % 2 === 0, `${stage}: an even number of foot pixels, the same for each leg`);
    }
});

test("at every stage a cow's tail swings as far to one side as to the other, from behind", () => {
    const outline = animalCoats.brown.outline;
    // The tail from behind is the outline-coloured pixels inside the body, away from its edge; its tip is the lowest of them.
    const tip = (stage, legPose) => {
        const r = buildAnimal({ species: "cow", coat: "brown", spots: "none", headOrientation: "back", stage, legPose });
        const at = (x, y) => (x >= 0 && y >= 0 && x < r.width && y < r.height ? r.px[y * r.width + x] : 0);
        const tail = [];
        for (let y = 0; y < r.height; y += 1) {
            for (let x = 0; x < r.width; x += 1) {
                const interior = [-1, 0, 1].every((dy) => [-1, 0, 1].every((dx) => (dx === 0 && dy === 0) || at(x + dx, y + dy)));
                if (interior && r.colors[at(x, y)] === outline) tail.push([x, y]);
            }
        }
        // The tail hangs from the middle of the back: take the ones in the middle columns, and the lowest.
        const lowest = Math.max(...tail.map(([, y]) => y));
        const xs = tail.filter(([, y]) => y === lowest).map(([x]) => x);
        return xs.reduce((a, b) => a + b, 0) / xs.length;
    };
    for (const stage of animalStages) {
        const [left, neutral, right] = ["contactLeft", "neutral", "contactRight"].map((pose) => tip(stage, pose));
        assert.ok(left < neutral && neutral < right, `${stage}: the tip goes left, to the middle and right (${left}, ${neutral}, ${right})`);
        assert.ok(Math.abs(neutral - left - (right - neutral)) <= 0.5, `${stage}: as far each way (${neutral - left} and ${right - neutral})`);
    }
});

test("a sheep is a smaller cow in a fleece: about three quarters of her size, with her poses, and a face that is not the colour of the wool", () => {
    const cow = animalSize("cow");
    const sheep = animalSize("sheep");
    assert.ok(sheep.width < cow.width && sheep.height < cow.height, "smaller than a cow");
    assert.ok(sheep.width / cow.width > 0.7 && sheep.width / cow.width < 0.9, `${sheep.width} wide against ${cow.width}`);
    assert.ok(sheep.height / cow.height > 0.7 && sheep.height / cow.height < 0.9, `${sheep.height} high against ${cow.height}`);
    assert.deepEqual([...animalCoatsFor("sheep")].sort(), ["black", "brown", "cream", "grey", "white"]);
    // Choices a sheep does not have are ignored, so equivalent configs match.
    assert.equal(animalKey({ species: "sheep", horns: "none", spots: "many", stage: "calf" }), animalKey({ species: "sheep" }));
    for (const headOrientation of ["front", "right", "left", "back"]) {
        for (const legPose of ["neutral", "contactLeft", "contactRight"]) {
            const r = buildAnimal({ species: "sheep", headOrientation, legPose });
            assert.deepEqual([r.width, r.height], [sheep.width, sheep.height]);
        }
        const level = buildAnimal({ species: "sheep", headOrientation });
        for (const poses of [{ headPose: "lowered" }, { eatPose: "reach" }, { earPose: "up" }, { tailPose: "left" }, { eyePose: "closed" }, { tonguePose: "out" }, { snot: "large" }]) {
            const r = buildAnimal({ species: "sheep", headOrientation, ...poses });
            assert.deepEqual([r.width, r.height], [sheep.width, sheep.height]);
            // From behind the head is hidden by the body, and from the front the tail is, so each view shows only the poses of what it shows.
            const seen = headOrientation === "back" ? "tailPose" in poses : headOrientation === "front" ? !("tailPose" in poses) : true;
            if (seen) assert.notEqual([...r.px].map((p) => r.colors[p]).join(), [...level.px].map((p) => level.colors[p]).join(), `${headOrientation} ${JSON.stringify(poses)} changes the picture`);
        }
    }
});

test("a sheep's wool is full, growing, patchy or sheared: each a different picture of the same size, with less wool each time, and only a sheep has it", () => {
    assert.deepEqual([...animalFleeces], ["full", "growing", "patchy", "sheared"]);
    assert.equal(defaultAnimalConfig.fleece, "full");
    const size = animalSize("sheep");
    const area = (r) => [...r.px].filter(Boolean).length;
    for (const coat of animalCoatsFor("sheep")) {
        for (const headOrientation of ["front", "right", "left", "back"]) {
            const states = animalFleeces.map((fleece) => buildAnimal({ species: "sheep", coat, fleece, headOrientation }));
            for (const r of states) assert.deepEqual([r.width, r.height], [size.width, size.height]);
            const look = (r) => [...r.px].map((p) => r.colors[p]).join(",");
            for (let i = 1; i < states.length; i += 1) assert.notEqual(look(states[i - 1]), look(states[i]), `${coat} ${headOrientation}: ${animalFleeces[i]} differs from ${animalFleeces[i - 1]}`);
            // From behind there is no head, so the tuft of a patchy sheep is not there to tell it from a sheared one by size; its patches are what differ.
            const areas = states.map(area);
            for (let i = 1; i < areas.length; i += 1) assert.ok(areas[i - 1] >= areas[i], `${coat} ${headOrientation}: less wool is no more sheep (${areas})`);
        }
    }
    // The wool is the same in every pose of a sheep, and a species without it ignores the choice.
    assert.equal(resolveAnimalConfig({ species: "sheep", fleece: "sheared", eatPose: "reach" }).fleece, "sheared");
    assert.equal(resolveAnimalConfig({ species: "sheep", fleece: "shaggy" }).fleece, "full");
    assert.equal(animalKey({ species: "cow", fleece: "sheared" }), animalKey({ species: "cow" }));
});

const tones = (ramp) => Object.values(ramp).map((c) => c.toLowerCase());
const coloursOf = (r) => new Set([...r.px].filter(Boolean).map((p) => r.colors[p].toLowerCase()));
const brightness = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);

test("a custom colour is a validated hex colour, taken only by the species that have it", () => {
    // Which choices each species has.
    assert.ok(animalChoices.cow.includes("coatColor"));
    assert.deepEqual(animalChoices.sheep.filter((c) => c.endsWith("Color")), ["woolColor", "bodyColor"]);
    assert.deepEqual(animalChoices.dog.filter((c) => c.endsWith("Color")), ["dogMarkingColor", "coatColor"]);
    assert.deepEqual(animalChoices.duck.filter((c) => c.endsWith("Color")), ["patternColor", "collarColor", "tailColor", "chestColor", "wingColor", "headColor", "beakColor", "legColor"], "a duck's custom colours");
    assert.deepEqual(animalChoices.chicken.filter((c) => c.endsWith("Color")), ["combColor", "tailColor", "chestColor", "wingColor", "headColor", "hackleColor", "saddleColor", "legColor", "beakColor", "faceColor", "earlobeColor"], "a chicken's comb, tail, chest, wings, head, neck, back, legs, beak, face and earlobes");
    // A hex colour is kept as lowercase #rrggbb, and anything else is none.
    assert.equal(resolveAnimalConfig({ species: "cow", coatColor: "#4A6FA5" }).coatColor, "#4a6fa5");
    assert.equal(resolveAnimalConfig({ species: "cow", coatColor: "#abc" }).coatColor, "#aabbcc");
    for (const bad of ["red", "#12345", "#gggggg", "rgb(1,2,3)", "#fff; drop", 12, null, {}, ["#ffffff"]]) {
        assert.equal(resolveAnimalConfig({ species: "cow", coatColor: bad }).coatColor, "", `${JSON.stringify(bad)} is not a colour`);
    }
    // A colour the species does not have is dropped, so equivalent configs are the same animal.
    assert.equal(resolveAnimalConfig({ species: "cow", woolColor: "#ffffff", bodyColor: "#000000" }).woolColor, "");
    assert.equal(resolveAnimalConfig({ species: "sheep", coatColor: "#ffffff" }).coatColor, "");
    assert.equal(animalKey({ species: "dog", woolColor: "#00ff00" }), animalKey({ species: "dog" }));
    assert.equal(animalKey({ species: "duck", coatColor: "#ff0000" }), animalKey({ species: "duck" }));
    // A dog takes a coat colour, as a cow does.
    assert.equal(resolveAnimalConfig({ species: "dog", coatColor: "#4a6fa5" }).coatColor, "#4a6fa5");
    assert.equal(animalKey({ species: "sheep", woolColor: "#abc" }), animalKey({ species: "sheep", woolColor: "#AABBCC" }));
    assert.notEqual(animalKey({ species: "sheep", woolColor: "#abc" }), animalKey({ species: "sheep" }));
    assert.equal(defaultAnimalConfig.coatColor, "");
});

test("a cow's coat colour replaces her coat's tones, and the spots stay light on a dark colour and dark on a light one", () => {
    for (const coat of animalCoatsFor("cow")) {
        const plain = buildAnimal({ species: "cow", coat, spots: "many", spotSeed: 5 });
        const blue = buildAnimal({ species: "cow", coat, spots: "many", spotSeed: 5, coatColor: "#3366cc" });
        assert.deepEqual([blue.width, blue.height], [plain.width, plain.height]);
        assert.deepEqual([...blue.px].map(Boolean), [...plain.px].map(Boolean), `${coat}: the same shape`);
        const colours = coloursOf(blue);
        assert.ok(colours.has("#3366cc"), `${coat}: the colour is the base of her coat`);
        for (const original of tones(animalCoats[coat])) if (!tones(animalCoats.white).includes(original)) assert.ok(!colours.has(original), `${coat}: ${original} is replaced`);
        for (const kept of ["#1e1e26", "#22222a", "#eba4ac"]) assert.ok(colours.has(kept), `${coat}: ${kept} is kept`);
    }
    const dark = coloursOf(buildAnimal({ species: "cow", spots: "many", spotSeed: 5, coatColor: "#223355" }));
    const light = coloursOf(buildAnimal({ species: "cow", spots: "many", spotSeed: 5, coatColor: "#f0e0d0" }));
    assert.ok(dark.has(animalCoats.white.base.toLowerCase()), "light spots on a dark coat");
    assert.ok(light.has(animalInk.patch.base.toLowerCase()) && !light.has(animalCoats.white.base.toLowerCase()), "dark spots on a light coat");
    // It goes with her through her stages and poses, at the same size.
    for (const stage of ["calf", "juvenile", "adult", "mother"]) {
        const r = buildAnimal({ species: "cow", stage, coatColor: "#3366cc", eatPose: "reach", headOrientation: "front" });
        assert.ok(coloursOf(r).has("#3366cc"), `${stage}: her colour`);
        assert.deepEqual([r.width, r.height], [animalSize("cow").width, animalSize("cow").height]);
    }
});

test("a sheep's wool colour and body colour are separate: the wool is the fleece, the body her face, ears, legs and a paler skin when she is sheared", () => {
    for (const coat of animalCoatsFor("sheep")) {
        const plain = buildAnimal({ species: "sheep", coat });
        const woolly = coloursOf(buildAnimal({ species: "sheep", coat, woolColor: "#cc3366" }));
        assert.ok(woolly.has("#cc3366"), `${coat}: the wool colour`);
        for (const original of tones(animalCoats[coat])) assert.ok(!woolly.has(original), `${coat}: wool ${original} is replaced`);
        for (const original of tones(sheepFaces[coat])) assert.ok(woolly.has(original), `${coat}: her face ${original} is not touched`);
        const bodied = coloursOf(buildAnimal({ species: "sheep", coat, bodyColor: "#33cc66" }));
        assert.ok(bodied.has("#33cc66"), `${coat}: the body colour`);
        for (const original of tones(sheepFaces[coat])) assert.ok(!bodied.has(original), `${coat}: face ${original} is replaced`);
        for (const original of tones(animalCoats[coat])) assert.ok(bodied.has(original), `${coat}: wool ${original} is not touched`);
        assert.deepEqual([...buildAnimal({ species: "sheep", coat, woolColor: "#cc3366" }).px].map(Boolean), [...plain.px].map(Boolean));
        // Sheared, her skin is a paler shade of the body colour, and her wool colour shows only in what is left of it.
        const shorn = coloursOf(buildAnimal({ species: "sheep", coat, fleece: "sheared", bodyColor: "#336699", woolColor: "#cc3366" }));
        assert.ok(shorn.has("#336699"), `${coat}: sheared, her face`);
        assert.ok([...shorn].some((c) => brightness(c) > brightness("#336699") && c !== "#ffffff" && !tones(sheepSkins[coat]).includes(c)), `${coat}: sheared, a paler skin`);
        assert.ok(!shorn.has("#cc3366"), `${coat}: sheared, no wool to colour`);
        const patchy = coloursOf(buildAnimal({ species: "sheep", coat, fleece: "patchy", bodyColor: "#336699", woolColor: "#cc3366" }));
        assert.ok(patchy.has("#cc3366"), `${coat}: patchy, the patches are in the wool colour`);
    }
});

test("a sheep grows from a lamb to an adult and may be pregnant: smaller, then the same, with the line of a bulging belly, and only a sheep has it", () => {
    assert.deepEqual([...sheepStages], ["lamb", "juvenile", "adult", "pregnant"]);
    assert.equal(defaultAnimalConfig.sheepStage, "adult");
    const size = animalSize("sheep");
    const visible = (r) => {
        let [l, rt, t, b] = [r.width, 0, r.height, 0];
        for (let y = 0; y < r.height; y += 1) for (let x = 0; x < r.width; x += 1) if (r.px[y * r.width + x]) [l, rt, t, b] = [Math.min(l, x), Math.max(rt, x + 1), Math.min(t, y), Math.max(b, y + 1)];
        return { width: rt - l, height: b - t, bottom: b };
    };
    const look = (r) => [...r.px].map((p) => r.colors[p]).join(",");
    for (const fleece of animalFleeces) {
        for (const headOrientation of ["front", "right", "left", "back"]) {
            const [lamb, juvenile, adult, pregnant] = sheepStages.map((sheepStage) => buildAnimal({ species: "sheep", fleece, sheepStage, headOrientation }));
            for (const r of [lamb, juvenile, adult, pregnant]) assert.deepEqual([r.width, r.height], [size.width, size.height], `${fleece} ${headOrientation}: one canvas`);
            const [a, b, c] = [lamb, juvenile, adult].map(visible);
            // Wider each stage, except that from behind the ears (three across, which cannot be scaled down) set the width of a lamb and a juvenile alike; and bigger in what is drawn.
            const pixels = [lamb, juvenile, adult].map((r) => [...r.px].filter(Boolean).length);
            assert.ok(a.width <= b.width && b.width < c.width && a.height < b.height && b.height < c.height, `${fleece} ${headOrientation}: bigger each stage (${a.width}x${a.height}, ${b.width}x${b.height}, ${c.width}x${c.height})`);
            assert.ok(pixels[0] < pixels[1] && pixels[1] < pixels[2], `${fleece} ${headOrientation}: more of her each stage (${pixels})`);
            // She stands on the same ground at every size.
            assert.equal(a.bottom, c.bottom, `${fleece} ${headOrientation}: a lamb's feet are on the ground`);
            assert.equal(b.bottom, c.bottom);
            // A pregnant sheep is an adult's shape, with the line of her belly drawn on her.
            assert.deepEqual([...pregnant.px].map(Boolean), [...adult.px].map(Boolean), `${fleece} ${headOrientation}: the same shape as an adult`);
            // (Seen from the front, the belly of a sheep with no wool is all under her head.)
            if (!(headOrientation === "front" && (fleece === "patchy" || fleece === "sheared"))) assert.notEqual(look(pregnant), look(adult), `${fleece} ${headOrientation}: the line of her belly shows`);
        }
    }
    // Her poses, colours and wool go with her through every stage, and the other species do not have the choice.
    for (const sheepStage of sheepStages) {
        const r = buildAnimal({ species: "sheep", sheepStage, woolColor: "#3366cc", bodyColor: "#cc9933", eatPose: "reach", eyePose: "closed", headPose: "lowered", legPose: "contactLeft" });
        assert.deepEqual([r.width, r.height], [size.width, size.height]);
        assert.ok(coloursOf(r).has("#3366cc") && coloursOf(r).has("#cc9933"), `${sheepStage}: her colours`);
    }
    assert.equal(resolveAnimalConfig({ species: "sheep", sheepStage: "huge" }).sheepStage, "adult");
    assert.equal(animalKey({ species: "cow", sheepStage: "lamb" }), animalKey({ species: "cow" }));
    assert.equal(animalKey({ species: "sheep", stage: "calf" }), animalKey({ species: "sheep" }), "a cow's stage is not a sheep's");
});

test("a lamb has not so much wool, least of all on her head: less on top of her head at each younger stage", () => {
    // Wool is the one thing in these colours: a custom wool colour no other part is drawn in.
    const wool = new Set(["#ff00ff", "#b800b8", "#ff4dff", "#660066"]);
    const onHead = (r) => {
        // Rows from the top down to the eyes, in the half of the picture the head is in (she faces right).
        let eyes = r.height;
        for (let y = 0; y < r.height; y += 1) for (let x = 0; x < r.width; x += 1) if (r.colors[r.px[y * r.width + x]]?.toLowerCase() === animalInk.eye.toLowerCase()) eyes = Math.min(eyes, y);
        let n = 0;
        for (let y = 0; y < eyes; y += 1) for (let x = Math.floor(r.width / 2); x < r.width; x += 1) if (wool.has(r.colors[r.px[y * r.width + x]]?.toLowerCase())) n += 1;
        return n;
    };
    for (const fleece of ["full", "growing"]) {
        const [lamb, juvenile, adult] = ["lamb", "juvenile", "adult"].map((sheepStage) => onHead(buildAnimal({ species: "sheep", fleece, sheepStage, woolColor: "#ff00ff", headOrientation: "right" })));
        assert.ok(lamb < juvenile && juvenile <= adult, `${fleece}: wool on the head is ${lamb} for a lamb, ${juvenile} for a juvenile and ${adult} for an adult`);
        assert.ok(lamb > 0, `${fleece}: a lamb still has a tuft`);
    }
    // A sheep with no wool to speak of is the same at every age: a lamb has nothing more taken from her.
    for (const fleece of ["patchy", "sheared"]) {
        const [lamb, adult] = ["lamb", "adult"].map((sheepStage) => onHead(buildAnimal({ species: "sheep", fleece, sheepStage, woolColor: "#ff00ff", headOrientation: "right" })));
        assert.ok(lamb <= adult, `${fleece}: ${lamb} against ${adult}`);
    }
});

test("a lamb\'s legs show, and her body is not as thick as an adult\'s", () => {
    // Her legs are the outline of her face\'s colour, so a custom body colour finds them: count the rows of them up from the bottom of the picture (the outline of a custom ramp is 0.4 of it).
    const outline = "#14293d";
    const legRows = (r) => {
        const has = (y) => [...Array(r.width).keys()].some((x) => r.colors[r.px[y * r.width + x]]?.toLowerCase() === outline);
        const some = (y) => [...Array(r.width).keys()].some((x) => r.px[y * r.width + x]);
        let y = r.height - 1;
        while (y >= 0 && !some(y)) y -= 1;
        let rows = 0;
        while (y >= 0 && has(y)) { rows += 1; y -= 1; }
        return rows;
    };
    // Seen from behind there is no head to touch the ground in the same colour, so only there do the rows measure her legs.
    for (const headOrientation of ["back"]) {
        for (const fleece of ["full", "growing"]) {
            const lamb = buildAnimal({ species: "sheep", sheepStage: "lamb", fleece, bodyColor: "#336699", headOrientation });
            const juvenile = buildAnimal({ species: "sheep", sheepStage: "juvenile", fleece, bodyColor: "#336699", headOrientation });
            assert.ok(legRows(lamb) >= 2, `${fleece} ${headOrientation}: a lamb\'s legs show (${legRows(lamb)} rows)`);
            assert.ok(legRows(juvenile) >= 2, `${fleece} ${headOrientation}: a juvenile\'s legs show (${legRows(juvenile)} rows)`);
        }
    }
    // Her body is slim, not just small: she is less than half of an adult in what is drawn (a lamb scaled from an adult would be about four in ten, and her head is big for her body).
    const area = (r) => [...r.px].filter(Boolean).length;
    const [lamb, adult] = ["lamb", "adult"].map((sheepStage) => area(buildAnimal({ species: "sheep", sheepStage, headOrientation: "right" })));
    assert.ok(lamb < adult * 0.5, `a lamb is ${lamb} pixels against an adult\'s ${adult}`);
});

test("seen from the front a sheep is symmetric at every stage: her eyes, her legs and the wool on her head are on one line down the middle", () => {
    const eyeColour = animalInk.eye.toLowerCase();
    const legColour = "#14293d"; // the outline of a custom body colour of #336699, which is what her legs are drawn in
    const wool = new Set(["#ff00ff", "#b800b8", "#ff4dff", "#660066"]);
    const columns = (r, rows, test) => {
        const found = [];
        for (const y of rows) for (let x = 0; x < r.width; x += 1) if (test(r.colors[r.px[y * r.width + x]]?.toLowerCase())) found.push(x);
        return found.length ? { first: Math.min(...found), last: Math.max(...found) } : undefined;
    };
    for (const fleece of animalFleeces) {
        for (const sheepStage of sheepStages) {
            const r = buildAnimal({ species: "sheep", sheepStage, fleece, bodyColor: "#336699", woolColor: "#ff00ff", headOrientation: "front" });
            const label = `${sheepStage} ${fleece}`;
            const everyRow = [...Array(r.height).keys()];
            let bottom = r.height - 1;
            while (bottom >= 0 && !columns(r, [bottom], Boolean)) bottom -= 1;
            const legs = columns(r, [bottom], (c) => c === legColour);
            const eyes = columns(r, everyRow, (c) => c === eyeColour);
            assert.ok(legs && eyes, `${label}: legs and eyes are there`);
            const [legMiddle, eyeMiddle] = [(legs.first + legs.last) / 2, (eyes.first + eyes.last) / 2];
            assert.equal(legMiddle, eyeMiddle, `${label}: her legs (${legMiddle}) are under her eyes (${eyeMiddle})`);
            // The wool above her eyes, when she has any there, is on the same line.
            const top = columns(r, everyRow.filter((y) => y < everyRow.find((row) => columns(r, [row], (c) => c === eyeColour))), (c) => wool.has(c));
            if (top) assert.ok(Math.abs((top.first + top.last) / 2 - eyeMiddle) <= 0.5, `${label}: the wool on her head (${(top.first + top.last) / 2}) is over her eyes (${eyeMiddle})`);
        }
    }
});

test("seen from behind a sheep is symmetric at every stage: her body, her ears, her legs and the wool above her back are on one line down the middle", () => {
    const face = new Set(["#336699", "#25496e", "#7094b8"]); // the ramp of a body colour of #336699, but its outline: her ears are the only thing in it from behind
    const legColour = "#14293d";
    const wool = new Set(["#ff00ff", "#b800b8", "#ff4dff", "#660066"]);
    for (const fleece of animalFleeces) {
        for (const sheepStage of sheepStages) {
            const r = buildAnimal({ species: "sheep", sheepStage, fleece, bodyColor: "#336699", woolColor: "#ff00ff", headOrientation: "back" });
            const label = `${sheepStage} ${fleece}`;
            const colourAt = (x, y) => r.colors[r.px[y * r.width + x]]?.toLowerCase();
            const extent = (rows, test) => {
                const xs = [];
                for (const y of rows) for (let x = 0; x < r.width; x += 1) if (test(colourAt(x, y))) xs.push(x);
                return xs.length ? (Math.min(...xs) + Math.max(...xs)) / 2 : undefined;
            };
            const rows = [...Array(r.height).keys()];
            const filled = (y) => [...Array(r.width).keys()].some((x) => r.px[y * r.width + x]);
            const bottom = rows.filter(filled).pop();
            const legs = extent([bottom], (c) => c === legColour);
            // Her body, in the row above the legs (the legs are the bottom two rows).
            const body = extent([bottom - 2], Boolean);
            const ears = extent(rows, (c) => face.has(c));
            assert.ok(legs !== undefined && body !== undefined, `${label}: legs and body`);
            assert.equal(body, legs, `${label}: her body (${body}) is over her legs (${legs})`);
            if (ears !== undefined) assert.equal(ears, body, `${label}: her ears (${ears}) are level with her body (${body})`);
            // The wool above her back (the tuft on her head) is on the same line, to within the half pixel that a tuft of odd width cannot avoid.
            const tuft = extent(rows.filter((y) => y < bottom - 8), (c) => wool.has(c));
            if (tuft !== undefined && fleece !== "sheared") assert.ok(Math.abs(tuft - body) <= 0.5, `${label}: the wool over her back (${tuft}) is over her body (${body})`);
        }
    }
});

test("a lamb and a juvenile have only the line of the snout on their small faces; the nostrils come with an adult", () => {
    const [base, shadow, eye] = ["#336699", "#25496e", animalInk.eye.toLowerCase()];
    for (const fleece of animalFleeces) {
        for (const sheepStage of sheepStages) {
            const r = buildAnimal({ species: "sheep", sheepStage, fleece, bodyColor: base, headOrientation: "front" });
            const at = (x, y) => r.colors[r.px[y * r.width + x]]?.toLowerCase();
            // The marks on her face: runs of the face's shadow tone with the face's base tone on both sides (the shading along the edges of the face touches its outline).
            const marks = [];
            const eyes = [];
            for (let y = 0; y < r.height; y += 1) {
                for (let x = 0; x < r.width; x += 1) {
                    if (at(x, y) === eye) eyes.push(x);
                    if (at(x, y) !== shadow || at(x - 1, y) === shadow) continue;
                    let last = x;
                    while (at(last + 1, y) === shadow) last += 1;
                    if (at(x - 1, y) === base && at(last + 1, y) === base) marks.push({ first: x, last });
                }
            }
            const label = `${sheepStage} ${fleece}`;
            const small = sheepStage === "lamb" || sheepStage === "juvenile";
            assert.equal(marks.length, small ? 1 : 3, `${label}: ${marks.length} marks`);
            const snout = marks.find((m) => m.last > m.first);
            assert.ok(snout, `${label}: the line of the snout is there`);
            // It is under the middle of her face, between her eyes.
            assert.equal((snout.first + snout.last) / 2, (Math.min(...eyes) + Math.max(...eyes)) / 2, `${label}: the snout is between her eyes`);
        }
    }
});

test("from the side a lamb's snout line is two pixels wide, the same as from the front", () => {
    const [base, shadow] = ["#336699", "#25496e"];
    const runs = (sheepStage, headOrientation) => {
        const r = buildAnimal({ species: "sheep", sheepStage, bodyColor: base, headOrientation });
        const at = (x, y) => r.colors[r.px[y * r.width + x]]?.toLowerCase();
        const found = [];
        for (let y = 0; y < r.height; y += 1) for (let x = 0; x < r.width; x += 1) {
            if (at(x, y) !== shadow || at(x - 1, y) === shadow) continue;
            let last = x;
            while (at(last + 1, y) === shadow) last += 1;
            // A mark has the face's base tone on both sides; the shading along the edge of the face touches its outline.
            if (at(x - 1, y) === base && at(last + 1, y) === base) found.push(last - x + 1);
        }
        return found;
    };
    for (const headOrientation of ["right", "left"]) assert.deepEqual(runs("lamb", headOrientation), [2], `a lamb facing ${headOrientation}`);
    assert.deepEqual(runs("lamb", "front"), [2]);
});

test("a lamb's closed eyes are further apart than the other stages' are, because her small face pulls them in", () => {
    const eye = animalInk.eye.toLowerCase();
    const extent = (r) => {
        const xs = [];
        for (let y = 0; y < r.height; y += 1) for (let x = 0; x < r.width; x += 1) if (r.colors[r.px[y * r.width + x]]?.toLowerCase() === eye) xs.push(x);
        return xs.length ? { first: Math.min(...xs), last: Math.max(...xs) } : undefined;
    };
    // How far each closed eye reaches out past the open one on its side: [left, right]. A closed eye is two pixels reaching outward from where the open eye is.
    const reach = (sheepStage, headOrientation) => {
        const open = extent(buildAnimal({ species: "sheep", sheepStage, headOrientation }));
        const closed = extent(buildAnimal({ species: "sheep", sheepStage, headOrientation, eyePose: "closed" }));
        return [open.first - closed.first, closed.last - open.last];
    };
    for (const sheepStage of sheepStages) {
        for (const headOrientation of ["front", "right", "left"]) {
            // The other stages reach one pixel out on each side. A lamb\'s small face pulls hers in, so hers start a pixel further out, which puts her front eyes where the others\' are; from the
            // side the eye furthest from her body reaches two pixels out and the one nearest it one, a pixel nearer the other eye (facing right that is the left eye, facing left the right).
            const expected = sheepStage === "lamb" && headOrientation === "right" ? [1, 2] : sheepStage === "lamb" && headOrientation === "left" ? [2, 1] : [1, 1];
            assert.deepEqual(reach(sheepStage, headOrientation), expected, `${sheepStage} ${headOrientation}`);
        }
    }
    // Seen from the front a lamb's closed eyes are symmetric about her face, as her open ones are.
    const [open, closed] = [undefined, "closed"].map((eyePose) => extent(buildAnimal({ species: "sheep", sheepStage: "lamb", headOrientation: "front", ...(eyePose ? { eyePose } : {}) })));
    assert.equal(open.first + open.last, closed.first + closed.last);
});

test("a lamb's tongue is two pixels wide from the front and from the side; the others' are four and three", () => {
    const tongue = animalInk.tongue.toLowerCase();
    const width = (sheepStage, headOrientation) => {
        const r = buildAnimal({ species: "sheep", sheepStage, headOrientation, tonguePose: "out" });
        const xs = [];
        for (let y = 0; y < r.height; y += 1) for (let x = 0; x < r.width; x += 1) if (r.colors[r.px[y * r.width + x]]?.toLowerCase() === tongue) xs.push(x);
        return Math.max(...xs) - Math.min(...xs) + 1;
    };
    for (const headOrientation of ["front", "right", "left"]) assert.equal(width("lamb", headOrientation), 2, `lamb ${headOrientation}`);
    for (const sheepStage of ["juvenile", "adult", "pregnant"]) {
        assert.equal(width(sheepStage, "front"), 4, `${sheepStage} front`);
        assert.equal(width(sheepStage, "right"), 3, `${sheepStage} right`);
    }
});

/** The red of a chicken's picture, as her comb (above her eyes) and her wattle (under her beak): the pixels of each, and the rows of her eyes and beak. */
function redOf(r) {
    const at = (colour) => {
        const found = [];
        for (let y = 0; y < r.height; y += 1) for (let x = 0; x < r.width; x += 1) if (r.colors[r.px[y * r.width + x]]?.toLowerCase() === colour.toLowerCase()) found.push([x, y]);
        return found;
    };
    const [eyes, beaks, reds] = [animalInk.eye, animalInk.beak, animalInk.comb.base].map(at);
    const [eyeRow, beakRow] = [eyes.length ? Math.min(...eyes.map((p) => p[1])) : undefined, beaks.length ? Math.min(...beaks.map((p) => p[1])) : undefined];
    return { eyeRow, beakRow, comb: reds.filter(([, y]) => y < (eyeRow ?? beakRow ?? r.height)), wattle: reds.filter(([, y]) => beakRow !== undefined && y > beakRow) };
}

/** How many pixels of comb a chicken has, from a view: a taller comb is more of her. */
const combPixels = (comb, headOrientation) => redOf(buildAnimal({ species: "chicken", coat: "white", comb, wattle: "short", headOrientation })).comb.length;

test("a chicken always has a comb and a wattle, in the height and the length she has: short, medium or tall, and short, medium or long", () => {
    assert.deepEqual([...chickenCombs], ["short", "medium", "tall"]);
    assert.deepEqual([...chickenWattles], ["short", "medium", "long"]);
    assert.equal(defaultAnimalConfig.comb, "medium");
    assert.equal(defaultAnimalConfig.wattle, "medium");
    // There is no leaving them out: the old values, and anything else, are the default, and a chicken has her comb and her wattle in every picture.
    for (const old of ["none", "single", "huge", 3, null]) {
        assert.equal(resolveAnimalConfig({ species: "chicken", comb: old }).comb, "medium", `comb ${JSON.stringify(old)}`);
        assert.equal(resolveAnimalConfig({ species: "chicken", wattle: old }).wattle, "medium", `wattle ${JSON.stringify(old)}`);
    }
    assert.equal(animalKey({ species: "chicken", comb: "none" }), animalKey({ species: "chicken" }));
    // The other species have neither.
    assert.equal(animalKey({ species: "duck", comb: "tall", wattle: "long" }), animalKey({ species: "duck" }));
    assert.ok(animalChoices.chicken.includes("comb") && animalChoices.chicken.includes("wattle"));
    const heights = { short: 2, medium: 3, tall: 4 };
    const lengths = { short: 1, medium: 2, long: 3 };
    for (const view of ["front", "right", "back"]) assert.ok(combPixels("short", view) < combPixels("medium", view) && combPixels("medium", view) < combPixels("tall", view), `${view}: a taller comb is more comb`);
    for (const coat of animalCoatsFor("chicken")) {
        for (const comb of chickenCombs) {
            for (const wattle of chickenWattles) {
                for (const [view, across] of [["front", 2], ["right", 1], ["left", 1], ["back", undefined]]) {
                    const red = redOf(buildAnimal({ species: "chicken", coat, comb, wattle, headOrientation: view }));
                    const label = `${coat} ${comb} comb, ${wattle} wattle, ${view}`;
                    // The comb is as many rows tall as it is high, from every view.
                    assert.equal(new Set(red.comb.map((p) => p[1])).size, heights[comb], `${label}: the comb is ${heights[comb]} rows`);
                    // The wattle hangs from under the beak, the length it has: two across from the front and one from the side, and none from behind, where there is no beak.
                    if (view === "back") assert.equal(red.wattle.length, 0, `${label}: no wattle from behind`);
                    else {
                        assert.equal(red.wattle.length, across * lengths[wattle], `${label}: the wattle`);
                        const rows = red.wattle.map((p) => p[1]);
                        assert.deepEqual([Math.min(...rows), Math.max(...rows)], [red.beakRow + 1, red.beakRow + lengths[wattle]], `${label}: it hangs from the row under the beak`);
                    }
                }
            }
        }
    }
});

test("a chicken's comb stands on one row in every view and grows upwards, and her eyes, beak and wattle are at the same rows from the front and from the side", () => {
    for (const coat of animalCoatsFor("chicken")) {
        const bases = new Set();
        for (const comb of chickenCombs) {
            const tops = [];
            for (const view of ["front", "right", "back"]) {
                const red = redOf(buildAnimal({ species: "chicken", coat, comb, headOrientation: view }));
                const rows = red.comb.map((p) => p[1]);
                tops.push(Math.min(...rows));
                bases.add(Math.max(...rows));
            }
            assert.equal(new Set(tops).size, 1, `${coat} ${comb}: the comb is at the same height from the front, the side and behind (${tops})`);
        }
        assert.equal(bases.size, 1, `${coat}: every comb stands on the same row (${[...bases]})`);
        // Taller combs start higher: a row each.
        const top = (comb) => Math.min(...redOf(buildAnimal({ species: "chicken", coat, comb, headOrientation: "front" })).comb.map((p) => p[1]));
        assert.equal(top("short") - top("medium"), 1);
        assert.equal(top("medium") - top("tall"), 1);
        for (const wattle of chickenWattles) {
            const [front, side] = ["front", "right"].map((headOrientation) => redOf(buildAnimal({ species: "chicken", coat, wattle, headOrientation })));
            assert.equal(side.eyeRow, front.eyeRow, `${coat}: the eyes`);
            assert.equal(side.beakRow, front.beakRow, `${coat}: the beak`);
            assert.deepEqual([...new Set(side.wattle.map((p) => p[1]))], [...new Set(front.wattle.map((p) => p[1]))], `${coat} ${wattle}: the rows of the wattle`);
            assert.equal(front.beakRow, front.eyeRow + 1, `${coat}: the beak is the row under the eyes`);
        }
    }
});

test("a chicken can hold her wings folded, loose, lowered, out or raised, and flap them: each a different picture on the same canvas, and only a chicken has the choice", () => {
    assert.deepEqual([...animalWingPoses], ["folded", "hang", "down", "out", "up"]);
    assert.deepEqual([...flapCycle], ["up", "out", "down", "out"]);
    assert.deepEqual([...spreadCycle], ["hang", "down", "out"]);
    assert.deepEqual([...foldCycle], ["down", "hang", "folded"]);
    assert.equal(defaultAnimalConfig.wingPose, "folded");
    assert.ok(animalChoices.chicken.includes("wingPose"));
    for (const species of ["cow", "dog", "sheep"]) assert.ok(!animalChoices[species].includes("wingPose"), species);
    assert.ok(animalChoices.duck.includes("wingPose"), "a duck has them too");
    assert.equal(resolveAnimalConfig({ species: "chicken", wingPose: "flapping" }).wingPose, "folded");
    assert.equal(resolveAnimalConfig({ species: "chicken", wingPose: "up" }).wingPose, "up");
    assert.notEqual(animalKey({ species: "duck", wingPose: "up" }), animalKey({ species: "duck" }));
    const size = animalSize("chicken");
    const look = (r) => [...r.px].map((p) => r.colors[p]).join(",");
    for (const coat of animalCoatsFor("chicken")) {
        for (const headOrientation of ["front", "right", "left", "back"]) {
            const pictures = animalWingPoses.map((wingPose) => buildAnimal({ species: "chicken", coat, wingPose, headOrientation }));
            for (const r of pictures) assert.deepEqual([r.width, r.height], [size.width, size.height], `${coat} ${headOrientation}: one canvas`);
            for (let a = 0; a < pictures.length; a += 1) for (let b = a + 1; b < pictures.length; b += 1) assert.notEqual(look(pictures[a]), look(pictures[b]), `${coat} ${headOrientation}: ${animalWingPoses[a]} differs from ${animalWingPoses[b]}`);
        }
    }
    // Seen from the front or from behind, the wings are a pair: each row of her is as far to one side of the middle as to the other.
    for (const headOrientation of ["front", "back"]) {
        for (const wingPose of animalWingPoses) {
            const r = buildAnimal({ species: "chicken", wingPose, headOrientation });
            const middles = new Set();
            for (let y = 0; y < r.height; y += 1) {
                const xs = [...Array(r.width).keys()].filter((x) => r.px[y * r.width + x]);
                if (xs.length) middles.add((xs[0] + xs[xs.length - 1]) / 2);
            }
            assert.equal(middles.size, 1, `${headOrientation} ${wingPose}: symmetric (${[...middles]})`);
        }
    }
    // Flapping only moves the wings: her head and her feet are where they were.
    const [folded, up] = ["folded", "up"].map((wingPose) => buildAnimal({ species: "chicken", wingPose, headOrientation: "front" }));
    const row = (r, y) => [...r.px].slice(y * r.width, (y + 1) * r.width).map((p) => r.colors[p]).join(",");
    assert.equal(row(up, size.height - 1), row(folded, size.height - 1), "her feet");
});

test("a chicken's wing is the same wing at every angle: as long raised, out and lowered, and joined to her body at the same row", () => {
    // The wing is what a picture has that the folded one does not: her body, head and legs are the same in both.
    const size = animalSize("chicken");
    const outside = (r, folded) => {
        // Pixels that are in this picture and not in the folded one.
        const found = [];
        for (let y = 0; y < r.height; y += 1) for (let x = 0; x < r.width; x += 1) if (r.px[y * r.width + x] && !folded.px[y * r.width + x]) found.push([x, y]);
        return found;
    };
    for (const headOrientation of ["front", "back"]) {
        const folded = buildAnimal({ species: "chicken", wingPose: "folded", headOrientation });
        const reach = {};
        for (const wingPose of ["up", "out", "down"]) {
            const added = outside(buildAnimal({ species: "chicken", wingPose, headOrientation }), folded);
            const left = added.filter(([x]) => x < size.width / 2);
            // How far the wing reaches from her body: the most distant of its pixels, across.
            reach[wingPose] = Math.max(...left.map((p) => (size.width - 1) / 2 - p[0]));
        }
        // The same length raised and lowered (the diagonals), and the same reach across when it is level: a wing turned about her shoulder is not longer or shorter.
        assert.equal(reach.up, reach.down, `${headOrientation}: raised and lowered reach as far`);
        assert.ok(Math.abs(reach.out - reach.up) <= 1, `${headOrientation}: level it reaches ${reach.out}, raised ${reach.up}`);
    }
});

test("a chicken's tail is normal or a rooster's sickle, in the colour of her coat, one of the colours of feathers, or a custom colour", () => {
    assert.deepEqual([...chickenTails], ["normal", "sickle"]);
    assert.deepEqual([...chickenTailPlumages], ["coat", "black", "green", "bronze", "white"]);
    assert.deepEqual(Object.keys(chickenPlumage), chickenTailPlumages.filter((p) => p !== "coat"), "a colour for each of the feathers\' colours but the coat");
    assert.equal(defaultAnimalConfig.tail, "normal");
    assert.equal(defaultAnimalConfig.tailPlumage, "coat");
    assert.equal(defaultAnimalConfig.tailColor, "");
    for (const choice of ["tail", "tailPlumage", "tailColor"]) {
        assert.ok(animalChoices.chicken.includes(choice), `a chicken has ${choice}`);
        for (const other of othersWithout(choice)) assert.ok(!animalChoices[other].includes(choice), `${other} has no ${choice}`);
    }
    // Only fixed names and valid hex colours are taken; anything else is the default, and the other species ignore all three.
    assert.equal(resolveAnimalConfig({ species: "chicken", tail: "huge" }).tail, "normal");
    assert.equal(resolveAnimalConfig({ species: "chicken", tailPlumage: "pink" }).tailPlumage, "coat");
    assert.equal(resolveAnimalConfig({ species: "chicken", tailColor: "#ABC" }).tailColor, "#aabbcc");
    for (const bad of ["red", "#12345", "#gggggg", 3, null, {}]) assert.equal(resolveAnimalConfig({ species: "chicken", tailColor: bad }).tailColor, "", JSON.stringify(bad));
    assert.equal(animalKey({ species: "duck", tail: "sickle" }), animalKey({ species: "duck" }));
    assert.equal(animalKey({ species: "chicken", tailColor: "#abc" }), animalKey({ species: "chicken", tailColor: "#AABBCC" }));
});

test("a sickle tail is a long arch over a chicken's rump from the side and over her back from behind; seen from the front, where there is no tail, nothing changes", () => {
    const size = animalSize("chicken");
    const look = (r) => [...r.px].map((p) => r.colors[p]).join(",");
    const filled = (r) => [...r.px].filter(Boolean).length;
    for (const coat of animalCoatsFor("chicken")) {
        for (const headOrientation of ["front", "right", "left", "back"]) {
            const [normal, sickle] = chickenTails.map((tail) => buildAnimal({ species: "chicken", coat, tail, headOrientation }));
            for (const r of [normal, sickle]) assert.deepEqual([r.width, r.height], [size.width, size.height], `${coat} ${headOrientation}: one canvas`);
            if (headOrientation === "front") assert.equal(look(sickle), look(normal), `${coat}: no tail from the front`);
            else {
                assert.notEqual(look(sickle), look(normal), `${coat} ${headOrientation}: a sickle is not a normal tail`);
                // From the side it is a lot more of her; from behind it arches over what is already there, so it is at least as much of her, if not more.
                if (headOrientation === "back") assert.ok(filled(sickle) >= filled(normal), `${coat} ${headOrientation}: it is not less of her (${filled(normal)}, ${filled(sickle)})`);
                else assert.ok(filled(sickle) > filled(normal) + 6, `${coat} ${headOrientation}: and it is more of her (${filled(normal)}, ${filled(sickle)})`);
            }
        }
    }
});

test("a tail's colour: the coat's, a colour of feathers, or a custom one; the rest of her stays her own", () => {
    const colours = (r) => new Set([...r.px].filter(Boolean).map((p) => r.colors[p].toLowerCase()));
    const tones = (ramp) => Object.values(ramp).map((c) => c.toLowerCase());
    for (const tail of chickenTails) {
        for (const coat of animalCoatsFor("chicken")) {
            for (const headOrientation of ["right", "back"]) {
                const plain = colours(buildAnimal({ species: "chicken", coat, tail, headOrientation }));
                // A plumage puts its colours in the picture, and leaves her coat's where it is (her body).
                for (const plumage of ["black", "green", "bronze", "white"]) {
                    const r = colours(buildAnimal({ species: "chicken", coat, tail, tailPlumage: plumage, headOrientation }));
                    assert.ok(tones(chickenPlumage[plumage]).some((c) => r.has(c)), `${coat} ${tail} ${plumage} ${headOrientation}: the plumage colour`);
                    assert.ok(r.has(animalCoats[coat].base.toLowerCase()), `${coat} ${tail} ${plumage} ${headOrientation}: and her body is her coat's`);
                }
                // A custom colour is shaded the way an icon's is, and is the tail only.
                const custom = colours(buildAnimal({ species: "chicken", coat, tail, tailColor: "#3366cc", headOrientation }));
                assert.ok(["#3366cc", "#254993", "#7094db", "#142952"].some((c) => custom.has(c)), `${coat} ${tail} ${headOrientation}: the custom colour, shaded, is her tail`);
                assert.ok(custom.has(animalCoats[coat].base.toLowerCase()), `${coat} ${tail} ${headOrientation}: and her body is her coat's`);
                assert.ok(plain.size > 0);
            }
        }
        // And it is the tail only: from the front there is no tail, so no colour of it.
        const front = colours(buildAnimal({ species: "chicken", coat: "white", tail, tailColor: "#3366cc", headOrientation: "front" }));
        assert.ok(!front.has("#3366cc"), "no custom colour from the front");
    }
    // A custom colour wins over a plumage.
    const both = colours(buildAnimal({ species: "chicken", tail: "sickle", tailPlumage: "green", tailColor: "#3366cc", headOrientation: "right" }));
    assert.ok(["#3366cc", "#254993", "#7094db", "#142952"].some((c) => both.has(c)), "the custom colour, shaded");
    assert.ok(!tones(chickenPlumage.green).some((c) => both.has(c)), "none of the plumage's colours");
    assert.ok(tones(chickenPlumage.green).length === 4);
});

test("a chicken's comb and wattle are one red: bright, as she was drawn, pale, or a custom colour", () => {
    assert.deepEqual([...chickenCombShades], ["bright", "pale"]);
    assert.deepEqual(Object.keys(chickenCombColours), [...chickenCombShades]);
    assert.deepEqual(chickenCombColours.bright, animalInk.comb, "bright is the red she always had");
    assert.equal(defaultAnimalConfig.combShade, "bright");
    assert.equal(defaultAnimalConfig.combColor, "");
    for (const choice of ["combShade", "combColor"]) {
        assert.ok(animalChoices.chicken.includes(choice));
        for (const other of othersWithout(choice)) assert.ok(!animalChoices[other].includes(choice), `${other} has no ${choice}`);
    }
    assert.equal(resolveAnimalConfig({ species: "chicken", combShade: "green" }).combShade, "bright");
    assert.equal(resolveAnimalConfig({ species: "chicken", combColor: "#ABC" }).combColor, "#aabbcc");
    for (const bad of ["red", "#12345", 3, null, {}]) assert.equal(resolveAnimalConfig({ species: "chicken", combColor: bad }).combColor, "", JSON.stringify(bad));
    assert.equal(animalKey({ species: "duck", combShade: "pale", combColor: "#ff0000" }), animalKey({ species: "duck" }));
    // Comb and wattle are flat in one tone, so the colour is the base of the red: it is in the comb above her eyes and in the wattle under her beak, from the front and from the side,
    // and nowhere else; from behind there is only the comb.
    const reds = (r, colour) => {
        const found = [];
        for (let y = 0; y < r.height; y += 1) for (let x = 0; x < r.width; x += 1) if (r.colors[r.px[y * r.width + x]]?.toLowerCase() === colour.toLowerCase()) found.push([x, y]);
        return found;
    };
    const cases = [
        [{ combShade: "bright" }, chickenCombColours.bright.base],
        [{ combShade: "pale" }, chickenCombColours.pale.base],
        [{ combShade: "pale", combColor: "#3366cc" }, "#3366cc"]
    ];
    for (const comb of chickenCombs) {
        for (const view of ["front", "right", "back"]) {
            const where = (choice, colour) => JSON.stringify(reds(buildAnimal({ species: "chicken", coat: "white", comb, wattle: "medium", ...choice, headOrientation: view }), colour));
            const [first] = cases;
            assert.notEqual(where(first[0], first[1]), "[]", `${comb} ${view}: there is red`);
            // The same pixels, in each colour: her comb and wattle, and nothing else.
            for (const [choice, colour] of cases) assert.equal(where(choice, colour), where(first[0], first[1]), `${JSON.stringify(choice)} ${comb} ${view}: her comb and wattle are ${colour}`);
        }
    }
    // Pale is paler than bright, and only the comb and wattle change: her coat is her coat's.
    const brightness = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
    assert.ok(brightness(chickenCombColours.pale.base) > brightness(chickenCombColours.bright.base));
    // And the pale red is not close to the orange of her beak, which sits against it: it is clearly darker, and still a red.
    assert.ok(brightness(animalInk.beak) - brightness(chickenCombColours.pale.base) >= 15, `the pale red (${brightness(chickenCombColours.pale.base)}) is darker than the beak (${brightness(animalInk.beak)})`);
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(chickenCombColours.pale.base.slice(i, i + 2), 16));
    assert.ok(r > g + 60 && r > b + 60, "still a red");
    const [bright, pale] = ["bright", "pale"].map((combShade) => buildAnimal({ species: "chicken", coat: "brown", combShade, headOrientation: "right" }));
    assert.deepEqual([...bright.px].map(Boolean), [...pale.px].map(Boolean), "the same shape");
    assert.ok(reds(pale, animalCoats.brown.base).length === reds(bright, animalCoats.brown.base).length && reds(bright, animalCoats.brown.base).length > 0, "and the same coat");
});

test("a chicken's comb sweeps back along her head from the side, not straight up: its top is further back than its base, and from the front and behind it stands up", () => {
    const red = chickenCombColours.bright.base.toLowerCase();
    const comb = (comb, headOrientation) => {
        const r = buildAnimal({ species: "chicken", coat: "white", comb, wattle: "short", headOrientation });
        const eye = animalInk.eye.toLowerCase();
        let eyeRow = r.height;
        for (let y = 0; y < r.height; y += 1) for (let x = 0; x < r.width; x += 1) if (r.colors[r.px[y * r.width + x]]?.toLowerCase() === eye) eyeRow = Math.min(eyeRow, y);
        const rows = new Map();
        for (let y = 0; y < eyeRow; y += 1) for (let x = 0; x < r.width; x += 1) if (r.colors[r.px[y * r.width + x]]?.toLowerCase() === red) rows.set(y, [...(rows.get(y) ?? []), x]);
        // The first column and the last column of the comb in each row, from the top down.
        return [...rows.entries()].sort((a, b) => a[0] - b[0]).map(([, xs]) => ({ first: Math.min(...xs), last: Math.max(...xs) }));
    };
    for (const kind of chickenCombs) {
        const side = comb(kind, "right");
        assert.ok(side.length >= 2, `${kind}: more than a row`);
        const [top, base] = [side[0], side[side.length - 1]];
        // She faces right, so back is to the left: the top of the comb is further back than its base, at both its edges, and no row of it is further forward than the base.
        assert.ok(top.first < base.first, `${kind}: the top starts further back than the base (${JSON.stringify(side)})`);
        assert.ok(top.last < base.last, `${kind}: and ends further back (${JSON.stringify(side)})`);
        assert.ok(side.every((row) => row.last <= base.last), `${kind}: no row of it is further forward than its base`);
        // From the front and from behind it is straight: each row starts in the same column.
        assert.equal(new Set(comb(kind, "front").map((row) => row.first)).size, 1, `${kind}: straight up from the front`);
        assert.equal(new Set(comb(kind, "back").map((row) => row.first)).size, 1, `${kind}: and from behind`);
    }
    const reach = (kind) => comb(kind, "right")[0].first;
    assert.ok(reach("tall") <= reach("medium") && reach("medium") <= reach("short"), "a taller comb reaches further back, or as far");
});

test("a chicken can raise and lower her head, to peck, on a body that stays where it is", () => {
    assert.deepEqual([...peckCycle], ["raised", "lowered", "level"]);
    assert.ok(animalChoices.chicken.includes("headPose") && animalChoices.chicken.includes("tailPose"));
    const size = animalSize("chicken");
    const eye = animalInk.eye.toLowerCase();
    const eyes = (r) => {
        const found = [];
        for (let y = 0; y < r.height; y += 1) for (let x = 0; x < r.width; x += 1) if (r.colors[r.px[y * r.width + x]]?.toLowerCase() === eye) found.push([x, y]);
        return found;
    };
    // From the side her lowered head is down at the ground in front of her feet, so only the columns of her feet (the first 13, or the last 13 when she faces left) are compared.
    const row = (r, y, side) => [...r.px].slice(y * r.width, (y + 1) * r.width).map((p) => r.colors[p]).slice(...(side === "right" ? [0, 13] : side === "left" ? [r.width - 13] : [0])).join(",");
    for (const coat of animalCoatsFor("chicken")) {
        for (const headOrientation of ["front", "right", "left", "back"]) {
            const [raised, level, lowered] = ["raised", "level", "lowered"].map((headPose) => buildAnimal({ species: "chicken", coat, headPose, headOrientation }));
            const label = `${coat} ${headOrientation}`;
            for (const r of [raised, level, lowered]) assert.deepEqual([r.width, r.height], [size.width, size.height], `${label}: one canvas`);
            const look = (r) => [...r.px].map((p) => r.colors[p]).join(",");
            assert.notEqual(look(raised), look(level), `${label}: raised is not level`);
            assert.notEqual(look(lowered), look(level), `${label}: lowered is not level`);
            // Her feet are where they were: the bottom rows of the picture are the same in every pose.
            for (const y of [size.height - 1, size.height - 2]) {
                assert.equal(row(raised, y, headOrientation), row(level, y, headOrientation), `${label}: her feet, raised`);
                assert.equal(row(lowered, y, headOrientation), row(level, y, headOrientation), `${label}: her feet, lowered`);
            }
            // From the front and the side her face is higher raised, and lower lowered; from behind there is no face.
            if (headOrientation !== "back") {
                const [er, el, ed] = [raised, level, lowered].map((r) => Math.min(...eyes(r).map((p) => p[1])));
                assert.ok(er < el && el < ed, `${label}: her eyes are at rows ${er}, ${el} and ${ed}`);
            }
        }
    }
});

test("a chicken shakes her tail: to one side and the other from behind, back and forth along her body from the side, and not at all from the front, where there is none to see", () => {
    const size = animalSize("chicken");
    const look = (r) => [...r.px].map((p) => r.colors[p]).join(",");
    for (const tail of ["normal", "sickle"]) {
        for (const headOrientation of ["front", "right", "left", "back"]) {
            const [left, level, right] = ["left", "level", "right"].map((tailPose) => buildAnimal({ species: "chicken", coat: "brown", tail, tailPose, headOrientation }));
            const label = `${tail} ${headOrientation}`;
            for (const r of [left, level, right]) assert.deepEqual([r.width, r.height], [size.width, size.height], `${label}: one canvas`);
            if (headOrientation === "front") {
                assert.equal(look(left), look(level), `${label}: nothing to see`);
                assert.equal(look(right), look(level), `${label}: nothing to see`);
            } else {
                assert.notEqual(look(left), look(level), `${label}: left is not level`);
                assert.notEqual(look(right), look(level), `${label}: right is not level`);
                assert.notEqual(look(left), look(right), `${label}: left is not right`);
            }
        }
    }
    // Only her tail moves: her head and her feet are the same in every pose.
    const [left, right] = ["left", "right"].map((tailPose) => buildAnimal({ species: "chicken", tailPose, headOrientation: "right" }));
    const row = (r, y) => [...r.px].slice(y * r.width, (y + 1) * r.width).map((p) => r.colors[p]).join(",");
    assert.equal(row(left, size.height - 1), row(right, size.height - 1), "her feet");
    // From the side the tail swings back and forth about where it joins her: the rows it is in stay the same and it moves along them, its tip furthest. A custom colour finds it.
    const tail = (tailPose, tailKind, headOrientation) => {
        const r = buildAnimal({ species: "chicken", coat: "white", tail: tailKind, tailColor: "#ff00ff", tailPose, headOrientation });
        const found = [];
        const mine = new Set(["#ff00ff", "#b800b8", "#ff4dff", "#660066"]);
        for (let y = 0; y < r.height; y += 1) for (let x = 0; x < r.width; x += 1) if (mine.has(r.colors[r.px[y * r.width + x]]?.toLowerCase())) found.push([x, y]);
        return found;
    };
    for (const tailKind of ["normal", "sickle"]) {
        const [left, level, right] = ["left", "level", "right"].map((pose) => tail(pose, tailKind, "right"));
        const [top, root] = [(pixels) => Math.min(...pixels.map((p) => p[1])), (pixels) => Math.max(...pixels.map((p) => p[1]))];
        // The tip stays on its row (it swings along the row, it does not rise or fall); swung forward some of the tail is behind her body, which is drawn over it, so the rows below may show less.
        assert.equal(top(left), top(level), `${tailKind}: the tip stays on its row when it swings left`);
        assert.equal(top(right), top(level), `${tailKind}: and when it swings right`);
        const middle = (pixels, y) => pixels.filter((p) => p[1] === y).reduce((a, p) => a + p[0], 0) / pixels.filter((p) => p[1] === y).length;
        // She faces right, so left is back: the tip (the top row) is further back swung left and further forward swung right, and the root (the bottom row) is where it was.
        assert.ok(middle(left, top(left)) < middle(level, top(level)) && middle(level, top(level)) < middle(right, top(right)), `${tailKind}: the tip swings back and forth`);
        // The root, the lowest of it that shows, moves less than the tip.
        const tipMove = Math.abs(middle(left, top(left)) - middle(right, top(right)));
        assert.ok(Math.abs(middle(left, root(left)) - middle(right, root(right))) < tipMove, `${tailKind}: the root moves less than the tip`);
        // Facing the other way it is the same swing, turned round.
        const [lleft, llevel, lright] = ["left", "level", "right"].map((pose) => tail(pose, tailKind, "left"));
        assert.ok(middle(lleft, top(lleft)) > middle(llevel, top(llevel)) && middle(llevel, top(llevel)) > middle(lright, top(lright)), `${tailKind}: facing left, turned round`);
    }
    // The shake is the same cycle as a cow\'s tail: play tailCycle quickly.
    assert.deepEqual([...tailCycle], ["left", "level", "right", "level"]);
});

test("a chicken scratches the ground with a foot: one leg is lifted and then raked, the other stays, and no other species has it", () => {
    assert.deepEqual([...scratchCycle], ["lift", "rake"]);
    assert.deepEqual([...animalScratchPoses], ["none", "lift", "rake"]);
    assert.ok(animalChoices.chicken.includes("scratchPose"));
    assert.ok(!animalChoices.cow.includes("scratchPose"));
    for (const headOrientation of ["right", "front", "back"]) {
        const look = (scratchPose) => buildAnimal({ species: "chicken", scratchPose, headOrientation });
        const key = (r) => Array.from(r.px).join();
        const none = key(look("none"));
        const lift = key(look("lift"));
        const rake = key(look("rake"));
        assert.notEqual(lift, none, `${headOrientation}: lifted differs from standing`);
        assert.notEqual(rake, lift, `${headOrientation}: raked differs from lifted`);
        assert.equal(look("lift").width, look("none").width, "the canvas does not change");
    }
    // An unknown pose is ignored, and a cow ignores it.
    assert.equal(resolveAnimalConfig({ species: "chicken", scratchPose: "dance" }).scratchPose, "none");
    assert.equal(resolveAnimalConfig({ species: "cow", scratchPose: "lift" }).scratchPose, "none");
});

test("a chicken's chest is the colour of her coat, one of the colours of feathers, or a custom colour, from the front and the side, and not from behind", () => {
    const colours = (r) => new Set([...r.px].filter(Boolean).map((p) => r.colors[p].toLowerCase()));
    assert.deepEqual([...chickenChestPlumages], ["coat", ...Object.keys(chickenPlumage)]);
    assert.equal(defaultAnimalConfig.chestPlumage, "coat");
    assert.equal(defaultAnimalConfig.chestColor, "");
    for (const choice of ["chestPlumage", "chestColor"]) {
        assert.ok(animalChoices.chicken.includes(choice));
        for (const other of othersWithout(choice)) assert.ok(!animalChoices[other].includes(choice));
    }
    assert.equal(resolveAnimalConfig({ species: "chicken", chestPlumage: "pink" }).chestPlumage, "coat");
    assert.equal(resolveAnimalConfig({ species: "chicken", chestColor: "#ABC" }).chestColor, "#aabbcc");
    for (const bad of ["red", "#12345", 3, null, {}]) assert.equal(resolveAnimalConfig({ species: "chicken", chestColor: bad }).chestColor, "");
    assert.equal(animalKey({ species: "dog", chestColor: "#ff0000" }), animalKey({ species: "dog" }));
    for (const headOrientation of ["front", "right"]) {
        const plain = buildAnimal({ species: "chicken", coat: "white", headOrientation });
        const custom = buildAnimal({ species: "chicken", coat: "white", chestColor: "#3366cc", headOrientation });
        assert.ok(colours(custom).has("#3366cc"), `${headOrientation}: the custom chest colour`);
        assert.ok(!colours(plain).has("#3366cc"));
        const black = colours(buildAnimal({ species: "chicken", coat: "white", chestPlumage: "black", headOrientation }));
        assert.ok(black.has(chickenPlumage.black.base.toLowerCase()), `${headOrientation}: black chest`);
        assert.ok(colours(custom).has(animalCoats.white.base.toLowerCase()), `${headOrientation}: the rest of her stays her coat's`);
    }
    assert.ok(!colours(buildAnimal({ species: "chicken", coat: "white", chestColor: "#3366cc", headOrientation: "back" })).has("#3366cc"), "no chest from behind");
});

test("a chicken's wings and head can be a colour of feathers or a custom one, and the rest of her stays her coat's", () => {
    const colours = (r) => new Set([...r.px].filter(Boolean).map((p) => r.colors[p].toLowerCase()));
    assert.deepEqual([...chickenWingPlumages], ["coat", ...Object.keys(chickenPlumage)]);
    assert.deepEqual([...chickenHeadPlumages], ["coat", ...Object.keys(chickenPlumage)]);
    for (const part of ["wing", "head"]) {
        assert.equal(defaultAnimalConfig[part + "Plumage"], "coat");
        assert.equal(defaultAnimalConfig[part + "Color"], "");
        for (const choice of [part + "Plumage", part + "Color"]) {
            assert.ok(animalChoices.chicken.includes(choice));
            for (const other of othersWithout(choice)) assert.ok(!animalChoices[other].includes(choice));
        }
        assert.equal(resolveAnimalConfig({ species: "chicken", [part + "Plumage"]: "pink" })[part + "Plumage"], "coat");
        assert.equal(resolveAnimalConfig({ species: "chicken", [part + "Color"]: "#ABC" })[part + "Color"], "#aabbcc");
        assert.equal(resolveAnimalConfig({ species: "chicken", [part + "Color"]: "red" })[part + "Color"], "");
    }
    const coat = animalCoats.white.base.toLowerCase();
    for (const headOrientation of ["front", "right", "back"]) {
        // From behind a folded wing is not drawn, so only a spread one shows its colour there.
        for (const wingPose of headOrientation === "back" ? ["out"] : ["folded", "out"]) {
            const r = colours(buildAnimal({ species: "chicken", coat: "white", wingColor: "#3366cc", wingPose, headOrientation }));
            const wingShows = r.has("#3366cc") || r.has("#254993") || r.has("#7094db") || r.has("#142952");
            assert.ok(wingShows, `${headOrientation} ${wingPose}: the wing colour`);
            assert.ok(r.has(coat), `${headOrientation} ${wingPose}: the body is her coat's`);
        }
        const head = colours(buildAnimal({ species: "chicken", coat: "white", headPlumage: "black", headOrientation }));
        assert.ok(head.has(chickenPlumage.black.base.toLowerCase()), `${headOrientation}: black head`);
        assert.ok(head.has(coat), `${headOrientation}: the body is her coat's`);
    }
});

test("a chicken's neck feathers, back and legs: optional, by name or hex colour, and a plain chicken is only her coat", () => {
    const colours = (r) => new Set([...r.px].filter(Boolean).map((p) => r.colors[p].toLowerCase()));
    const blue = ["#3366cc", "#254993", "#7094db", "#142952"];
    assert.deepEqual([...chickenHacklePlumages], ["coat", ...Object.keys(chickenPlumage)]);
    assert.deepEqual([...chickenSaddlePlumages], ["coat", ...Object.keys(chickenPlumage)]);
    assert.deepEqual([...chickenLegShades], Object.keys(chickenLegColours));
    assert.equal(defaultAnimalConfig.legShade, "yellow");
    for (const key of ["hackleColor", "saddleColor", "legColor"]) assert.equal(defaultAnimalConfig[key], "");
    for (const key of ["hacklePlumage", "saddlePlumage"]) assert.equal(defaultAnimalConfig[key], "coat");
    for (const choice of ["hacklePlumage", "hackleColor", "saddlePlumage", "saddleColor", "legShade", "legColor"]) {
        assert.ok(animalChoices.chicken.includes(choice));
        for (const other of othersWithout(choice)) assert.ok(!animalChoices[other].includes(choice));
    }
    assert.equal(resolveAnimalConfig({ species: "chicken", legShade: "blue" }).legShade, "yellow");
    assert.equal(resolveAnimalConfig({ species: "chicken", legColor: "#ABC" }).legColor, "#aabbcc");
    assert.equal(resolveAnimalConfig({ species: "chicken", saddleColor: "red" }).saddleColor, "");
    // Without them a chicken is her coat, her comb, wattle, beak, eyes and legs, and nothing else.
    for (const headOrientation of ["front", "right", "back"]) {
        const plain = buildAnimal({ species: "chicken", coat: "white", headOrientation });
        const same = buildAnimal({ species: "chicken", coat: "white", hacklePlumage: "coat", saddlePlumage: "coat", chestPlumage: "coat", legShade: "yellow", headOrientation });
        assert.deepEqual(same.px, plain.px, `${headOrientation}: the defaults are the plain chicken`);
        const hackle = buildAnimal({ species: "chicken", coat: "white", hackleColor: "#3366cc", headOrientation });
        assert.ok(blue.some((c) => colours(hackle).has(c)), `${headOrientation}: neck feathers`);
        const saddle = colours(buildAnimal({ species: "chicken", coat: "white", saddleColor: "#3366cc", headOrientation }));
        assert.equal(blue.some((c) => saddle.has(c)), headOrientation !== "front", `${headOrientation}: back is not drawn from the front`);
        const legs = colours(buildAnimal({ species: "chicken", coat: "white", legColor: "#3366cc", headOrientation }));
        assert.ok(legs.has("#3366cc"), `${headOrientation}: legs`);
        assert.ok(!legs.has(animalInk.legs.toLowerCase()), `${headOrientation}: and none of the old leg colour`);
        for (const shade of chickenLegShades) assert.ok(colours(buildAnimal({ species: "chicken", coat: "white", legShade: shade, headOrientation })).has(chickenLegColours[shade].toLowerCase()), `${headOrientation} ${shade}`);
    }
});

test("a random chicken goes through every choice, and is a silkie or is not: she never has some of a silkie's parts and not the rest", () => {
    const seen = {};
    const keys = ["chickenStage", "chestPlumage", "wingPlumage", "headPlumage", "hacklePlumage", "saddlePlumage", "tailPlumage", "combShade", "comb", "wattle", "tail", "coat"];
    const tables = { chickenStage: chickenStages, chestPlumage: chickenChestPlumages, wingPlumage: chickenWingPlumages, headPlumage: chickenHeadPlumages, hacklePlumage: chickenHacklePlumages, saddlePlumage: chickenSaddlePlumages, tailPlumage: chickenTailPlumages, combShade: chickenCombShades, comb: chickenCombs, wattle: chickenWattles, tail: chickenTails, coat: animalCoatsFor("chicken") };
    let silkies = 0;
    for (let seed = 0; seed < 600; seed++) {
        const r = randomAnimal("chicken", seed);
        for (const key of keys) (seen[key] ??= new Set()).add(r[key]);
        const parts = [r.crest !== "none", r.muffs !== "none", r.legFeathers !== "none", r.fluff !== "smooth", r.beakShade !== "orange", r.faceShade !== "none", r.earlobe !== "none", r.legShade === "dark"];
        const silkie = parts.every(Boolean);
        assert.ok(silkie || !parts.some(Boolean), `seed ${seed}: all of a silkie's parts or none: ${parts}`);
        if (silkie) {
            silkies++;
            assert.deepEqual([r.crest, r.muffs, r.legFeathers, r.fluff, r.beakShade, r.faceShade, r.earlobe, r.legShade, r.comb, r.wattle, r.tail], ["puff", "muffs", "feathered", "fluffy", "dark", "dark", "turquoise", "dark", "short", "short", "normal"]);
        } else assert.ok(r.legShade !== "dark" && r.crest === "none", `seed ${seed}: an ordinary chicken`);
    }
    // A random chick is one colour, with none of the grown bird's coloured feathers.
    let chicks = 0;
    for (let seed = 0; seed < 600; seed++) {
        const r = randomAnimal("chicken", seed);
        if (r.chickenStage !== "chick") continue;
        chicks++;
        for (const key of ["tailPlumage", "chestPlumage", "wingPlumage", "headPlumage", "hacklePlumage", "saddlePlumage"]) assert.equal(r[key], "coat", `seed ${seed}: a chick's ${key}`);
        assert.notEqual(r.legShade, "green", `seed ${seed}: a chick's legs`);
    }
    assert.ok(chicks > 100, "random chicks come up");
    assert.ok(silkies > 100 && silkies < 500, `both kinds come up (${silkies} silkies of 600)`);
    for (const key of keys) assert.deepEqual([...seen[key]].sort(), [...tables[key]].sort(), `${key}: every choice comes up`);
    for (const species of ["cow", "dog", "duck", "sheep"]) {
        const r = randomAnimal(species, 3);
        assert.equal(r.crest, "none");
        if (species !== "duck") assert.equal(r.legShade, "yellow");
    }
});

test("a silkie's parts: a crest, muffs, feathered legs, a fluffy body, a dark beak, bare skin on the face and earlobes, each optional and each in every view it can be seen", () => {
    const colours = (r) => new Set([...r.px].filter(Boolean).map((p) => r.colors[p].toLowerCase()));
    const build = (extra, headOrientation) => buildAnimal({ species: "chicken", coat: "white", headOrientation, ...extra });
    const seen = (r) => JSON.stringify([...r.px].map((p) => (p ? r.colors[p] : null)));
    const differs = (extra, headOrientation) => seen(build(extra, headOrientation)) !== seen(build({}, headOrientation));
    // Defaults are the plain chicken, and the other species have none of them.
    assert.deepEqual([...chickenCrests], ["none", "small", "puff"]);
    assert.deepEqual(defaultAnimalConfig.crest, "none");
    for (const choice of ["crest", "muffs", "legFeathers", "fluff", "beakShade", "beakColor", "faceShade", "faceColor", "earlobe", "earlobeColor"]) {
        assert.ok(animalChoices.chicken.includes(choice));
        for (const other of othersWithout(choice)) assert.ok(!animalChoices[other].includes(choice), `${other} has no ${choice}`);
    }
    for (const headOrientation of ["front", "right", "back"]) {
        const plain = build({}, headOrientation);
        assert.equal(seen(build({ crest: "none", muffs: "none", legFeathers: "none", fluff: "smooth", beakShade: "orange", faceShade: "none", earlobe: "none" }, headOrientation)), seen(plain));
        for (const crest of ["small", "puff"]) assert.ok(differs({ crest }, headOrientation), `${headOrientation} ${crest}`);
        assert.ok(differs({ legFeathers: "feathered" }, headOrientation), `${headOrientation} feathered legs`);
        assert.ok(differs({ fluff: "fluffy" }, headOrientation), `${headOrientation} fluffy`);
        // Seen from behind there is no face to see: no muffs, face or lobes.
        for (const extra of [{ muffs: "muffs" }, { faceShade: "dark" }, { earlobe: "turquoise" }, { beakShade: "dark" }]) {
            assert.equal(differs(extra, headOrientation), headOrientation !== "back", `${headOrientation} ${JSON.stringify(extra)}`);
        }
    }
    for (const view of ["front", "right"]) {
        assert.ok(colours(build({ beakShade: "dark" }, view)).has(chickenBeakColours.dark.toLowerCase()));
        assert.ok(!colours(build({ beakShade: "dark" }, view)).has(animalInk.beak.toLowerCase()), "no orange beak left");
        assert.ok(colours(build({ faceColor: "#3366cc" }, view)).has("#3366cc"), "a custom face colour is a face");
        assert.ok(colours(build({ earlobe: "turquoise" }, view)).has(chickenEarlobeColours.turquoise.toLowerCase()));
        assert.ok(colours(build({ earlobeColor: "#ff00ff" }, view)).has("#ff00ff"));
        assert.ok(colours(build({ beakColor: "#ff00ff" }, view)).has("#ff00ff"));
    }
    assert.equal(resolveAnimalConfig({ species: "chicken", crest: "huge" }).crest, "none");
    assert.equal(resolveAnimalConfig({ species: "chicken", faceColor: "red" }).faceColor, "");
    assert.equal(resolveAnimalConfig({ species: "chicken", earlobeColor: "#ABC" }).earlobeColor, "#aabbcc");
    assert.equal(animalKey({ species: "duck", crest: "puff", earlobe: "red" }), animalKey({ species: "duck" }));
    // Feathered legs move with the legs: a walking pose still has its feathers, and the picture is the same size as the plain chicken's.
    for (const legPose of ["neutral", "contactLeft", "contactRight"]) for (const view of ["front", "right"]) {
        const plain = build({ legPose }, view);
        const silkie = build({ legPose, legFeathers: "feathered", crest: "puff", muffs: "muffs", fluff: "fluffy" }, view);
        assert.equal(silkie.width, plain.width, `${legPose} ${view}`);
        assert.equal(silkie.height, plain.height, `${legPose} ${view}`);
    }
    // The silkie preset is all of them, and everything in it is a real choice.
    const silkie = resolveAnimalConfig({ ...chickenBreeds.silkie });
    assert.deepEqual([silkie.crest, silkie.muffs, silkie.legFeathers, silkie.fluff, silkie.beakShade, silkie.faceShade, silkie.earlobe, silkie.legShade, silkie.comb], ["puff", "muffs", "feathered", "fluffy", "dark", "dark", "turquoise", "dark", "short"]);
    assert.equal(silkie.coat, "white");
    for (const view of ["front", "right", "back"]) assert.ok(buildAnimal({ ...chickenBreeds.silkie, headOrientation: view }).width > 0);
});

test("a chicken grows: a chick, a juvenile, an adult, each smaller than the next, standing on one line, and only an adult has what makes her a rooster", () => {
    assert.deepEqual([...chickenStages], ["chick", "juvenile", "adult"]);
    assert.equal(defaultAnimalConfig.chickenStage, "adult");
    assert.ok(animalChoices.chicken.includes("chickenStage"));
    for (const other of ["cow", "dog", "duck", "sheep"]) assert.ok(!animalChoices[other].includes("chickenStage"));
    assert.equal(resolveAnimalConfig({ species: "chicken", chickenStage: "hen" }).chickenStage, "adult");
    assert.equal(animalKey({ species: "duck", chickenStage: "chick" }), animalKey({ species: "duck" }));
    const colours = (r) => new Set([...r.px].filter(Boolean).map((p) => r.colors[p].toLowerCase()));
    const bounds = (r) => {
        let [top, bottom, left, right] = [Infinity, -1, Infinity, -1];
        r.px.forEach((p, i) => { if (p) { const [x, y] = [i % r.width, Math.floor(i / r.width)]; top = Math.min(top, y); bottom = Math.max(bottom, y); left = Math.min(left, x); right = Math.max(right, x); } });
        return { top, bottom, left, right, w: right - left, h: bottom - top };
    };
    for (const headOrientation of ["right", "front", "back"]) {
        const [chick, juvenile, adult] = chickenStages.map((chickenStage) => buildAnimal({ species: "chicken", coat: "brown", comb: "tall", wattle: "long", chickenStage, headOrientation }));
        const [b1, b2, b3] = [chick, juvenile, adult].map(bounds);
        assert.ok(b1.h < b2.h && b2.h < b3.h, `${headOrientation}: taller as she grows (${b1.h}, ${b2.h}, ${b3.h})`);
        assert.ok(b1.w <= b2.w && b2.w <= b3.w, `${headOrientation}: wider as she grows`);
        const area = (r) => [...r.px].filter(Boolean).length;
        assert.ok(area(chick) < area(juvenile) && area(juvenile) < area(adult), `${headOrientation}: more of her as she grows`);
        assert.equal(b1.bottom, b3.bottom, `${headOrientation}: a chick stands on the same line as an adult`);
        assert.equal(b2.bottom, b3.bottom, `${headOrientation}: and so does a juvenile`);
        if (headOrientation !== "back") {
            // The comb and wattle are red: a chick has none, a juvenile's are small, and an adult's are what she has.
            const red = (r) => [...r.px].filter((p) => p && r.colors[p].toLowerCase() === "#e0525f").length;
            assert.equal(red(chick), 0, `${headOrientation}: a chick has no comb or wattle`);
            assert.ok(red(juvenile) > 0 && red(juvenile) < red(adult), `${headOrientation}: a juvenile's are smaller than a tall comb and a long wattle`);
        }
    }
    // A chick is yellow, white, brown or black, whatever the coat: golden and grey are yellow.
    const allowed = [chickenDown, animalCoats.white, animalCoats.brown, animalCoats.black].map((r) => r.base.toLowerCase());
    for (const coat of animalCoatsFor("chicken")) {
        for (const headOrientation of ["right", "front", "back"]) {
            const chick = buildAnimal({ species: "chicken", coat, chickenStage: "chick", headOrientation });
            const body = chickenChickCoats[coat].base.toLowerCase();
            assert.ok(allowed.includes(body), `${coat}: a chick colour`);
            assert.ok(colours(chick).has(body), `${coat} ${headOrientation}: the body is ${body}`);
            assert.ok(![animalCoats.golden.base, animalCoats.grey.base].some((c) => colours(chick).has(c.toLowerCase())), `${coat} ${headOrientation}: not golden or grey`);
        }
    }
    assert.deepEqual(Object.keys(chickenChickCoats), animalCoatsFor("chicken"));
    assert.equal(chickenChickCoats.golden, chickenDown);
    assert.equal(chickenChickCoats.grey, chickenDown);
    assert.equal(chickenChickCoats.white, animalCoats.white);
    for (const stage of ["chick", "juvenile"]) assert.equal(JSON.stringify(buildAnimal({ species: "chicken", tail: "sickle", chickenStage: stage }).px), JSON.stringify(buildAnimal({ species: "chicken", tail: "normal", chickenStage: stage }).px), `${stage}: no sickle`);
    // They walk, peck and spread their wings like an adult: a step moves the legs, at every stage.
    for (const chickenStage of chickenStages) for (const headOrientation of ["right", "front"]) {
        const still = buildAnimal({ species: "chicken", chickenStage, headOrientation, legPose: "neutral" });
        const step = buildAnimal({ species: "chicken", chickenStage, headOrientation, legPose: "contactLeft" });
        assert.notEqual(JSON.stringify(still.px), JSON.stringify(step.px), `${chickenStage} ${headOrientation}: a step moves her legs`);
        assert.equal(step.width, still.width);
    }
});

test("a chick is one colour: the colours of feathers a grown bird has do not apply to her, wherever she got them", () => {
    const colours = (r) => new Set([...r.px].filter(Boolean).map((p) => r.colors[p].toLowerCase()));
    for (const headOrientation of ["right", "front", "back"]) for (const coat of animalCoatsFor("chicken")) {
        const plain = colours(buildAnimal({ species: "chicken", coat, chickenStage: "chick", headOrientation }));
        const dressed = buildAnimal({ species: "chicken", coat, chickenStage: "chick", headOrientation, headPlumage: "green", wingPlumage: "bronze", tailPlumage: "green", chestPlumage: "black", hacklePlumage: "green", saddlePlumage: "bronze" });
        assert.deepEqual([...colours(dressed)].sort(), [...plain].sort(), `${coat} ${headOrientation}`);
        for (const tone of Object.values(chickenPlumage.green)) assert.ok(!colours(dressed).has(tone.toLowerCase()) || plain.has(tone.toLowerCase()), `${coat} ${headOrientation}: no green`);
    }
});

test("a chick flaps her wings, scratches the ground and wiggles only the end of her tail", () => {
    const key = (r) => JSON.stringify([...r.px].map((p) => (p ? r.colors[p] : null)));
    const diff = (a, b) => [...a.px].reduce((n, p, i) => n + ((p ? a.colors[p] : null) !== (b.px[i] ? b.colors[b.px[i]] : null) ? 1 : 0), 0);
    const chick = (extra, headOrientation) => buildAnimal({ species: "chicken", coat: "brown", chickenStage: "chick", headOrientation, ...extra });
    for (const headOrientation of ["right", "front", "back"]) {
        // Every wing pose is a different picture, so a flap moves.
        const poses = animalWingPoses.map((wingPose) => key(chick({ wingPose }, headOrientation)));
        assert.equal(new Set(poses).size, animalWingPoses.length, `${headOrientation}: each wing pose looks different`);
        for (const cycle of [flapCycle, spreadCycle, foldCycle]) for (const wingPose of cycle) assert.ok(animalWingPoses.includes(wingPose));
        // The tail wiggles by a pixel or two, and not the whole of it: a few pixels differ, from either side of level.
        const level = chick({ tailPose: "level" }, headOrientation);
        if (headOrientation !== "front") for (const tailPose of ["left", "right"]) {
            const d = diff(level, chick({ tailPose }, headOrientation));
            assert.ok(d >= 1 && d <= 4, `${headOrientation} ${tailPose}: ${d} pixels move`);
        }
    }
    for (const headOrientation of ["right", "front"]) {
        const standing = chick({}, headOrientation);
        const lift = chick({ scratchPose: "lift" }, headOrientation);
        const rake = chick({ scratchPose: "rake" }, headOrientation);
        assert.notEqual(key(lift), key(standing), `${headOrientation}: one foot is lifted`);
        assert.notEqual(key(rake), key(lift), `${headOrientation}: and raked back`);
        assert.equal(lift.width, standing.width);
        // She still has both legs: the same number of leg pixels as when she stands.
        const legs = (r) => [...r.px].filter((p, i) => p && r.colors[p].toLowerCase() === "#d9902e" && Math.floor(i / r.width) >= r.height - 6).length;
        assert.ok(legs(lift) >= legs(standing) - 1 && legs(lift) <= legs(standing) + 1, `${headOrientation}: both legs are there`);
    }
});

test("a juvenile's body and head are one shape, in the middle: from the front and from behind she is symmetric, and her head is over her body, whatever she has on", () => {
    const bounds = (r) => {
        let [l, rr, t, b] = [Infinity, -1, Infinity, -1];
        r.px.forEach((p, i) => { if (p) { const [x, y] = [i % r.width, Math.floor(i / r.width)]; l = Math.min(l, x); rr = Math.max(rr, x); t = Math.min(t, y); b = Math.max(b, y); } });
        return { l, r: rr, t, b };
    };
    const symmetric = (r) => {
        const { l, r: rr } = bounds(r);
        const cells = new Set();
        r.px.forEach((p, i) => { if (p) cells.add(`${i % r.width},${Math.floor(i / r.width)}`); });
        return [...cells].every((k) => { const [x, y] = k.split(",").map(Number); return cells.has(`${l + rr - x},${y}`); });
    };
    let checked = 0;
    for (const headOrientation of ["front", "back"]) for (const wingPose of animalWingPoses) for (const comb of chickenCombs) for (const wattle of chickenWattles) for (const crest of chickenCrests) for (const muffs of chickenMuffs) for (const fluff of chickenFluffs) for (const legFeathers of chickenLegFeathers) {
        const config = { species: "chicken", coat: "brown", headOrientation, wingPose, comb, wattle, crest, muffs, fluff, legFeathers, chickenStage: "juvenile", chestPlumage: "black", hacklePlumage: "green", saddlePlumage: "bronze", faceShade: "dark", earlobe: "red" };
        const parts = buildAnimalParts(config);
        const [whole, adult] = [buildAnimal(config), buildAnimal({ ...config, chickenStage: "adult" })];
        const label = JSON.stringify({ headOrientation, wingPose, comb, wattle, crest, muffs, fluff, legFeathers });
        assert.ok(symmetric(parts.body), `body ${label}`);
        assert.ok(symmetric(parts.head), `head ${label}`);
        assert.ok(symmetric(whole), `whole ${label}`);
        // On the same middle line as the adult, and her head is over her body.
        const [a, b] = [bounds(whole), bounds(adult)];
        assert.equal(a.l + a.r, b.l + b.r, `centred like the adult ${label}`);
        const [body, head] = [bounds(parts.body), bounds(parts.head)];
        assert.equal(body.l + body.r, head.l + head.r, `head over body ${label}`);
        checked++;
    }
    assert.ok(checked > 1000);
    // From the side the head is on the body: it overlaps it across and meets it down, at every stage.
    for (const chickenStage of chickenStages) for (const wingPose of animalWingPoses) {
        const parts = buildAnimalParts({ species: "chicken", headOrientation: "right", chickenStage, wingPose, comb: "tall", crest: "puff", muffs: "muffs", legFeathers: "feathered", fluff: "fluffy" });
        const [body, head] = [bounds(parts.body), bounds(parts.head)];
        assert.ok(head.l <= body.r && head.r >= body.l, `${chickenStage} ${wingPose}: the head is over the body`);
        assert.ok(head.b >= body.t - 1, `${chickenStage} ${wingPose}: and meets it`);
        assert.ok(head.t < body.t, `${chickenStage} ${wingPose}: and is higher`);
    }
});

test("from behind her body and tail are in front of her head, and when she pecks her head goes down behind her body, at every stage", () => {
    for (const chickenStage of chickenStages) for (const tail of ["normal", "sickle"]) for (const headPose of ["level", "raised", "lowered"]) {
        const config = { species: "chicken", coat: "brown", comb: "tall", tail, headPose, chickenStage, headOrientation: "back", tailPose: "left" };
        const [whole, parts] = [buildAnimal(config), buildAnimalParts(config)];
        // Nothing of her head is drawn over her body: every pixel of the body is in the picture, as it is.
        parts.body.px.forEach((p, i) => {
            if (!p) return;
            assert.equal(whole.colors[whole.px[i]], parts.body.colors[p], `${chickenStage} ${tail} ${headPose}: her body is over her head at pixel ${i}`);
        });
    }
    // Lowered, her head is hidden by her body; level it is above it, so the comb shows.
    const comb = (r) => [...r.px].filter((p) => p && r.colors[p].toLowerCase() === "#e0525f").length;
    for (const chickenStage of ["juvenile", "adult"]) {
        const at = (headPose) => comb(buildAnimal({ species: "chicken", coat: "brown", comb: "tall", chickenStage, headPose, headOrientation: "back" }));
        assert.ok(at("lowered") < at("level"), `${chickenStage}: her comb goes down behind her`);
    }
});

test("a juvenile's head stays on her body when she pecks, and her two legs are covered alike by it", () => {
    const touches = (parts) => {
        const body = new Set();
        parts.body.px.forEach((p, i) => { if (p) body.add(`${i % parts.body.width},${Math.floor(i / parts.body.width)}`); });
        let hit = false;
        parts.head.px.forEach((p, i) => {
            if (!p || hit) return;
            const [x, y] = [i % parts.head.width, Math.floor(i / parts.head.width)];
            for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) if (body.has(`${x + dx},${y + dy}`)) hit = true;
        });
        return hit;
    };
    for (const chickenStage of chickenStages) for (const headPose of ["level", "raised", "lowered"]) for (const headOrientation of ["right", "front", "back"]) {
        const config = { species: "chicken", coat: "grey", comb: "tall", wattle: "long", chickenStage, headPose, headOrientation, tailPlumage: "bronze", chestPlumage: "white", wingPlumage: "green", headPlumage: "bronze", hacklePlumage: "black", saddlePlumage: "black", legShade: "pink" };
        assert.ok(touches(buildAnimalParts(config)), `${chickenStage} ${headPose} ${headOrientation}: the head is attached to the body`);
    }
    // From the front and from behind, level, her legs show the same amount below the body: as many leg pixels on each side of the middle, at every stage.
    for (const chickenStage of chickenStages) for (const headOrientation of ["front", "back"]) for (const legPose of ["neutral"]) for (const coat of animalCoatsFor("chicken")) {
        const r = buildAnimal({ species: "chicken", coat, chickenStage, headOrientation, legPose, legShade: "pink", wingPose: "folded" });
        let [l, rr] = [Infinity, -1];
        r.px.forEach((p, i) => { if (p) { const x = i % r.width; l = Math.min(l, x); rr = Math.max(rr, x); } });
        const side = { left: 0, right: 0 };
        r.px.forEach((p, i) => { if (p && r.colors[p].toLowerCase() === "#e8a0a0") side[i % r.width + 0.5 < (l + rr + 1) / 2 ? "left" : "right"]++; });
        assert.ok(side.left > 0, `${chickenStage} ${headOrientation} ${coat}: legs show`);
        assert.equal(side.left, side.right, `${chickenStage} ${headOrientation} ${coat}: both legs show alike`);
    }
});

test("a tail shakes at every stage a chicken has one: from behind and from the side, left and right are different from level and from each other, and a juvenile's shake is not scaled away", () => {
    const diff = (a, b) => [...a.px].reduce((n, p, i) => n + ((p ? a.colors[p] : null) !== (b.px[i] ? b.colors[b.px[i]] : null) ? 1 : 0), 0);
    for (const chickenStage of chickenStages) for (const headOrientation of ["right", "back"]) for (const fluff of ["smooth", "fluffy"]) {
        const at = (tailPose) => buildAnimal({ species: "chicken", coat: "brown", chickenStage, fluff, tailPose, headOrientation });
        for (const tailPose of ["left", "right"]) assert.ok(diff(at("level"), at(tailPose)) > 0, `${chickenStage} ${headOrientation} ${fluff} ${tailPose}: the tail moves`);
        assert.ok(diff(at("left"), at("right")) > 0, `${chickenStage} ${headOrientation} ${fluff}: and left is not right`);
    }
});

test("a chicken can close her eyes and have a snot bubble at her beak, small or large, at either side of it from the front, and sleeps in a cycle", () => {
    const key = (r) => JSON.stringify([...r.px].map((p) => (p ? r.colors[p] : null)));
    const bubbleColour = animalInk.bubble.toLowerCase();
    const colours = (r) => new Set([...r.px].filter(Boolean).map((p) => r.colors[p].toLowerCase()));
    for (const chickenStage of chickenStages) for (const headOrientation of ["right", "front"]) {
        const build = (extra) => buildAnimal({ species: "chicken", coat: "brown", chickenStage, headOrientation, headPose: "level", ...extra });
        const awake = build({});
        const asleep = build({ eyePose: "closed" });
        assert.notEqual(key(asleep), key(awake), `${chickenStage} ${headOrientation}: her eyes close`);
        assert.ok(!colours(awake).has(bubbleColour), `${chickenStage} ${headOrientation}: no bubble when awake`);
        const count = (r) => [...r.px].filter((p) => p && r.colors[p].toLowerCase() === bubbleColour).length;
        const [small, large] = [build({ eyePose: "closed", snot: "small" }), build({ eyePose: "closed", snot: "large" })];
        assert.ok(count(small) > 0 && count(large) > count(small), `${chickenStage} ${headOrientation}: a small bubble, and a larger one`);
        assert.equal(small.width, awake.width, "on the same canvas");
        if (headOrientation === "front") assert.notEqual(key(build({ eyePose: "closed", snot: "large", snotNostril: "left" })), key(build({ eyePose: "closed", snot: "large", snotNostril: "right" })), `${chickenStage}: the bubble is at either side of her beak`);
    }
    // The bubble is not drawn from behind, where there is no beak to see, and the other species with no nostrils have none of it.
    const back = (extra) => key(buildAnimal({ species: "chicken", headOrientation: "back", ...extra }));
    assert.equal(back({ snot: "large" }), back({}));
    assert.equal(resolveAnimalConfig({ species: "chicken", snot: "huge" }).snot, "none");
    // Her sleep cycle: her eyes closed and her head level, a bubble that grows, held and pops, once at each side.
    assert.equal(chickenSleepCycle.length, 8);
    assert.ok(chickenSleepCycle.every((f) => f.eyePose === "closed" && f.headPose === "level"));
    assert.deepEqual(chickenSleepCycle.map((f) => f.snot), ["none", "small", "large", "large", "none", "small", "large", "large"]);
    assert.equal(new Set(chickenSleepCycle.map((f) => key(buildAnimal({ species: "chicken", headOrientation: "front", ...f })))).size, 5);
});

test("a duck does what a chicken does with her wings, head, tail, feet and eyes, on its own canvas, and has none of what makes a chicken a chicken", () => {
    const key = (r) => JSON.stringify([...r.px].map((p) => (p ? r.colors[p] : null)));
    const size = animalSize("duck");
    for (const choice of ["wingPose", "scratchPose", "headPose", "tailPose", "eyePose", "snot", "snotNostril"]) assert.ok(animalChoices.duck.includes(choice), `a duck has ${choice}`);
    for (const choice of ["comb", "wattle", "tail", "crest", "muffs", "legFeathers", "fluff", "chickenStage", "hacklePlumage", "saddleColor", "faceShade", "earlobe"]) assert.ok(!animalChoices.duck.includes(choice), `a duck has no ${choice}`);
    for (const headOrientation of ["front", "right", "left", "back"]) {
        const build = (extra) => buildAnimal({ species: "duck", coat: "white", headOrientation, ...extra });
        const plain = build({});
        for (const extra of [{ wingPose: "out" }, { wingPose: "up" }, { wingPose: "hang" }, { wingPose: "down" }, { scratchPose: "lift" }, { scratchPose: "rake" }, { headPose: "lowered" }, { headPose: "raised" }, { tailPose: "left" }, { tailPose: "right" }]) {
            const r = build(extra);
            assert.equal(r.width, size.width, "on the same canvas");
            assert.equal(r.height, size.height, "on the same canvas");
            if (headOrientation === "front" && "tailPose" in extra) assert.equal(key(r), key(plain), "no tail from the front");
            else assert.notEqual(key(r), key(plain), `${headOrientation} ${JSON.stringify(extra)}`);
        }
    }
    // It sleeps: closed eyes, and a bubble at its bill that grows.
    const bubble = animalInk.bubble.toLowerCase();
    const count = (r) => [...r.px].filter((p) => p && r.colors[p].toLowerCase() === bubble).length;
    for (const headOrientation of ["right", "front"]) {
        const build = (extra) => buildAnimal({ species: "duck", headOrientation, ...extra });
        assert.notEqual(key(build({ eyePose: "closed" })), key(build({})));
        const [small, large] = [build({ eyePose: "closed", snot: "small" }), build({ eyePose: "closed", snot: "large" })];
        assert.ok(count(small) > 0 && count(large) > count(small));
        assert.equal(small.width, size.width);
    }
    // The chicken's own choices are ignored.
    assert.equal(animalKey({ species: "duck", comb: "tall", tail: "sickle", crest: "puff", chickenStage: "chick" }), animalKey({ species: "duck" }));
});

test("a duck's head, chest, wings, tail, bill and legs can each be a colour of feathers or a custom colour, and the rest of it stays its coat's", () => {
    const look = (r) => [...r.px].map((p) => (p ? r.colors[p].toLowerCase() : null));
    const hexes = (r) => new Set([...r.px].filter(Boolean).map((p) => r.colors[p].toLowerCase()));
    for (const headOrientation of ["right", "front", "back"]) {
        const plain = buildAnimal({ species: "duck", coat: "white", headOrientation });
        for (const extra of [{ headPlumage: "green" }, { headColor: "#336699" }, ...(headOrientation === "back" ? [] : [{ wingColor: "#336699" }]), ...(headOrientation === "front" ? [] : [{ tailPlumage: "bronze" }]), ...(headOrientation === "back" ? [] : [{ beakShade: "dark" }]), { legColor: "#336699" }, ...(headOrientation === "back" ? [] : [{ chestColor: "#336699" }])]) {
            assert.notDeepEqual(look(buildAnimal({ species: "duck", coat: "white", headOrientation, ...extra })), look(plain), `${headOrientation} ${JSON.stringify(extra)}`);
        }
    }
    // A custom colour is a validated hex colour, and a colour name that is not a colour of feathers is the coat's.
    assert.equal(resolveAnimalConfig({ species: "duck", headColor: "#ABC" }).headColor, "#aabbcc");
    assert.equal(resolveAnimalConfig({ species: "duck", headColor: "red" }).headColor, "");
    assert.equal(resolveAnimalConfig({ species: "duck", headPlumage: "pink" }).headPlumage, "coat");
    assert.ok(hexes(buildAnimal({ species: "duck", headOrientation: "front", headColor: "#336699" })).has("#336699"));
});

test("a duck can be speckled, mottled or patched, in the same place for the same seed, and have a white or a coloured ring round its neck", () => {
    const size = animalSize("duck");
    const look = (r) => [...r.px].map((p) => (p ? r.colors[p].toLowerCase() : null));
    assert.deepEqual([...duckPatterns], ["none", "speckled", "mottled", "patched"]);
    assert.deepEqual([...duckCollars], ["none", "ring"]);
    for (const choice of ["pattern", "patternColor", "spotSeed", "collar", "collarColor"]) {
        assert.ok(animalChoices.duck.includes(choice), `a duck has ${choice}`);
        for (const other of ["cow", "dog", "sheep", "chicken"].filter((o) => choice === "spotSeed" ? o !== "cow" && o !== "dog" : true)) assert.ok(!animalChoices[other].includes(choice), `${other} has no ${choice}`);
    }
    assert.equal(resolveAnimalConfig({ species: "duck", pattern: "stripy" }).pattern, "none");
    assert.equal(resolveAnimalConfig({ species: "duck", patternColor: "#ABC" }).patternColor, "#aabbcc");
    assert.equal(resolveAnimalConfig({ species: "duck", collarColor: "nope" }).collarColor, "");
    for (const headOrientation of ["right", "front", "back"]) {
        const build = (extra) => buildAnimal({ species: "duck", coat: "white", headOrientation, ...extra });
        const plain = build({});
        for (const pattern of ["speckled", "mottled", "patched"]) {
            const a = build({ pattern, spotSeed: 5 });
            assert.notDeepEqual(look(a), look(plain), `${headOrientation} ${pattern}`);
            assert.deepEqual(look(a), look(build({ pattern, spotSeed: 5 })), "the same seed, the same markings");
            // The body is small, so only some seeds differ, but not all of them are the same.
            assert.ok(new Set(Array.from({ length: 20 }, (_, seed) => JSON.stringify(look(build({ pattern, spotSeed: seed }))))).size > 1, `${headOrientation} ${pattern}: the seed changes the markings`);
            assert.equal(a.width, size.width);
            assert.equal(a.height, size.height);
            // The markings stay inside the duck: the same pixels are drawn, in other colours.
            assert.deepEqual([...look(a)].map(Boolean), [...look(plain)].map(Boolean), `${headOrientation} ${pattern}: within its outline`);
        }
        assert.notDeepEqual(look(build({ pattern: "patched", patternColor: "#ff0000" })), look(build({ pattern: "patched" })));
        assert.notDeepEqual(look(build({ collar: "ring" })), look(plain), `${headOrientation}: a ring`);
        assert.ok(new Set(look(build({ collar: "ring", collarColor: "#336699" }))).has("#336699"));
    }
    // A chicken ignores them.
    assert.equal(animalKey({ species: "chicken", pattern: "mottled", collar: "ring" }), animalKey({ species: "chicken" }));
    // The ready-made ducks are all different and all valid.
    const looks = Object.values(duckBreeds).map((b) => animalKey(b));
    assert.equal(new Set(looks).size, looks.length);
    for (const b of Object.values(duckBreeds)) assert.deepEqual(resolveAnimalConfig(b), resolveAnimalConfig(resolveAnimalConfig(b)));
});

test("a duck swims: afloat its legs and lower body are under the water, with foam where it meets them, and it floats, paddles, tips and upends, on the same canvas", () => {
    const look = (r) => JSON.stringify([...r.px].map((p) => (p ? r.colors[p].toLowerCase() : null)));
    const size = animalSize("duck");
    assert.deepEqual([...animalSwimPoses], ["none", "float", "paddle", "tip", "upend"]);
    assert.deepEqual([...swimCycle], ["float", "paddle"]);
    assert.deepEqual([...dabbleCycle], ["float", "tip", "upend", "upend", "tip", "float"]);
    assert.equal(defaultAnimalConfig.swimPose, "none");
    assert.ok(animalChoices.duck.includes("swimPose"));
    for (const other of ["chicken", "cow", "dog", "sheep"]) assert.ok(!animalChoices[other].includes("swimPose"), other);
    assert.equal(resolveAnimalConfig({ species: "duck", swimPose: "flying" }).swimPose, "none");
    assert.equal(animalKey({ species: "chicken", swimPose: "float" }), animalKey({ species: "chicken" }));
    const foam = "#e6f4f9";
    for (const headOrientation of ["right", "front", "back"]) {
        const build = (extra) => buildAnimal({ species: "duck", headOrientation, ...extra });
        const standing = build({});
        const pictures = animalSwimPoses.map((swimPose) => build({ swimPose }));
        assert.equal(new Set(pictures.map(look)).size, 5, `${headOrientation}: five different pictures`);
        for (const r of pictures) {
            assert.equal(r.width, size.width, "on the same canvas");
            assert.equal(r.height, size.height, "on the same canvas");
        }
        const rows = (r) => { let last = -1; for (let y = 0; y < r.height; y++) for (let x = 0; x < r.width; x++) if (r.px[y * r.width + x]) last = y; return last; };
        const lastOf = (r, colour) => { let last = -1; for (let y = 0; y < r.height; y++) for (let x = 0; x < r.width; x++) { const p = r.px[y * r.width + x]; if (p && r.colors[p].toLowerCase() === colour) last = y; } return last; };
        assert.ok(!look(standing).includes(foam), "no foam when it stands");
        for (const r of pictures.slice(1)) assert.ok(look(r).includes(foam), `${headOrientation}: foam`);
        // Afloat, nothing is drawn lower than the foam, which is under the legs and the lower body that it hides.
        assert.ok(rows(pictures[1]) < rows(standing), `${headOrientation}: the legs are under the water`);
        assert.equal(rows(pictures[1]), lastOf(pictures[1], foam), `${headOrientation}: the foam is the lowest thing`);
        // Upended, its head and its face are under the water: no eye, no bill, only the rump and the tail over the foam.
        const upended = build({ swimPose: "upend" });
        assert.ok(!look(upended).includes(animalInk.eye.toLowerCase()), `${headOrientation}: no eye`);
        assert.ok(!look(upended).includes(animalInk.beak.toLowerCase()), `${headOrientation}: no bill`);
    }
});

test("a duck eats grass: it lowers its head and has a tuft in its bill that is long as it bites and shorter as it chews, in the colour of the grass", () => {
    const look = (r) => JSON.stringify([...r.px].map((p) => (p ? r.colors[p].toLowerCase() : null)));
    const size = animalSize("duck");
    for (const choice of ["eatPose", "grass"]) assert.ok(animalChoices.duck.includes(choice), `a duck has ${choice}`);
    assert.ok(!animalChoices.chicken.includes("eatPose"));
    for (const headOrientation of ["right", "front"]) {
        const build = (extra) => buildAnimal({ species: "duck", headOrientation, ...extra });
        const pictures = ["none", "reach", "chew", "chew2"].map((eatPose) => build({ eatPose }));
        assert.equal(new Set(pictures.map(look)).size, 4, `${headOrientation}: four different pictures`);
        for (const r of pictures) {
            assert.equal(r.width, size.width, "on the same canvas");
            assert.equal(r.height, size.height, "on the same canvas");
        }
        assert.notEqual(look(build({ eatPose: "reach", grass: "hay" })), look(build({ eatPose: "reach", grass: "green" })), `${headOrientation}: the grass has its colour`);
        assert.ok(look(build({ eatPose: "reach", grass: "hay" })).includes(animalGrass.hay.toLowerCase()));
    }
    assert.equal(animalKey({ species: "chicken", eatPose: "reach" }), animalKey({ species: "chicken" }));
});

test("a chicken and a duck peck at the ground: from the side the lowered head is at the bottom of the picture, with the bill on the lowest rows, and the picture does not grow", () => {
    for (const [species, extra] of [["chicken", {}], ["chicken", { chickenStage: "juvenile" }], ["chicken", { chickenStage: "chick" }], ["duck", {}]]) {
        const size = animalSize(species);
        const bill = (species === "duck" ? animalInk.beak : animalInk.beak).toLowerCase();
        const lowestOf = (r, colour) => { let last = -1; for (let y = 0; y < r.height; y++) for (let x = 0; x < r.width; x++) { const p = r.px[y * r.width + x]; if (p && r.colors[p].toLowerCase() === colour) last = y; } return last; };
        const level = buildAnimal({ species, ...extra, headOrientation: "right", headPose: "level" });
        const lowered = buildAnimal({ species, ...extra, headOrientation: "right", headPose: "lowered" });
        assert.deepEqual([lowered.width, lowered.height], [size.width, size.height]);
        // The bill is within two rows of the bottom of the picture (the ground), where it was high up when level.
        assert.ok(size.height - 1 - lowestOf(lowered, bill) <= 2, `${species} ${JSON.stringify(extra)}: the bill is at the ground`);
        assert.ok(lowestOf(lowered, bill) > lowestOf(level, bill) + 3, `${species} ${JSON.stringify(extra)}: and was higher when level`);
    }
});

test("a swimming duck's head bobs: a pixel further forward when paddling than when floating", () => {
    const heads = (swimPose) => buildAnimalParts({ species: "duck", headOrientation: "right", swimPose });
    const [floating, paddling] = [heads("float"), heads("paddle")];
    const left = (r) => { let l = r.width; for (let y = 0; y < r.height; y++) for (let x = 0; x < r.width; x++) if (r.px[y * r.width + x]) l = Math.min(l, x); return l; };
    assert.equal(left(paddling.head), left(floating.head) + 1, "the head is a pixel further forward");
});

test("a duck grows: a duckling, a juvenile, an adult, each smaller than the next, standing on one line, and a duckling is one colour", () => {
    const look = (r) => JSON.stringify([...r.px].map((p) => (p ? r.colors[p].toLowerCase() : null)));
    const size = animalSize("duck");
    assert.deepEqual([...duckStages], ["duckling", "juvenile", "adult"]);
    assert.equal(defaultAnimalConfig.duckStage, "adult");
    assert.ok(animalChoices.duck.includes("duckStage"));
    for (const other of ["chicken", "cow", "dog", "sheep"]) assert.ok(!animalChoices[other].includes("duckStage"), other);
    assert.equal(resolveAnimalConfig({ species: "duck", duckStage: "goose" }).duckStage, "adult");
    assert.equal(animalKey({ species: "chicken", duckStage: "duckling" }), animalKey({ species: "chicken" }));
    assert.equal(animalKey({ species: "duck", chickenStage: "chick" }), animalKey({ species: "duck" }));
    const pixels = (r) => [...r.px].filter(Boolean).length;
    const lowest = (r) => { let last = -1; for (let y = 0; y < r.height; y++) for (let x = 0; x < r.width; x++) if (r.px[y * r.width + x]) last = y; return last; };
    for (const headOrientation of ["right", "front", "back"]) {
        const [duckling, juvenile, adult] = duckStages.map((duckStage) => buildAnimal({ species: "duck", coat: "white", duckStage, headOrientation }));
        assert.ok(pixels(duckling) < pixels(juvenile) && pixels(juvenile) < pixels(adult), `${headOrientation}: each is bigger than the last`);
        assert.equal(lowest(duckling), lowest(adult), `${headOrientation}: they stand on one line`);
        assert.equal(lowest(juvenile), lowest(adult), `${headOrientation}: they stand on one line`);
        // Every pose is on the same canvas, at every stage.
        for (const duckStage of duckStages) {
            const plain = buildAnimal({ species: "duck", duckStage, headOrientation });
            for (const extra of [{ wingPose: "out" }, { wingPose: "up" }, { scratchPose: "lift" }, { headPose: "lowered" }, { headPose: "raised" }, { tailPose: "left" }, { eatPose: "reach" }, { swimPose: "float" }, { swimPose: "paddle" }, { swimPose: "tip" }, { swimPose: "upend" }, { eyePose: "closed" }]) {
                const r = buildAnimal({ species: "duck", duckStage, headOrientation, ...extra });
                assert.deepEqual([r.width, r.height], [size.width, size.height], `${duckStage} ${headOrientation} ${JSON.stringify(extra)}: one canvas`);
                if (!(headOrientation === "front" && "tailPose" in extra) && !(headOrientation === "back" && ("eyePose" in extra || "eatPose" in extra || ("wingPose" in extra && extra.wingPose === "folded")))) assert.notEqual(look(r), look(plain), `${duckStage} ${headOrientation} ${JSON.stringify(extra)}: a different picture`);
            }
        }
    }
    // A duckling is the colour of its down: yellow for a white duck, and none of the colours of feathers, markings or ring of a grown duck; a custom colour still applies.
    const down = (r) => new Set(look(r).replace(/[\[\]"]/g, "").split(",").filter((c) => c && c !== "null"));
    const bare = buildAnimal({ species: "duck", coat: "white", duckStage: "duckling", headOrientation: "front" });
    const dressed = buildAnimal({ species: "duck", coat: "white", duckStage: "duckling", headOrientation: "front", headPlumage: "green", pattern: "mottled", collar: "ring", chestPlumage: "bronze" });
    assert.equal(look(dressed), look(bare), "a duckling has none of them");
    assert.ok(down(bare).has("#f2cf4a"), "its down is yellow");
    assert.notEqual(look(buildAnimal({ species: "duck", coat: "white", duckStage: "duckling", headOrientation: "front", headColor: "#336699" })), look(bare), "but a custom colour is used");
    assert.notEqual(look(buildAnimal({ species: "duck", duckStage: "juvenile", headPlumage: "green" })), look(buildAnimal({ species: "duck", duckStage: "juvenile" })), "a juvenile keeps its colours");
});

test("a young duck's steps show, its head stays on its body as it bobs swimming, and its bill is smaller than a grown duck's", () => {
    const look = (r) => JSON.stringify([...r.px].map((p) => (p ? r.colors[p].toLowerCase() : null)));
    for (const duckStage of ["duckling", "juvenile"]) {
        for (const headOrientation of ["right", "front"]) {
            const [neutral, left, right] = ["neutral", "contactLeft", "contactRight"].map((legPose) => buildAnimal({ species: "duck", duckStage, headOrientation, legPose }));
            assert.equal(new Set([look(neutral), look(left), look(right)]).size, 3, `${duckStage} ${headOrientation}: a step is seen`);
        }
        // Floating and paddling, the head is joined to the body: no empty column between the body and the head on any row they share.
        const parts = (swimPose) => buildAnimalParts({ species: "duck", duckStage, headOrientation: "right", swimPose });
        for (const swimPose of ["float", "paddle"]) {
            const { body, head } = parts(swimPose);
            const touching = (y) => [...Array(body.width).keys()].some((x) => body.px[y * body.width + x] && (head.px[y * head.width + x - 1] || head.px[y * head.width + x + 1] || head.px[y * head.width + x]));
            assert.ok([...Array(body.height).keys()].some(touching), `${duckStage} ${swimPose}: the head touches the body`);
        }
    }
    const bill = (duckStage, headOrientation) => {
        const r = buildAnimal({ species: "duck", duckStage, headOrientation });
        return [...r.px].filter((p) => p && r.colors[p].toLowerCase() === animalInk.beak.toLowerCase()).length;
    };
    for (const headOrientation of ["right", "front"]) assert.ok(bill("juvenile", headOrientation) < bill("adult", headOrientation), `${headOrientation}: a smaller bill`);
});

test("a young duck's bill is on a lower row than its eyes, from the front and from the side", () => {
    const rowsOf = (r, colour) => { const found = new Set(); for (let y = 0; y < r.height; y++) for (let x = 0; x < r.width; x++) { const p = r.px[y * r.width + x]; if (p && r.colors[p].toLowerCase() === colour.toLowerCase()) found.add(y); } return found; };
    for (const duckStage of ["duckling", "juvenile", "adult"]) {
        for (const headOrientation of ["right", "front"]) {
            const r = buildAnimal({ species: "duck", coat: "white", duckStage, headOrientation });
            const eyes = Math.max(...rowsOf(r, animalInk.eye));
            const bill = Math.min(...rowsOf(r, animalInk.beak).values());
            // The legs are the same colour as the bill, so only the rows above the feet count.
            const billRows = [...rowsOf(r, animalInk.beak)].filter((y) => y < r.height - 3);
            assert.ok(Math.min(...billRows) > eyes, `${duckStage} ${headOrientation}: the bill (row ${Math.min(...billRows)}) is lower than the eyes (row ${eyes})`);
            assert.ok(bill >= 0);
        }
    }
});

test("a juvenile chicken's wattle hangs under its beak from the side, as an adult's does", () => {
    const find = (r, colour) => { const found = []; for (let y = 0; y < r.height; y++) for (let x = 0; x < r.width; x++) { const p = r.px[y * r.width + x]; if (p && r.colors[p].toLowerCase() === colour.toLowerCase()) found.push([x, y]); } return found; };
    for (const chickenStage of ["juvenile", "adult"]) {
        const r = buildAnimal({ species: "chicken", coat: "brown", chickenStage, headOrientation: "right" });
        // The beak is at the front of the head, and the lowest of the red is the wattle, one row under the beak and no further forward than it.
        const beak = find(r, animalInk.beak).filter(([, y]) => y < r.height - 4)[0];
        const red = find(r, animalInk.comb.base).sort((a, b) => b[1] - a[1])[0];
        assert.ok(beak && red, `${chickenStage}: a beak and a wattle`);
        assert.ok(red[1] > beak[1] && red[1] <= beak[1] + 2, `${chickenStage}: the wattle (row ${red[1]}) is under the beak (row ${beak[1]})`);
        assert.ok(red[0] <= beak[0] && red[0] >= beak[0] - 1, `${chickenStage}: and no further forward than it, at most a pixel back`);
    }
});

test("a duckling's feet can be seen, standing, stepping and scratching, from the side and the front", () => {
    const legs = animalInk.legs.toLowerCase();
    const feet = (r) => [...r.px].filter((p) => p && r.colors[p].toLowerCase() === legs).length;
    for (const headOrientation of ["right", "front"]) {
        for (const extra of [{}, { scratchPose: "lift" }, { scratchPose: "rake" }, { legPose: "contactLeft" }, { legPose: "contactRight" }]) {
            const r = buildAnimal({ species: "duck", coat: "brown", duckStage: "duckling", headOrientation, ...extra });
            assert.ok(feet(r) >= 2, `${headOrientation} ${JSON.stringify(extra)}: its feet show (${feet(r)} pixels)`);
        }
    }
});

// A dog moves like a cow: its head, tail, ears, eyes, tongue and nose, and it grows from a puppy.
const dogLook = (r) => [...r.px].map((p) => r.colors[p]).join(",");
const dogBottomRow = (r) => [...Array(r.height).keys()].filter((y) => [...Array(r.width).keys()].some((x) => r.px[y * r.width + x])).at(-1);

test("a dog's head moves on its own: a head pose shifts the head and leaves the body and legs where they are", () => {
    for (const headOrientation of ["right", "front", "back"]) {
        for (const ears of ["floppy", "pointed"]) {
            const level = buildAnimal({ species: "dog", ears, headOrientation });
            const raised = buildAnimal({ species: "dog", ears, headOrientation, headPose: "raised" });
            const lowered = buildAnimal({ species: "dog", ears, headOrientation, headPose: "lowered" });
            assert.deepEqual([raised.width, raised.height, lowered.width, lowered.height], [level.width, level.height, level.width, level.height], "one canvas");
            assert.notEqual(dogLook(raised), dogLook(level), `${headOrientation} ${ears}: raised differs`);
            // From behind the head is behind the body, so a lowered one is hidden by it.
            if (headOrientation !== "back") assert.notEqual(dogLook(lowered), dogLook(level), `${headOrientation} ${ears}: lowered differs`);
            // The feet stand on the same line in every pose, which is the bottom of the picture.
            assert.equal(dogBottomRow(raised), level.height - 1);
            assert.equal(dogBottomRow(lowered), level.height - 1);
            assert.equal(dogBottomRow(level), level.height - 1);
        }
    }
    const parts = buildAnimalParts({ species: "dog" });
    assert.ok([...parts.head.px].some(Boolean), "a dog has a head of its own");
    assert.equal(resolveAnimalConfig({ species: "dog", headPose: "raised" }).headPose, "raised");
    assert.equal(resolveAnimalConfig({ species: "dog", headPose: "up" }).headPose, "level");
});

test("a dog wags its tail when it walks and when it stands, from the side and from behind, at every stage", () => {
    assert.deepEqual([...tailCycle], ["left", "level", "right", "level"]);
    for (const headOrientation of ["right", "back"]) for (const dogStage of dogStages) {
        const [level, left, right] = ["level", "left", "right"].map((tailPose) => buildAnimal({ species: "dog", dogStage, headOrientation, tailPose }));
        assert.equal(new Set([dogLook(level), dogLook(left), dogLook(right)]).size, 3, `${dogStage} ${headOrientation}: three tail poses`);
        assert.deepEqual([left.width, left.height], [level.width, level.height]);
    }
    // A step wags it as well as moving the legs.
    for (const dogStage of dogStages) {
        const [neutral, contactLeft, contactRight] = ["neutral", "contactLeft", "contactRight"].map((legPose) => buildAnimal({ species: "dog", dogStage, headOrientation: "back", legPose }));
        assert.notEqual(dogLook(contactLeft), dogLook(neutral));
        assert.notEqual(dogLook(contactLeft), dogLook(contactRight));
    }
});

test("a dog's pointed ears can be perked up and closed, and its floppy ears opened and closed, from the front, the side and behind", () => {
    assert.deepEqual([...earCycle], ["up", "down"]);
    for (const headOrientation of ["right", "front", "back"]) for (const dogStage of dogStages) {
        const [level, up, down] = ["level", "up", "down"].map((earPose) => buildAnimal({ species: "dog", ears: "pointed", dogStage, headOrientation, earPose }));
        assert.equal(new Set([dogLook(level), dogLook(up), dogLook(down)]).size, 3, `${headOrientation} ${dogStage}`);
        assert.deepEqual([up.width, up.height], [level.width, level.height]);
        const floppy = ["level", "up", "down"].map((earPose) => dogLook(buildAnimal({ species: "dog", ears: "floppy", dogStage, headOrientation, earPose })));
        assert.equal(new Set(floppy).size, 3, `${headOrientation} ${dogStage}: floppy ears move too`);
    }
    assert.equal(resolveAnimalConfig({ species: "dog", earPose: "up" }).earPose, "up");
});

test("a dog can close its eyes, put its tongue out and have a snot bubble at either nostril, from the front and the side", () => {
    for (const headOrientation of ["right", "front"]) {
        const plain = buildAnimal({ species: "dog", headOrientation });
        const shut = buildAnimal({ species: "dog", headOrientation, eyePose: "closed" });
        const stages = ["in", "peek", "half", "out"].map((tonguePose) => buildAnimal({ species: "dog", headOrientation, tonguePose }));
        assert.notEqual(dogLook(shut), dogLook(plain), `${headOrientation}: closed eyes`);
        assert.equal(new Set(stages.map(dogLook)).size, 4, `${headOrientation}: the tongue comes out in stages`);
        assert.equal(dogLook(stages[0]), dogLook(plain));
        const bubbles = ["small", "large"].flatMap((snot) => ["left", "right"].map((snotNostril) => dogLook(buildAnimal({ species: "dog", headOrientation, snot, snotNostril }))));
        assert.equal(new Set([...bubbles, dogLook(plain)]).size, 5, `${headOrientation}: a bubble at each nostril, small and large`);
        for (const r of [shut, ...stages]) assert.deepEqual([r.width, r.height], [plain.width, plain.height]);
    }
    // The blink, sleep and drink cycles are frames of any of them.
    for (const frame of [...blinkCycle, ...sleepCycle, ...drinkCycle]) assert.deepEqual([buildAnimal({ species: "dog", ...frame }).width], [buildAnimal({ species: "dog" }).width]);
});

test("a dog grows from a puppy through a juvenile to an adult: each a size of the same dog, on the same ground, and only a dog has the stage", () => {
    assert.deepEqual([...dogStages], ["puppy", "juvenile", "adult"]);
    assert.equal(defaultAnimalConfig.dogStage, "adult");
    assert.ok(animalChoices.dog.includes("dogStage"));
    for (const other of ["chicken", "cow", "duck", "sheep"]) assert.ok(!animalChoices[other].includes("dogStage"), other);
    assert.equal(resolveAnimalConfig({ species: "dog", dogStage: "pup" }).dogStage, "adult");
    assert.equal(resolveAnimalConfig({ species: "dog", dogStage: "juvenile" }).dogStage, "juvenile");
    assert.equal(resolveAnimalConfig({ species: "cow", dogStage: "puppy" }).dogStage, "adult");
    assert.equal(animalKey({ species: "cow", dogStage: "puppy" }), animalKey({ species: "cow" }));
    const filled = (r) => [...r.px].filter(Boolean).length;
    const rowsOf = (r) => [...Array(r.height).keys()].filter((y) => [...Array(r.width).keys()].some((x) => r.px[y * r.width + x]));
    for (const headOrientation of ["right", "front", "back"]) for (const ears of ["floppy", "pointed"]) {
        const [puppy, juvenile, adult] = dogStages.map((dogStage) => buildAnimal({ species: "dog", ears, dogStage, headOrientation }));
        assert.deepEqual([puppy.width, puppy.height, juvenile.width, juvenile.height], [adult.width, adult.height, adult.width, adult.height], "one canvas");
        assert.ok(filled(puppy) < filled(juvenile) && filled(juvenile) < filled(adult), `${headOrientation} ${ears}: each stage is bigger`);
        assert.equal(dogBottomRow(puppy), dogBottomRow(adult), `${headOrientation} ${ears}: on the same ground`);
        assert.equal(dogBottomRow(juvenile), dogBottomRow(adult));
        // They all walk.
        for (const dogStage of ["puppy", "juvenile"]) {
            const steps = ["neutral", "contactLeft", "contactRight"].map((legPose) => dogLook(buildAnimal({ species: "dog", ears, dogStage, headOrientation, legPose })));
            assert.equal(new Set(steps).size, 3, `${headOrientation} ${ears} ${dogStage}: a step is seen`);
        }
    }
    // A young dog's belly hangs as low from the side as from the front: the bodies end on the same row.
    for (const dogStage of ["puppy", "juvenile"]) {
        const bellies = ["right", "front"].map((headOrientation) => Math.max(...rowsOf(buildAnimalParts({ species: "dog", dogStage, headOrientation }).body).slice(0, -3)));
        assert.equal(bellies[0], bellies[1], `${dogStage}: the belly is as low from the side as from the front`);
    }
    // From the front and from behind a young dog is the same on both sides.
    for (const dogStage of ["puppy", "juvenile"]) for (const headOrientation of ["front", "back"]) {
        const r = buildAnimalParts({ species: "dog", dogStage, headOrientation }).body;
        // The middle is the line down the middle of an adult's body, on the same canvas.
        const widest = (b) => {
            const spans = [...Array(b.height).keys()].map((y) => [...Array(b.width).keys()].filter((x) => b.px[y * b.width + x])).filter((xs) => xs.length);
            const best = spans.reduce((a, c) => (c.length > a.length ? c : a));
            return best[0] + best.at(-1);
        };
        const middle = widest(buildAnimalParts({ species: "dog", dogStage: "adult", headOrientation }).body);
        for (let y = 0; y < r.height; y++) {
            const xs = [...Array(r.width).keys()].filter((x) => r.px[y * r.width + x]);
            if (xs.length) assert.equal(xs[0] + xs.at(-1), middle, `${dogStage} ${headOrientation}: row ${y} is in the middle`);
        }
    }
});

test("a dog can perk one ear at a time: the left, then the right, from the front, the side and behind, and only a dog can", () => {
    assert.deepEqual([...earPerkCycle], ["upLeft", "level", "upRight", "level"]);
    for (const headOrientation of ["right", "front", "back"]) for (const ears of ["floppy", "pointed"]) for (const dogStage of dogStages) {
        const [level, left, right, both] = ["level", "upLeft", "upRight", "up"].map((earPose) => dogLook(buildAnimal({ species: "dog", ears, dogStage, headOrientation, earPose })));
        assert.equal(new Set([level, left, right, both]).size, 4, `${headOrientation} ${ears} ${dogStage}: one ear, the other, both or neither`);
    }
    assert.equal(resolveAnimalConfig({ species: "dog", earPose: "upLeft" }).earPose, "upLeft");
    assert.equal(resolveAnimalConfig({ species: "cow", earPose: "upLeft" }).earPose, "level");
});

test("a dog has ten coats and can be marked: tuxedo, points, saddle, brindle, merle or spotted, in the same place for the same seed", () => {
    assert.deepEqual([...animalCoatsFor("dog")].slice(0, 6), ["brown", "black", "white", "golden", "grey", "ginger"], "the first six are as they were");
    assert.deepEqual([...animalCoatsFor("dog")].slice(6), ["chocolate", "cream", "fawn", "blue"]);
    assert.deepEqual([...dogMarkings], ["none", "tuxedo", "points", "saddle", "brindle", "merle", "spotted"]);
    assert.equal(defaultAnimalConfig.dogMarking, "none");
    for (const choice of ["dogMarking", "dogMarkingColor"]) {
        assert.ok(animalChoices.dog.includes(choice));
        for (const other of ["chicken", "cow", "duck", "sheep"]) assert.ok(!animalChoices[other].includes(choice), `${other} has no ${choice}`);
    }
    assert.equal(resolveAnimalConfig({ species: "dog", dogMarking: "stripes" }).dogMarking, "none");
    assert.equal(resolveAnimalConfig({ species: "cow", dogMarking: "tuxedo" }).dogMarking, "none");
    assert.equal(resolveAnimalConfig({ species: "dog", dogMarkingColor: "#336699" }).dogMarkingColor, "#336699");
    assert.equal(resolveAnimalConfig({ species: "dog", dogMarkingColor: "blue" }).dogMarkingColor, "");
    for (const coat of animalCoatsFor("dog")) for (const headOrientation of ["right", "front", "back"]) {
        const plain = buildAnimal({ species: "dog", coat, headOrientation });
        for (const dogMarking of dogMarkings.slice(1)) {
            const marked = buildAnimal({ species: "dog", coat, dogMarking, headOrientation, spotSeed: 5 });
            assert.deepEqual([marked.width, marked.height], [plain.width, plain.height], "one canvas");
            assert.ok(marked.colors.length >= plain.colors.length, `${coat} ${headOrientation} ${dogMarking}`);
        }
    }
    // The marking is a different picture for each kind, on one coat, and the same for the same seed.
    for (const headOrientation of ["right", "front"]) {
        const looks = dogMarkings.map((dogMarking) => dogLook(buildAnimal({ species: "dog", coat: "golden", dogMarking, headOrientation, spotSeed: 5 })));
        assert.equal(new Set(looks).size, dogMarkings.length, `${headOrientation}: each marking looks different`);
        assert.equal(dogLook(buildAnimal({ species: "dog", dogMarking: "spotted", headOrientation, spotSeed: 5 })), dogLook(buildAnimal({ species: "dog", dogMarking: "spotted", headOrientation, spotSeed: 5 })));
        assert.notEqual(new Set(Array.from({ length: 12 }, (_, spotSeed) => dogLook(buildAnimal({ species: "dog", dogMarking: "merle", coat: "blue", headOrientation, spotSeed })))).size, 1, "the seed changes the spots");
    }
    // A custom marking colour replaces the colour, and a marking goes with a puppy.
    assert.ok(buildAnimal({ species: "dog", dogMarking: "tuxedo", dogMarkingColor: "#ff0000" }).colors.includes("#FF0000") || buildAnimal({ species: "dog", dogMarking: "tuxedo", dogMarkingColor: "#ff0000" }).colors.some((c) => c.toLowerCase() === "#ff0000"));
    for (const dogStage of dogStages) assert.notEqual(dogLook(buildAnimal({ species: "dog", coat: "black", dogMarking: "tuxedo", dogStage })), dogLook(buildAnimal({ species: "dog", coat: "black", dogStage })));
});

test("a dog has four ears (floppy, pointed, folded, rose) and four tails (straight, curled, bobbed, plumed), each a different picture on one canvas", () => {
    assert.deepEqual([...dogEars], ["floppy", "pointed", "folded", "rose"]);
    assert.deepEqual([...dogTails], ["straight", "curled", "bobbed", "plumed"]);
    assert.equal(defaultAnimalConfig.dogTail, "straight");
    assert.ok(animalChoices.dog.includes("dogTail"));
    for (const other of ["chicken", "cow", "duck", "sheep"]) assert.ok(!animalChoices[other].includes("dogTail"), other);
    assert.equal(resolveAnimalConfig({ species: "dog", dogTail: "wagging" }).dogTail, "straight");
    assert.equal(resolveAnimalConfig({ species: "dog", ears: "bat" }).ears, "floppy");
    assert.equal(resolveAnimalConfig({ species: "cow", dogTail: "curled" }).dogTail, "straight");
    const { width, height } = animalSize("dog");
    for (const headOrientation of ["right", "front", "back"]) {
        const ears = dogEars.map((e) => buildAnimal({ species: "dog", ears: e, headOrientation }));
        assert.equal(new Set(ears.map(dogLook)).size, 4, `${headOrientation}: four ears`);
        for (const r of ears) assert.deepEqual([r.width, r.height], [width, height]);
        if (headOrientation !== "front") {
            const tails = dogTails.map((dogTail) => buildAnimal({ species: "dog", dogTail, headOrientation }));
            assert.equal(new Set(tails.map(dogLook)).size, 4, `${headOrientation}: four tails`);
            for (const r of tails) assert.deepEqual([r.width, r.height], [width, height]);
            // Every tail wags, and every stage has it.
            for (const dogTail of dogTails) for (const dogStage of dogStages) assert.equal(new Set(["level", "left", "right"].map((tailPose) => dogLook(buildAnimal({ species: "dog", dogTail, dogStage, headOrientation, tailPose })))).size, 3, `${headOrientation} ${dogTail} ${dogStage}`);
        }
        // Every ear takes every ear pose, and the ears stay on the canvas.
        for (const e of dogEars) for (const earPose of ["level", "up", "down", "upLeft", "upRight"]) {
            const r = buildAnimal({ species: "dog", ears: e, headOrientation, earPose });
            assert.deepEqual([r.width, r.height], [width, height], `${e} ${earPose}`);
        }
        // A rose ear is so small that closing it against the head (down) is how it rests, from the front and from behind.
        for (const e of dogEars) assert.equal(new Set(["level", "up", "down"].map((earPose) => dogLook(buildAnimal({ species: "dog", ears: e, headOrientation, earPose })))).size, e === "rose" && headOrientation !== "right" ? 2 : 3, `${headOrientation} ${e}: the ear poses`);
    }
});

test("a dog's coat is short, long, curly or fluffy, each a different picture on one canvas, with the marking and the stages still on it", () => {
    assert.deepEqual([...dogFurs], ["short", "long", "curly", "fluffy"]);
    assert.equal(defaultAnimalConfig.dogFur, "short");
    assert.ok(animalChoices.dog.includes("dogFur"));
    for (const other of ["chicken", "cow", "duck", "sheep"]) assert.ok(!animalChoices[other].includes("dogFur"), other);
    assert.equal(resolveAnimalConfig({ species: "dog", dogFur: "woolly" }).dogFur, "short");
    assert.equal(resolveAnimalConfig({ species: "sheep", dogFur: "curly" }).dogFur, "short");
    const { width, height } = animalSize("dog");
    for (const headOrientation of ["right", "front", "back"]) for (const ears of ["floppy", "pointed"]) {
        const coats = dogFurs.map((dogFur) => buildAnimal({ species: "dog", dogFur, ears, headOrientation }));
        assert.equal(new Set(coats.map(dogLook)).size, 4, `${headOrientation} ${ears}: four coats`);
        for (const r of coats) assert.deepEqual([r.width, r.height], [width, height], "one canvas");
        for (const dogFur of dogFurs) for (const dogStage of dogStages) {
            const r = buildAnimal({ species: "dog", dogFur, dogStage, dogMarking: "tuxedo", coat: "black", ears, headOrientation, headPose: "raised", earPose: "up" });
            assert.deepEqual([r.width, r.height], [width, height], `${dogFur} ${dogStage}: raised and perked, still on the canvas`);
        }
    }
    // A fluffy dog is bigger than a short one, and a curly one is bumpier but about as big.
    const filled = (r) => [...r.px].filter(Boolean).length;
    assert.ok(filled(buildAnimal({ species: "dog", dogFur: "fluffy", headOrientation: "right" })) > filled(buildAnimal({ species: "dog", headOrientation: "right" })));
});

test("a dog's legs are normal or short and its muzzle medium, short or long, each a different picture on one canvas, with the feet on the same ground", () => {
    assert.deepEqual([...dogLegLengths], ["normal", "short"]);
    assert.deepEqual([...dogMuzzles], ["medium", "short", "long"]);
    assert.equal(defaultAnimalConfig.dogLegs, "normal");
    assert.equal(defaultAnimalConfig.dogMuzzle, "medium");
    for (const choice of ["dogLegs", "dogMuzzle"]) {
        assert.ok(animalChoices.dog.includes(choice));
        for (const other of ["chicken", "cow", "duck", "sheep"]) assert.ok(!animalChoices[other].includes(choice), `${other} has no ${choice}`);
    }
    assert.equal(resolveAnimalConfig({ species: "dog", dogLegs: "stumpy" }).dogLegs, "normal");
    assert.equal(resolveAnimalConfig({ species: "dog", dogMuzzle: "snub" }).dogMuzzle, "medium");
    assert.equal(resolveAnimalConfig({ species: "cow", dogLegs: "short" }).dogLegs, "normal");
    const { width, height } = animalSize("dog");
    for (const headOrientation of ["right", "front", "back"]) {
        const legs = dogLegLengths.map((dogLegs) => buildAnimal({ species: "dog", dogLegs, headOrientation }));
        assert.notEqual(dogLook(legs[0]), dogLook(legs[1]), `${headOrientation}: short legs`);
        for (const r of legs) assert.deepEqual([r.width, r.height], [width, height]);
        // The feet are on the same line, and the body and head stand lower on short legs: the top of the picture is emptier.
        assert.equal(dogBottomRow(legs[0]), dogBottomRow(legs[1]), `${headOrientation}: the same ground`);
        const top = (r) => [...Array(r.height).keys()].find((y) => [...Array(r.width).keys()].some((x) => r.px[y * r.width + x]));
        assert.equal(top(legs[1]), top(legs[0]) + 2, `${headOrientation}: two pixels lower`);
        if (headOrientation !== "back") {
            const muzzles = dogMuzzles.map((dogMuzzle) => buildAnimal({ species: "dog", dogMuzzle, headOrientation }));
            assert.equal(new Set(muzzles.map(dogLook)).size, 3, `${headOrientation}: three muzzles`);
            for (const r of muzzles) assert.deepEqual([r.width, r.height], [width, height]);
        }
        // A short-legged dog still walks, and a puppy keeps its own face whatever the muzzle.
        const steps = ["neutral", "contactLeft", "contactRight"].map((legPose) => dogLook(buildAnimal({ species: "dog", dogLegs: "short", headOrientation, legPose })));
        assert.equal(new Set(steps).size, 3, `${headOrientation}: short legs step`);
        assert.equal(dogLook(buildAnimal({ species: "dog", dogStage: "puppy", dogMuzzle: "long", headOrientation })), dogLook(buildAnimal({ species: "dog", dogStage: "puppy", headOrientation })));
    }
});

test("the dog breeds are ready-made dogs, each its own picture from the side and the front, on one canvas", () => {
    const names = Object.keys(dogBreeds);
    assert.ok(names.length >= 16);
    assert.ok(["labrador", "corgi", "husky", "pug", "poodle", "dalmatian", "dachshund", "germanShepherd"].every((n) => names.includes(n)));
    const { width, height } = animalSize("dog");
    for (const headOrientation of ["right", "front"]) {
        const looks = names.map((name) => {
            const config = { ...dogBreeds[name], headOrientation };
            assert.equal(resolveAnimalConfig(config).species, "dog", name);
            // Every option a breed sets is one the dog has, and is kept (not replaced by a default).
            const resolved = resolveAnimalConfig(config);
            for (const [key, value] of Object.entries(dogBreeds[name])) assert.equal(resolved[key], value, `${name}: ${key} is kept`);
            const r = buildAnimal(config);
            assert.deepEqual([r.width, r.height], [width, height], name);
            return dogLook(r);
        });
        assert.equal(new Set(looks).size, names.length, `${headOrientation}: every breed is different`);
    }
    // A breed takes a stage and a pose, like any dog.
    const puppy = buildAnimal({ ...dogBreeds.corgi, dogStage: "puppy", headPose: "lowered", tonguePose: "out" });
    assert.deepEqual([puppy.width, puppy.height], [width, height]);
});

test("a capybara walks on all fours or sits up, in every view, on one canvas", () => {
    const { width, height } = animalSize("capybara");
    const key = (r) => r.px.join("");
    for (const headOrientation of ["front", "back", "left", "right"]) {
        const standing = buildAnimal({ species: "capybara", headOrientation });
        const sitting = buildAnimal({ species: "capybara", headOrientation, sitPose: "sit" });
        for (const r of [standing, sitting]) assert.deepEqual([r.width, r.height], [width, height]);
        assert.notEqual(key(standing), key(sitting), `${headOrientation}: sitting is a different picture`);
        // Sitting does not step: a leg pose changes nothing.
        assert.equal(key(buildAnimal({ species: "capybara", headOrientation, sitPose: "sit", legPose: "contactLeft" })), key(sitting));
    }
    assert.notEqual(key(buildAnimal({ species: "capybara", legPose: "contactLeft" })), key(buildAnimal({ species: "capybara" })), "a step moves its feet");
    assert.equal(resolveAnimalConfig({ species: "capybara", sitPose: "stand" }).sitPose, "none");
    assert.equal(resolveAnimalConfig({ species: "cow", sitPose: "sit" }).sitPose, "none");
    assert.equal(animalKey({ species: "cow", sitPose: "sit" }), animalKey({ species: "cow" }));
});

test("a capybara takes a validated hex colour for its coat and nothing else", () => {
    const key = (c) => buildAnimal({ species: "capybara", coatColor: c }).colors.join();
    assert.notEqual(key("#a07e5c"), key("#336699"));
    assert.equal(resolveAnimalConfig({ species: "capybara", coatColor: "red; alert(1)" }).coatColor, "");
    assert.equal(resolveAnimalConfig({ species: "capybara", coatColor: "#369" }).coatColor, "#336699");
    assert.deepEqual(animalCoatsFor("capybara")[0], "sienna");
    assert.ok(randomAnimal("capybara", 7).sitPose === "none" || randomAnimal("capybara", 7).sitPose === "sit");
});

test("a capybara can wear one of a fixed set of things on its head, each a different picture on the same canvas", () => {
    const { width, height } = animalSize("capybara");
    assert.deepEqual([...capybaraHeadItems], ["none", "leaf", "sprout", "daisy", "crown", "orange", "lemon", "bush", "lotus", "laptop"]);
    for (const sitPose of ["none", "sit"]) {
        for (const headOrientation of ["front", "back", "left", "right"]) {
            const seen = new Set();
            for (const headItem of capybaraHeadItems) {
                const r = buildAnimal({ species: "capybara", headOrientation, sitPose, headItem });
                assert.deepEqual([r.width, r.height], [width, height]);
                seen.add(r.px.join("") + r.colors.join());
            }
            assert.equal(seen.size, capybaraHeadItems.length, `${headOrientation} ${sitPose}: every item shows`);
        }
    }
    // Only a capybara has them, and anything outside the table is none.
    assert.equal(resolveAnimalConfig({ species: "capybara", headItem: "<script>" }).headItem, "none");
    assert.equal(resolveAnimalConfig({ species: "cow", headItem: "lotus" }).headItem, "none");
    assert.equal(animalKey({ species: "dog", headItem: "lotus" }), animalKey({ species: "dog" }));
});

test("a capybara's blush is a pink patch on each cheek from the front and the nearest cheek from the side, on the same canvas, and only a capybara has it", () => {
    const { width, height } = animalSize("capybara");
    assert.deepEqual([...animalBlushes], ["none", "blush"]);
    for (const sitPose of ["none", "sit"]) {
        for (const headOrientation of ["front", "left", "right"]) {
            const plain = buildAnimal({ species: "capybara", headOrientation, sitPose });
            const pink = buildAnimal({ species: "capybara", headOrientation, sitPose, blush: "blush" });
            assert.deepEqual([pink.width, pink.height], [width, height]);
            assert.notDeepEqual(pink.px, plain.px, `${headOrientation} ${sitPose}: blush shows`);
        }
        const back = (blush) => buildAnimal({ species: "capybara", headOrientation: "back", sitPose, blush });
        assert.deepEqual(back("blush").px, back("none").px, "from behind there is no face");
    }
    for (const species of animalSpecies.filter((s) => s !== "capybara")) assert.deepEqual(buildAnimal({ species, blush: "blush" }).px, buildAnimal({ species }).px);
});

test("a capybara grows from a pup to an adult: each stage a smaller picture of the same animal on the same canvas, with its head item on its head, and only a capybara has it", () => {
    const { width, height } = animalSize("capybara");
    assert.deepEqual([...capybaraStages], ["pup", "juvenile", "adult"]);
    assert.equal(defaultAnimalConfig.capybaraStage, "adult");
    const size = (r) => r.px.filter(Boolean).length;
    for (const sitPose of ["none", "sit"]) {
        for (const headOrientation of ["front", "back", "left", "right"]) {
            const [pup, juvenile, adult] = capybaraStages.map((capybaraStage) => buildAnimal({ species: "capybara", headOrientation, sitPose, capybaraStage, headItem: "daisy", blush: "blush" }));
            for (const r of [pup, juvenile, adult]) assert.deepEqual([r.width, r.height], [width, height]);
            assert.ok(size(pup) < size(juvenile) && size(juvenile) < size(adult), `${headOrientation} ${sitPose}: each stage is bigger`);
            assert.deepEqual(adult.px, buildAnimal({ species: "capybara", headOrientation, sitPose, headItem: "daisy", blush: "blush" }).px, "an adult is the default");
        }
    }
    for (const species of animalSpecies.filter((s) => s !== "capybara")) assert.deepEqual(buildAnimal({ species, capybaraStage: "pup" }).px, buildAnimal({ species }).px);
});

import assert from "node:assert/strict";
import test from "node:test";
import { sheepStages, animalChoices, animalWingPoses, flapCycle, spreadCycle, foldCycle, animalFleeces, animalStages, SPOT_SEEDS, blinkCycle, drinkCycle, sleepCycle, animalCoats, animalGrass, earCycle, eatCycle, tailCycle, animalCoatsFor, animalInk, sheepFaces, sheepSkins, animalKey, animalSize, animalSpecies, buildAnimal, buildAnimalParts, defaultAnimalConfig, randomAnimal, resolveAnimalConfig, walkCycle } from "../dist/index.js";

const allowed = new Set([...Object.values(animalCoats).flatMap((r) => Object.values(r)), ...Object.values(animalInk.comb), ...Object.values(animalInk.muzzle), ...Object.values(animalInk.patch), animalInk.beak, animalInk.legs, animalInk.horn, animalInk.eye, animalInk.nose]);
const shape = (r) => [...r.px].map((p) => (p ? 1 : 0)).join("");

test("the species are chicken, cow, dog, duck and sheep", () => {
    assert.deepEqual([...animalSpecies].sort(), ["chicken", "cow", "dog", "duck", "sheep"]);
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
    assert.equal(buildAnimal({ species: "cow" }), buildAnimal({ species: "cow", comb: "none" }), "memoised");
});

test("choices change the picture", () => {
    // A comb is painted over the outline of the head, so compare colours, not only which pixels are filled.
    const look = (r) => [...r.px].map((p) => r.colors[p]).join(",");
    assert.notEqual(look(buildAnimal({ species: "chicken", comb: "none" })), look(buildAnimal({ species: "chicken" })));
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
    // Only a species with a head to move has a head pose.
    assert.equal(resolveAnimalConfig({ species: "dog", headPose: "raised" }).headPose, "level");
    assert.equal(resolveAnimalConfig({ species: "cow", headPose: "raised" }).headPose, "raised");
    assert.equal(resolveAnimalConfig({ species: "cow", headPose: "up" }).headPose, "level");
    assert.equal(buildAnimal({ species: "dog", headPose: "raised" }), buildAnimal({ species: "dog" }));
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
                    for (const comb of ["single", "none"]) {
                        for (const ears of ["floppy", "pointed"]) {
                            for (const horns of ["horns", "none"]) for (const [at, stage] of animalStages.entries()) {
                                // A sheep's stages go with the cow's, one for one (calf and lamb, young and growing, adult, mother and pregnant).
                                const sheepStage = sheepStages[at];
                                pictures.push(buildAnimal({ species, headOrientation, legPose, headPose, comb, ears, horns, stage, sheepStage, wingPose }));
                                // And with the most on the face and at the mouth, which the canvas has room for as well.
                                for (const extra of [{ eatPose: "reach" }, { tonguePose: "out", eyePose: "closed" }, { snot: "large", snotNostril: "left" }, { snot: "large", snotNostril: "right" }]) pictures.push(buildAnimal({ species, headOrientation, legPose, headPose, comb, ears, horns, stage, sheepStage, wingPose, ...extra }));
                            }
                        }
                    }
                }
            }
        }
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
    assert.equal(resolveAnimalConfig({ species: "dog", spots: "many", spotSeed: 9 }).spotSeed, 0);
    assert.equal(animalKey({ species: "dog", spots: "many", spotSeed: 9 }), animalKey({ species: "dog" }));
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
    assert.equal(resolveAnimalConfig({ species: "dog", tailPose: "left" }).tailPose, "level");
    assert.equal(buildAnimal({ species: "dog", tailPose: "left" }), buildAnimal({ species: "dog" }));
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
    assert.equal(resolveAnimalConfig({ species: "dog", earPose: "up" }).earPose, "level");
    assert.equal(buildAnimal({ species: "dog", earPose: "up" }), buildAnimal({ species: "dog" }));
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
    assert.equal(resolveAnimalConfig({ species: "dog", eyePose: "closed", tonguePose: "out", snot: "large" }).snot, "none");
    assert.equal(buildAnimal({ species: "dog", eyePose: "closed", tonguePose: "out" }), buildAnimal({ species: "dog" }));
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
    // A species with no head to move has all of it in the body.
    assert.ok(![...buildAnimalParts({ species: "dog" }).head.px].some(Boolean), "a dog has no separate head");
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

test("a cow grows through four stages: calf, young cow, adult and mother, each a size of the same cow", () => {
    assert.deepEqual([...animalStages], ["calf", "young", "adult", "mother"]);
    const look = (r) => [...r.px].map((p) => r.colors[p]).join(",");
    const size = (r) => [...r.px].filter(Boolean).length;
    for (const headOrientation of ["front", "right", "back"]) {
        const at = Object.fromEntries(animalStages.map((stage) => [stage, buildAnimal({ species: "cow", headOrientation, stage })]));
        // An adult is the cow as she was drawn, and the stage names are the only difference.
        assert.equal(look(at.adult), look(buildAnimal({ species: "cow", headOrientation })), `${headOrientation}: an adult is the default cow`);
        // A calf is smaller than a young cow, who is smaller than an adult; a mother is the adult's size (see below).
        assert.ok(size(at.calf) < size(at.young) && size(at.young) < size(at.adult), `${headOrientation}: ${["calf", "young", "adult"].map((s) => size(at[s])).join(" < ")}`);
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
    // No horns on a calf; a young cow and the rest have them, and spots go with her through every stage.
    const hornColour = animalInk.horn;
    assert.ok(!buildAnimal({ species: "cow", headOrientation: "front", stage: "calf" }).colors.includes(hornColour), "a calf has no horns");
    for (const stage of ["young", "adult", "mother"]) assert.ok(buildAnimal({ species: "cow", headOrientation: "front", stage }).colors.includes(hornColour), `${stage}: horns`);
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
    for (const species of ["chicken", "dog", "duck"]) assert.ok(!animalChoices[species].some((c) => c.endsWith("Color")));
    // A hex colour is kept as lowercase #rrggbb, and anything else is none.
    assert.equal(resolveAnimalConfig({ species: "cow", coatColor: "#4A6FA5" }).coatColor, "#4a6fa5");
    assert.equal(resolveAnimalConfig({ species: "cow", coatColor: "#abc" }).coatColor, "#aabbcc");
    for (const bad of ["red", "#12345", "#gggggg", "rgb(1,2,3)", "#fff; drop", 12, null, {}, ["#ffffff"]]) {
        assert.equal(resolveAnimalConfig({ species: "cow", coatColor: bad }).coatColor, "", `${JSON.stringify(bad)} is not a colour`);
    }
    // A colour the species does not have is dropped, so equivalent configs are the same animal.
    assert.equal(resolveAnimalConfig({ species: "cow", woolColor: "#ffffff", bodyColor: "#000000" }).woolColor, "");
    assert.equal(resolveAnimalConfig({ species: "sheep", coatColor: "#ffffff" }).coatColor, "");
    assert.equal(animalKey({ species: "dog", coatColor: "#ff0000", woolColor: "#00ff00" }), animalKey({ species: "dog" }));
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
    for (const stage of ["calf", "young", "adult", "mother"]) {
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
    assert.deepEqual([...sheepStages], ["lamb", "growing", "adult", "pregnant"]);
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
            const [lamb, growing, adult, pregnant] = sheepStages.map((sheepStage) => buildAnimal({ species: "sheep", fleece, sheepStage, headOrientation }));
            for (const r of [lamb, growing, adult, pregnant]) assert.deepEqual([r.width, r.height], [size.width, size.height], `${fleece} ${headOrientation}: one canvas`);
            const [a, b, c] = [lamb, growing, adult].map(visible);
            // Wider each stage, except that from behind the ears (three across, which cannot be scaled down) set the width of a lamb and a growing lamb alike; and bigger in what is drawn.
            const pixels = [lamb, growing, adult].map((r) => [...r.px].filter(Boolean).length);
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
        const [lamb, growing, adult] = ["lamb", "growing", "adult"].map((sheepStage) => onHead(buildAnimal({ species: "sheep", fleece, sheepStage, woolColor: "#ff00ff", headOrientation: "right" })));
        assert.ok(lamb < growing && growing <= adult, `${fleece}: wool on the head is ${lamb} for a lamb, ${growing} for a growing lamb and ${adult} for an adult`);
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
            const growing = buildAnimal({ species: "sheep", sheepStage: "growing", fleece, bodyColor: "#336699", headOrientation });
            assert.ok(legRows(lamb) >= 2, `${fleece} ${headOrientation}: a lamb\'s legs show (${legRows(lamb)} rows)`);
            assert.ok(legRows(growing) >= 2, `${fleece} ${headOrientation}: a growing lamb\'s legs show (${legRows(growing)} rows)`);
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

test("a lamb and a growing lamb have only the line of the snout on their small faces; the nostrils come with an adult", () => {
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
            const small = sheepStage === "lamb" || sheepStage === "growing";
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
    for (const sheepStage of ["growing", "adult", "pregnant"]) {
        assert.equal(width(sheepStage, "front"), 4, `${sheepStage} front`);
        assert.equal(width(sheepStage, "right"), 3, `${sheepStage} right`);
    }
});

test("a chicken has a wattle from the front, under the beak and in the red of the comb, as she has from the side", () => {
    const red = animalInk.comb.base.toLowerCase();
    const beak = animalInk.beak.toLowerCase();
    for (const coat of animalCoatsFor("chicken")) {
        // With no comb, red is only the wattle.
        const front = buildAnimal({ species: "chicken", coat, comb: "none", headOrientation: "front" });
        const side = buildAnimal({ species: "chicken", coat, comb: "none", headOrientation: "right" });
        const at = (r, test) => {
            const found = [];
            for (let y = 0; y < r.height; y += 1) for (let x = 0; x < r.width; x += 1) if (test(r.colors[r.px[y * r.width + x]]?.toLowerCase())) found.push([x, y]);
            return found;
        };
        const wattle = at(front, (c) => c === red);
        assert.ok(wattle.length >= 2, `${coat}: a wattle from the front`);
        const beaks = at(front, (c) => c === beak);
        const [beakTop, beakBottom] = [Math.min(...beaks.map((p) => p[1])), Math.max(...beaks.map((p) => p[1]))];
        assert.ok(wattle.every(([, y]) => y > beakBottom), `${coat}: all of it is under the beak`);
        assert.ok(Math.min(...wattle.map((p) => p[1])) <= beakBottom + 1, `${coat}: it hangs straight from the beak`);
        // In the middle: the same columns as the beak, two wide.
        assert.deepEqual([Math.min(...wattle.map((p) => p[0])), Math.max(...wattle.map((p) => p[0]))], [Math.min(...beaks.map((p) => p[0])), Math.max(...beaks.map((p) => p[0]))], `${coat}: it is under the beak`);
        assert.ok(beakTop === beakBottom, `${coat}: the beak is one row`);
        assert.ok(at(side, (c) => c === red).length >= 2, `${coat}: and a wattle from the side`);
        // And not from behind.
        assert.equal(at(buildAnimal({ species: "chicken", coat, comb: "none", headOrientation: "back" }), (c) => c === red).length, 0, `${coat}: none from behind`);
    }
});

test("a chicken's comb and wattle are the same size in the front and the side view, and the comb is at one height in every view", () => {
    const red = animalInk.comb.base.toLowerCase();
    const redAt = (r) => {
        const found = [];
        for (let y = 0; y < r.height; y += 1) for (let x = 0; x < r.width; x += 1) if (r.colors[r.px[y * r.width + x]]?.toLowerCase() === red) found.push([x, y]);
        return found;
    };
    const comb = (headOrientation) => {
        const [single, none] = ["single", "none"].map((c) => buildAnimal({ species: "chicken", comb: c, headOrientation }));
        // The comb is the red that is in one and not in the other.
        const without = new Set(redAt(none).map((p) => p.join(",")));
        return redAt(single).filter((p) => !without.has(p.join(",")));
    };
    const [front, side, back] = ["front", "right", "back"].map(comb);
    for (const [name, pixels] of [["front", front], ["side", side], ["back", back]]) assert.equal(pixels.length, 6, `${name}: the comb is two across and three tall`);
    const top = (pixels) => Math.min(...pixels.map((p) => p[1]));
    assert.equal(top(side), top(front), "the comb is at the same height from the side as from the front");
    assert.equal(top(back), top(front), "and from behind");
    // The wattle hangs two rows from the chin from the front and from the side (with no comb, red is only the wattle).
    const wattle = (headOrientation) => redAt(buildAnimal({ species: "chicken", comb: "none", headOrientation }));
    assert.equal(wattle("front").length, 4, "two across and two long from the front");
    assert.equal(wattle("right").length, 2, "one across and two long from the side");
    assert.equal(new Set(wattle("right").map((p) => p[0])).size, 1, "one column");
    assert.equal(wattle("back").length, 0, "none from behind");
});

test("a chicken's eyes, beak and wattle are at the same rows from the front and from the side", () => {
    const rowsOf = (r, colour) => {
        const rows = new Set();
        for (let y = 0; y < r.height; y += 1) for (let x = 0; x < r.width; x += 1) if (r.colors[r.px[y * r.width + x]]?.toLowerCase() === colour.toLowerCase()) rows.add(y);
        return [...rows].sort((a, b) => a - b);
    };
    for (const coat of animalCoatsFor("chicken")) {
        // With no comb, red is only the wattle.
        const [front, side] = ["front", "right"].map((headOrientation) => buildAnimal({ species: "chicken", coat, comb: "none", headOrientation }));
        assert.deepEqual(rowsOf(side, animalInk.beak), rowsOf(front, animalInk.beak), `${coat}: the beak`);
        assert.deepEqual(rowsOf(side, animalInk.eye), rowsOf(front, animalInk.eye), `${coat}: the eyes`);
        assert.deepEqual(rowsOf(side, animalInk.comb.base), rowsOf(front, animalInk.comb.base), `${coat}: the wattle`);
        // The wattle hangs from under the beak.
        const [beak] = rowsOf(front, animalInk.beak);
        assert.equal(rowsOf(front, animalInk.comb.base)[0], beak + 1, `${coat}: the wattle is the row under the beak`);
    }
});

test("a chicken can hold her wings folded, loose, lowered, out or raised, and flap them: each a different picture on the same canvas, and only a chicken has the choice", () => {
    assert.deepEqual([...animalWingPoses], ["folded", "hang", "down", "out", "up"]);
    assert.deepEqual([...flapCycle], ["up", "out", "down", "out"]);
    assert.deepEqual([...spreadCycle], ["hang", "down", "out"]);
    assert.deepEqual([...foldCycle], ["down", "hang", "folded"]);
    assert.equal(defaultAnimalConfig.wingPose, "folded");
    assert.ok(animalChoices.chicken.includes("wingPose"));
    for (const species of ["cow", "dog", "duck", "sheep"]) assert.ok(!animalChoices[species].includes("wingPose"), species);
    assert.equal(resolveAnimalConfig({ species: "chicken", wingPose: "flapping" }).wingPose, "folded");
    assert.equal(resolveAnimalConfig({ species: "chicken", wingPose: "up" }).wingPose, "up");
    assert.equal(animalKey({ species: "duck", wingPose: "up" }), animalKey({ species: "duck" }), "a duck ignores it");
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

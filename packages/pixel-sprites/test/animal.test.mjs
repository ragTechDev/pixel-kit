import assert from "node:assert/strict";
import test from "node:test";
import { animalCoats, animalCoatsFor, animalInk, animalKey, animalSize, animalSpecies, buildAnimal, defaultAnimalConfig, randomAnimal, resolveAnimalConfig, walkCycle } from "../dist/index.js";

const allowed = new Set([...Object.values(animalCoats).flatMap((r) => Object.values(r)), ...Object.values(animalInk.comb), ...Object.values(animalInk.muzzle), ...Object.values(animalInk.patch), animalInk.beak, animalInk.legs, animalInk.horn, animalInk.eye, animalInk.nose]);
const shape = (r) => [...r.px].map((p) => (p ? 1 : 0)).join("");

test("the species are chicken, cow and dog", () => {
    assert.deepEqual([...animalSpecies].sort(), ["chicken", "cow", "dog"]);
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
        const top = (r) => shape(r).slice(0, Math.floor(r.height / 2) * r.width);
        assert.equal(top(step), top(right), `${species} keeps its body still`);
    }
    assert.equal(walkCycle.length, 4);
});

test("a config resolves to the fixed tables, and equivalent configs share a key", () => {
    assert.deepEqual(resolveAnimalConfig(), defaultAnimalConfig);
    const bad = resolveAnimalConfig({ species: "unicorn", coat: "pink", headOrientation: "up", comb: "huge" });
    assert.deepEqual(bad, defaultAnimalConfig);
    // A coat the species does not have becomes its first, and a choice it does not have is ignored.
    assert.equal(resolveAnimalConfig({ species: "dog", coat: "spotted" }).coat, animalCoatsFor("dog")[0]);
    assert.equal(animalKey({ species: "dog", horns: "none" }), animalKey({ species: "dog" }));
    assert.notEqual(animalKey({ species: "dog", ears: "pointed" }), animalKey({ species: "dog" }));
    assert.equal(buildAnimal({ species: "cow" }), buildAnimal({ species: "cow", comb: "none" }), "memoised");
});

test("choices change the picture", () => {
    assert.notEqual(shape(buildAnimal({ species: "chicken", comb: "none" })), shape(buildAnimal({ species: "chicken" })));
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

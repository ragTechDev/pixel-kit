import assert from "node:assert/strict";
import test from "node:test";
import { avatarHands, avatarSeat, bodyPoses, buildAvatar, floorLegs, headHeights, leans, lieSides, resolveAvatarConfig } from "../dist/index.js";

const look = (r) => `${r.width}x${r.height}:${[...r.px].map((p) => r.colors[p]).join(",")}`;
const views = ["front", "right", "left", "back"];
const stages = ["child", "teen", "adult"];

test("standing is the avatar as it was, and a body pose only keeps the choices that mean something", () => {
    assert.equal(resolveAvatarConfig({}).bodyPose, "stand");
    assert.deepEqual(Object.keys(bodyPoses), ["stand", "sit", "sitFloor", "lie", "prone"]);
    assert.deepEqual(Object.keys(floorLegs), ["crossed", "splayed"]);
    assert.deepEqual(Object.keys(lieSides), ["left", "right"]);
    assert.equal(resolveAvatarConfig({ bodyPose: "bogus" }).bodyPose, "stand");
    assert.equal(resolveAvatarConfig({ bodyPose: "sit", legs: "splayed" }).legs, "crossed", "only sitting on the floor has a way to sit the legs");
    assert.equal(resolveAvatarConfig({ bodyPose: "sitFloor", legs: "splayed" }).legs, "splayed");
    assert.equal(resolveAvatarConfig({ bodyPose: "sitFloor", legs: "tucked" }).legs, "crossed", "the tucked pose is gone: it falls back to crossed");
    assert.equal(resolveAvatarConfig({ bodyPose: "sit", lieSide: "left" }).lieSide, "right", "only lying down has a side");
    assert.equal(resolveAvatarConfig({ bodyPose: "lie", lieSide: "left" }).lieSide, "left");
    assert.equal(look(buildAvatar({ bodyPose: "stand" })), look(buildAvatar({})));
});

test("every pose builds in every view and at every growth stage, and differs from standing", () => {
    for (const headOrientation of views)
        for (const growthStage of stages) {
            const standing = look(buildAvatar({ headOrientation, growthStage }));
            for (const bodyPose of ["sit", "sitFloor", "lie"])
                for (const legs of Object.keys(floorLegs))
                    for (const lieSide of Object.keys(lieSides)) {
                        const r = buildAvatar({ headOrientation, growthStage, bodyPose, legs, lieSide });
                        assert.ok(r.width > 0 && r.height > 0);
                        assert.notEqual(look(r), standing, `${headOrientation} ${growthStage} ${bodyPose}`);
                    }
        }
});

test("sitting is lower than standing, and lying is wider than it is tall, head to the chosen side", () => {
    const standing = buildAvatar({});
    assert.ok(buildAvatar({ bodyPose: "sit" }).height < standing.height);
    assert.ok(buildAvatar({ bodyPose: "sitFloor", legs: "crossed" }).height < buildAvatar({ bodyPose: "sit" }).height + 1);
    const lying = buildAvatar({ bodyPose: "lie", headOrientation: "left" });
    assert.ok(lying.width > lying.height);
    // From the front, as from above a bed, the head is at the top (`right`) or the bottom (`left`) and the face toward the viewer.
    // It has the soles of the feet shown, tilted outward, so it is wider than the avatar standing, and as tall.
    const front = buildAvatar({ bodyPose: "lie" });
    assert.ok(front.height >= standing.height);
    assert.ok(front.width > standing.width);
    // The arms hang down by its sides, the hands low, unless a pose is asked for; from the side they are as they are standing.
    assert.equal(resolveAvatarConfig({ bodyPose: "lie" }).armPose, "knees");
    assert.equal(resolveAvatarConfig({ bodyPose: "lie", armPose: "wave" }).armPose, "wave");
    assert.equal(resolveAvatarConfig({ bodyPose: "lie", headOrientation: "left" }).armPose, "down");
    assert.notEqual(look(buildAvatar({ bodyPose: "lie", lieSide: "left" })), look(buildAvatar({ bodyPose: "lie", lieSide: "right" })));
});

test("every pose works with every look, an emote and a gesture", () => {
    for (const bodyPose of ["sit", "sitFloor", "lie"]) {
        const plain = look(buildAvatar({ bodyPose }));
        assert.notEqual(look(buildAvatar({ bodyPose, emote: "sleepy" })), plain);
        assert.notEqual(look(buildAvatar({ bodyPose, expression: "smile" })), plain);
        assert.notEqual(look(buildAvatar({ bodyPose, armPose: "wave" })), plain);
        buildAvatar({ bodyPose, topStyle: "top", tuck: "onePiece", topLength: "long", bottomStyle: "skirt", bottomLength: "floor", hairAccessory: "headscarf", emote: "tears" });
    }
});

test("avatarSeat says where the avatar rests, inside the picture", () => {
    for (const bodyPose of Object.keys(bodyPoses))
        for (const headOrientation of views) {
            const r = buildAvatar({ bodyPose, headOrientation });
            const seat = avatarSeat({ bodyPose, headOrientation });
            assert.ok(seat.x >= 0 && seat.x <= r.width && seat.y >= 0 && seat.y <= r.height, `${bodyPose} ${headOrientation} ${JSON.stringify(seat)}`);
        }
    const stand = buildAvatar({});
    assert.equal(avatarSeat({}).y, stand.height, "a standing avatar rests on its feet");
    assert.ok(avatarSeat({ bodyPose: "sit" }).y < buildAvatar({ bodyPose: "sit" }).height, "the seat of a sitting avatar is above its feet");
});

test("the hands of a gesture follow the body pose", () => {
    const hands = avatarHands({ armPose: "reach", bodyPose: "lie" });
    const r = buildAvatar({ armPose: "reach", bodyPose: "lie" });
    for (const h of Object.values(hands)) assert.ok(h.x >= 0 && h.x < r.width && h.y >= 0 && h.y < r.height);
    assert.ok(Object.keys(hands).length > 0);
});

test("splayed legs are the crossed pose with the soles of the feet shown, in every look", () => {
    for (const headOrientation of ["front", "left", "right"]) {
        for (const look of [{}, { bottomStyle: "skirt" }, { growthStage: "child" }, { hairAccessory: "headscarf" }]) {
            const splayed = buildAvatar({ ...look, headOrientation, bodyPose: "sitFloor", legs: "splayed" });
            const crossed = buildAvatar({ ...look, headOrientation, bodyPose: "sitFloor", legs: "crossed" });
            assert.notDeepEqual([...splayed.px], [...crossed.px], `${headOrientation} shows the soles`);
            assert.ok(splayed.width > crossed.width, `${headOrientation}: the soles stick out past the legs`);
            // From the front the feet stand a row below the lap.
            assert.equal(splayed.height, crossed.height + (headOrientation === "front" ? 1 : 0), `${headOrientation}: the height of crossed, and a row more from the front`);
        }
    }
    // Seen from behind the soles face away, so it is the crossed pose.
    assert.deepEqual([...buildAvatar({ headOrientation: "back", bodyPose: "sitFloor", legs: "splayed" }).px], [...buildAvatar({ headOrientation: "back", bodyPose: "sitFloor", legs: "crossed" }).px]);
});

test("splayed feet sit close to the lap", () => {
    const splayed = buildAvatar({ headOrientation: "front", bodyPose: "sitFloor", legs: "splayed" });
    const crossed = buildAvatar({ headOrientation: "front", bodyPose: "sitFloor", legs: "crossed" });
    // Each foot is four wide and overlaps the lap by two, so the picture is two columns wider than the crossed one (a foot's width less how far it is moved in, each side, less the crossed pose's own column).
    assert.equal(splayed.width, crossed.width - 2 + 4);
});

test("a one-piece sits on the floor at the height of the same avatar tucked in", () => {
    for (const bottomStyle of ["pants", "skirt"]) {
        for (const bottomLength of ["short", "knee", "calf", "ankle", "floor"]) {
            for (const legs of ["crossed", "splayed"]) {
                for (const headOrientation of ["front", "back", "left", "right"]) {
                    // A tunic hangs past a short bottom, which is where a one-piece used to leave a row more.
                    const look = { topStyle: "top", topLength: "tunic", bottomStyle, bottomLength, headOrientation, bodyPose: "sitFloor", legs };
                    const one = buildAvatar({ ...look, tuck: "onePiece" });
                    const tucked = buildAvatar({ ...look, tuck: "tucked" });
                    assert.equal(one.height, tucked.height, `${bottomStyle} ${bottomLength} ${legs} ${headOrientation}`);
                    assert.equal(one.width, tucked.width, `${bottomStyle} ${bottomLength} ${legs} ${headOrientation}: width`);
                }
            }
        }
    }
});

test("sitting on the floor from the front, the shoes do not change the height", () => {
    // A sandal leaves the leg bare, which used to leave rows of skin between the feet below the lap.
    for (const growthStage of ["adult", "child"]) {
        for (const legs of ["crossed", "splayed"]) {
            for (const bottomLength of ["short", "knee", "calf", "ankle", "floor"]) {
                const heights = ["boots", "sandals", "shoes"].map((shoeStyle) => buildAvatar({ growthStage, legs, bottomLength, shoeStyle, headOrientation: "front", bodyPose: "sitFloor" }).height);
                assert.deepEqual(new Set(heights).size, 1, `${growthStage} ${legs} ${bottomLength}: ${heights}`);
            }
        }
    }
    // A knee-length lap is as tall as a calf-length one, on the same legs.
    for (const legs of ["crossed", "splayed"]) {
        const at = (bottomLength) => buildAvatar({ legs, bottomLength, shoeStyle: "sandals", headOrientation: "front", bodyPose: "sitFloor" }).height;
        assert.equal(at("knee"), at("calf"), legs);
    }
});

test("splayed feet are the same distance apart whatever hangs beside the legs", () => {
    // The lowest row of the picture is the two soles, which used to be set by the widest thing near the lap, such as pigtails.
    const apart = (look) => {
        const r = buildAvatar({ ...look, bodyPose: "sitFloor", legs: "splayed", headOrientation: "front" });
        const y = r.height - 1;
        const xs = [...r.px.slice(y * r.width, (y + 1) * r.width)].flatMap((v, x) => (v ? [x] : []));
        return xs[xs.length - 1] - xs[0];
    };
    const spreads = new Set();
    for (const backHairStyle of ["lowPigtails", "highPigtails", "looseBlunt", "lowPonytailMiddle"]) {
        for (const hairLength of ["ear", "midBack"]) {
            for (const bottomStyle of ["pants", "skirt"]) {
                for (const bottomLength of ["short", "knee", "calf", "ankle"]) spreads.add(apart({ backHairStyle, hairLength, bottomStyle, bottomLength }));
            }
        }
    }
    assert.equal(spreads.size, 1, `spreads: ${[...spreads]}`);
});

test("leaning moves the head, the body and the legs over, each as a whole", () => {
    assert.deepEqual(Object.keys(leans), ["none", "left", "right"]);
    const upright = buildAvatar();
    const span = (r, y) => {
        const xs = [...r.px.slice(y * r.width, (y + 1) * r.width)].flatMap((v, x) => (v ? [x] : []));
        return xs.length ? [xs[0], xs[xs.length - 1]] : null;
    };
    for (const [lean, toward] of [["left", -1], ["right", 1]]) {
        const leant = buildAvatar({ lean });
        assert.equal(leant.height, upright.height);
        const pad = (leant.width - upright.width) / 2;
        assert.ok(pad > 0 && Number.isInteger(pad), "room each side");
        // How far each row has moved, from the standing picture's own row.
        const moved = (y) => span(leant, y)[0] - pad - span(upright, y)[0];
        // The head, hair and all, moves as a block: every row of it by the same amount, so nothing is bent, and the furthest of the three.
        const head = Array.from({ length: 10 }, (_, y) => moved(y));
        assert.equal(new Set(head).size, 1, `the head is not bent: ${head}`);
        assert.equal(Math.sign(head[0]), toward);
        // The legs and shoes go over with the body, and the soles stay where the feet stand.
        const legs = Array.from({ length: 5 }, (_, i) => moved(upright.height - 5 + i));
        assert.deepEqual(legs, [toward, toward, toward, toward, 0], `the legs slant to the feet: ${legs}`);
    }
    assert.equal(buildAvatar({ lean: "left" }).width, buildAvatar({ lean: "right" }).width, "the room is the same both ways");
    // Only a standing body leans, and a lean of none is the picture as it was.
    assert.equal(resolveAvatarConfig({ bodyPose: "sit", lean: "left" }).lean, "none");
    assert.equal(resolveAvatarConfig({ bodyPose: "lie", lean: "right" }).lean, "none");
    assert.equal(resolveAvatarConfig({ lean: "sideways" }).lean, "none");
    assert.deepEqual([...buildAvatar({ lean: "none" }).px], [...upright.px]);
});

test("lying prone is the head over half of the torso, the leg along the ground and the arms out, and the head's height can be changed", () => {
    assert.deepEqual(Object.keys(headHeights), ["raised", "ground"]);
    const prone = buildAvatar({ bodyPose: "prone", armPose: "out" });
    assert.ok(prone.height < buildAvatar().height, "lower than standing");
    const top = (r) => { let y = 0; while (y < r.height && ![...r.px.slice(y * r.width, (y + 1) * r.width)].some(Boolean)) y += 1; return y; };
    const ground = buildAvatar({ bodyPose: "prone", armPose: "out", headHeight: "ground" });
    assert.equal(ground.width, prone.width, "one width");
    assert.equal(ground.height, prone.height, "one height");
    assert.ok(top(ground) > top(prone), "the head is lower on the ground");
    // Only a prone body has a head height, and a prone body does not lean or walk.
    assert.equal(resolveAvatarConfig({ headHeight: "ground" }).headHeight, "raised");
    assert.equal(resolveAvatarConfig({ bodyPose: "prone", lean: "left", legPose: "contactLeft" }).lean, "none");
    assert.equal(resolveAvatarConfig({ bodyPose: "prone", headHeight: "ground" }).headHeight, "ground");
    assert.equal(resolveAvatarConfig({ bodyPose: "prone", headHeight: "sky" }).headHeight, "raised");
    // A plain prone body has its arms out, like the faint gesture's fifth frame.
    assert.equal(resolveAvatarConfig({ bodyPose: "prone" }).armPose, "out");
    assert.deepEqual([...buildAvatar({ bodyPose: "prone" }).px], [...prone.px]);
});

test("leaning does not bend hair or a headscarf", () => {
    // The top rows are the head alone, with its hair or scarf: each is the upright row moved over, all by the same amount, so nothing is bent.
    const first = (r, y) => [...r.px.slice(y * r.width, (y + 1) * r.width)].findIndex((v) => v);
    for (const look of [{ hairLength: "midBack", backHairStyle: "lowPigtails" }, { hairLength: "midBack", backHairStyle: "looseBlunt" }, { hairAccessory: "headscarf" }]) {
        for (const lean of ["left", "right"]) {
            const upright = buildAvatar(look);
            const leant = buildAvatar({ ...look, lean });
            const pad = (leant.width - upright.width) / 2;
            const shifts = Array.from({ length: 8 }, (_, y) => first(leant, y) - pad - first(upright, y));
            assert.equal(new Set(shifts).size, 1, `${JSON.stringify(look)} ${lean}: ${shifts}`);
        }
    }
});

test("closed eyes with a frown have a pixel above, one in from the inner end of each, and no mouth", () => {
    const eyes = (headOrientation, expression) => {
        const r = buildAvatar({ headOrientation, eyePose: "closed", expression, hairLength: "bald" });
        return { r, at: (x, y) => r.px[y * r.width + x] };
    };
    const diff = (a, b) => [...a.r.px].flatMap((v, i) => (v !== b.r.px[i] ? [[i % a.r.width, Math.floor(i / a.r.width)]] : []));
    for (const headOrientation of ["front", "right", "left"]) {
        const added = diff(eyes(headOrientation, "neutral"), eyes(headOrientation, "frown"));
        // Only the eyes change, and from the front it is two pixels, one for each, at the same height and mirrored; in profile it is the one eye.
        assert.equal(added.length, headOrientation === "front" ? 2 : 1, headOrientation);
        assert.equal(new Set(added.map(([, y]) => y)).size, 1, "on the row above the eyes");
        if (headOrientation === "front") assert.equal(added[0][0] + added[1][0], eyes("front", "neutral").r.width - 1, "mirrored about the middle");
    }
    // Other expressions, and open eyes, leave the eyes alone.
    const plain = eyes("front", "neutral");
    // They draw a mouth, which is lower down, so only the rows of the eyes and the one above are compared.
    for (const expression of ["smile", "grin", "surprised"]) assert.equal(diff(plain, eyes("front", expression)).filter(([, y]) => y <= 8).length, 0, expression);
    const open = (expression) => buildAvatar({ expression, hairLength: "bald" });
    assert.deepEqual([...open("frown").px].slice(0, 8 * open("frown").width), [...open("neutral").px].slice(0, 8 * open("neutral").width));
});

test("sitting on the floor, shoes the colour of the clothes do not change the shape", () => {
    const shape = (r) => [...r.px].map((p) => (p ? 1 : 0)).join("");
    for (const legs of ["crossed", "splayed"]) {
        for (const headOrientation of ["front", "back", "left", "right"]) {
            for (const look of [{ tuck: "onePiece", bottomLength: "ankle", shoeStyle: "sandals" }, { bottomLength: "floor" }, { bottomStyle: "skirt", bottomLength: "ankle" }]) {
                const same = buildAvatar({ ...look, clothesColor: "purple", bodyPose: "sitFloor", legs, headOrientation });
                const other = buildAvatar({ ...look, clothesColor: "purple", shoeColor: "green", bodyPose: "sitFloor", legs, headOrientation });
                assert.equal(same.width, other.width, `${legs} ${headOrientation} ${JSON.stringify(look)}: same width`);
                assert.equal(shape(same), shape(other), `${legs} ${headOrientation} ${JSON.stringify(look)}: the shoes' colour moved pixels`);
            }
        }
    }
});

test("headTurn turns only the head, and the headache frames are one size", () => {
    const rows = (r, n) => [...r.px].slice(0, r.width * n).length;
    const still = buildAvatar({ armPose: "down", cycleRoom: "turn" });
    for (const headTurn of ["left", "right"]) {
        const turned = buildAvatar({ armPose: "down", headTurn, cycleRoom: "turn" });
        assert.equal(turned.width, still.width);
        assert.equal(turned.height, still.height);
        const tail = (r) => [...r.px].slice(r.width * (r.height - 10)).map((p) => r.colors[p]).join(",");
        assert.equal(tail(turned), tail(still));
        assert.notEqual(look(turned), look(still));
    }
    assert.equal(rows(still, 1), still.width);
    // A body in profile turns its head too: looking back differs from facing on, and the cycle's frames are still one size.
    const side = { headOrientation: "right", armPose: "head", cycleRoom: "turn" };
    const ahead = buildAvatar(side);
    const back = buildAvatar({ ...side, headTurn: "left" });
    assert.notEqual(look(ahead), look(back));
    assert.equal(ahead.width, back.width);
    assert.equal(resolveAvatarConfig({ headOrientation: "left", headTurn: "left" }).headTurn, "left");
});

test("a fallen avatar facing right is the one facing left, mirrored", () => {
    for (const headHeight of ["raised", "ground"]) {
        const right = buildAvatar({ bodyPose: "prone", armPose: "fall", headOrientation: "left", headHeight });
        const left = buildAvatar({ bodyPose: "prone", armPose: "fall", headOrientation: "right", headHeight });
        assert.equal(left.width, right.width);
        const mirrored = [...right.px].map((_, i) => right.px[Math.floor(i / right.width) * right.width + right.width - 1 - (i % right.width)]);
        assert.deepEqual([...left.px].map((p) => left.colors[p]), mirrored.map((p) => right.colors[p]));
    }
});

test("drain lays blue over the skin from the top of the head, thinning as it goes down", () => {
    assert.equal(resolveAvatarConfig({ drain: "nonsense" }).drain, "none");
    const plain = buildAvatar({});
    const drained = buildAvatar({ drain: "low" });
    assert.equal(drained.width, plain.width);
    const colour = (r, i) => r.colors[r.px[i]];
    const changed = (from, to) => {
        let n = 0;
        for (let i = from * plain.width; i < to * plain.width; i += 1) if (colour(plain, i) !== colour(drained, i)) n += 1;
        return n;
    };
    assert.ok(changed(0, 12) > 0);
    assert.ok(changed(0, 12) > changed(12, 24));
    // The tint is a choice of complexion: green is not blue, and natural draws none.
    const green = buildAvatar({ drain: "low", drainTint: "green" });
    assert.notDeepEqual(green.colors.slice().sort(), drained.colors.slice().sort());
    assert.deepEqual([...buildAvatar({ drain: "low", drainTint: "natural" }).px], [...plain.px]);
    assert.equal(resolveAvatarConfig({ drainTint: "red" }).drainTint, "blue");
});

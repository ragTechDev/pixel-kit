# Changelog

All notable changes to this package are listed here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project follows
[Semantic Versioning](https://semver.org/). Before 1.0, a breaking change bumps the
minor version.

To draft the next entry from the commit history, run `pnpm changelog pixel-sprites`. See
"Releases" in CLAUDE.md for the full flow.

<!-- next-release -->

## [Unreleased]

### Added
- **A chicken can open her wings, flap them and fold them.** A new chicken-only `wingPose` (`animalWingPoses`: `folded`, the default and the chicken as she was drawn, then `hang`, `down`, `out` and `up`) holds her wings at her sides, or turns one wing about the shoulder: loose from her body, lowered, level with her back, or raised. It is the same wing of the same length at each angle, so a flap sweeps instead of bending at an elbow. Three cycles are the order to play them in, a tenth of a second or so a pose, and each begins one angle from where the last ends: `spreadCycle` (`hang`, `down`, `out`) opens her wings from rest, `flapCycle` (`up`, `out`, `down`, `out`) is the flap, and `foldCycle` (`down`, `hang`, `folded`) closes them again. A wing that is not folded is a shape of its own with an outline: from the front and from behind a pair, one the mirror image of the other, drawn behind her body, and from the side the near wing, pointing back. Her canvas is now 18×13 (it was 13×13) to hold them. The Animals page has a Wings option and a Flap wings button that opens her wings, flaps them, and when it is pressed again finishes the flap and folds them.
- **A chicken's comb is taller and higher**, two across and three tall in every view (`COMB_Y` is one height now), standing on the row above the outline of her head so more of it shows. Her canvas is now 12×13 (it was 12×12). **Her wattle is longer**: a red 2×2 flap under the beak from the front, which she did not have before, and two rows long from the side. Her eyes, beak and wattle are at the same rows from the front and from the side (the side beak was a row higher).
- **A sheep grows through stages.** A new sheep-only `sheepStage` (`sheepStages`: `lamb`, `growing`, `adult`, `pregnant`; the default `adult` is the sheep exactly as she was drawn). A lamb and a growing lamb are made the way a calf and a young cow are, by scaling her existing masks about her feet and neck (no new art), so a lamb is the smallest with a big head for her body and a growing lamb is a size on the way to an adult; they stand on the same ground as an adult. A pregnant sheep is an adult's shape with the line of a bulging belly under her fleece, a thick curve of her body's shadow colour in three pieces, and no udder. Her wool, colours and poses go through every stage, and her canvas is the same size in all of them. A lamb has not so much wool, least of all on her head: her head has only the small tuft of a sheep whose wool is just growing, a growing lamb's puff is the short one, and her body is the slim, smooth one of a sheared sheep drawn in wool, which sits higher so her legs show (a growing lamb has the body of the short fleece). The puff of wool stays in the middle of her head as it is scaled, not half a pixel to one side (a new optional `centred` on `AnimalPart`). A sheep is symmetric at every stage, from the front and from behind: the legs of a stage are put by their middles, the small marks of a face round a tie away from its middle, a lamb's face is one pixel narrower from the front (eight across), a big shape keeps the parity of its width when it is scaled (a lamb's body is eight across from behind, not seven, so it is in the middle of her head), and the tail of a sheep seen from behind hangs from the middle of her body (it was a pixel and a half to one side). Her eyes, legs, body, tail and the wool on her head are on one line. A lamb's tongue is two pixels wide, from the front and from the side. A lamb and a growing lamb have only the line of the snout on their small faces, with no nostrils. A lamb's line is two pixels wide from the side as well as from the front. A lamb's closed eyes are further apart than the other stages', since her small face pulls them in: a pixel each from the front, and from the side the eye furthest from her body a pixel, the one nearest it staying where it is. A lamb raises and lowers her head half as far as an adult, so her muzzle reaches the ground and no further. The `headOffset` of a species now also gets the traits.
- **Custom colours for the cow and the sheep.** A cow takes a `coatColor` and a sheep a `woolColor` and a `bodyColor`: each a hex colour (`#rgb` or `#rrggbb`, checked by `parseHex`; anything else is ignored and the fixed coat is used), with the other tones shaded from it as for an icon's colour. A cow's spots keep their own colour, light on a dark coat colour and dark on a light one. A sheep's wool colour is her fleece, the patches of it growing back and the puff on her head; her body colour is her face, ears and legs, and her skin, a paler shade of it, when she is sheared. The other species ignore them. `sheepFaces` and `sheepSkins`, the fixed ramps of a sheep's face and skin for each coat, are exported next to `animalCoats`.
- **A `sheep`** among the animals (`animalSpecies` is now `chicken`, `cow`, `dog`, `duck`, `sheep`): a cow at about three quarters of her size in a fleece, with the coats `white`, `cream`, `grey`, `brown` and `black`. It reuses the cow's leg, ear, tail, tongue, bubble and grass masks and her head, ear, tail, eating, eye, tongue and snot poses (`headPose`, `earPose`, `tailPose`, `eatPose`, `grass`, `eyePose`, `tonguePose`, `snot`, `snotNostril`), and adds a scalloped wool body, a head and a puff of wool on the head. Its canvas is 32×23 (the cow's is 39×28). It has no horns, spots or `stage`. A new sheep-only `fleece` (`animalFleeces`: `full`, `growing`, `patchy`, `sheared`; the default `full` is the sheep as she was drawn) is her wool: `growing` is the wool grown back short, with a smaller, smoother body and a smaller puff on her head, `patchy` is the wool only just growing back, in irregular patches on her skin with a tuft on her head, and `sheared` is the fleece off, with a slim body in a paler colour of her skin, no puff and her legs showing longer.
- **A `duck`** among the animals (`animalSpecies` is now `chicken`, `cow`, `dog`, `duck`), with the coats `white`, `yellow`, `brown` and `black` and a 12×11 picture in every view.
- **A `chicken_coop` object**, a 2×2 hen house.

### Changed
- **A calf's and a young cow's legs move when they walk.** The leg's lift and swing are now scaled separately from where the leg stands, and never to less than a pixel, so a smaller cow's legs no longer round to the same place in every pose. `AnimalPart` has an optional `motion` for this. The front view's right leg, which is the left one flipped, is scaled as the left one and then flipped, so a calf's two legs are the same width (they were two pixels and one). A tail that is swung is scaled straight and bent after, so a calf's tail swings as far one way as the other (it used to go only one way).
- **A cow grows through stages.** A new cow-only `stage` (`animalStages`: `calf`, `young`, `adult`, `mother`; the default `adult` is the cow exactly as she was drawn). A calf and a young cow are made by scaling her existing masks (no new art): the body, legs and tail about the middle of her feet, so she stays on the ground, and the head about her neck, so a calf's head is big for her body. A calf is the smallest and has no horns, and a young cow is a size on the way to an adult. A mother is the adult's size, heavy with a calf: her belly has one thin curved line in the coat's shadow colour under it that shows it bulging, a smile along its underside broken into three pieces (one up each side and one along the underbelly, and from the side one at the back, one underneath and one at the front where the head does not cover it) so it looks natural, and from the side she has an udder at the back of it. Her coat, spots and every pose carry through the stages, and she stands on the same ground in every stage. The cow's canvas is 39×28.
- **A cow's legs swing as she walks.** From the side the legs on the ground go two pixels back and the lifted ones two forward in a step (and the other way in the next), so with a step of two pixels of walking per pose her feet stay where they are on the ground instead of skating. The picture size is unchanged.
- **`buildAnimalParts(config)`** returns an animal as two pictures on the same canvas, the `body` and the `head` (with its ears, horns and face, in the pose it is held in). Drawn one over the other at the same place they are `buildAnimal(config)`; drawn apart, they let something stand between them, such as a cow's body behind a trough with her head and tongue over it. A species with no head to move has all of it in `body`.
- **A cow's tongue comes out of the middle of her muzzle in stages.** `tonguePose` (`animalTonguePoses`) is now `in`, `peek`, `half` or `out`: the tongue grows from the muzzle a row at a time, so playing them in order is it slowly appearing, and it is centred on the muzzle in the front and the side view. `drinkCycle` now plays it in, peek, half, peek, a fifth of a second a frame, instead of snapping out and in; it does not go all the way `out`. The tongue is the same small rounded shape, four pixels wide, from the front and from the side.
- **An avatar can close its eyes, open its mouth, put its tongue out and have a snot bubble, and there are cycles for sleeping, eating and blinking.** New avatar choices: `eyePose` (`eyePoses`: `open`, `closed`), `mouthPose` (`mouthPoses`: `closed`, `open`), `tonguePose` (`tonguePoses`: `in`, `out`), `snot` (`snotBubbles`: `none`, `small`, `large`), `snotNostril` (`nostrils`: `left`, `right`, from the front; in profile there is one nose) and `headPose` (`headPoses`: `level`, `lowered`, which moves the head, hair and face down and, in profile, forward while the body stays put). They show from the front and in profile (there is no face from behind), and an avatar with none of them is exactly the avatar it was, the same size. Closed eyes are a line of two pixels on the place of each open eye, reaching outward, so they are as far apart as open ones, in the outline colour of the skin; an open mouth is dark with a red tongue in it, and the tongue goes out from there. The cycles are frames to spread into a config, like the cow's: `avatarSleepCycle` (eyes shut, a bubble swelling and shrinking at each nostril in turn), `avatarEatCycle` (the mouth open and closed, as in chewing: no food or grass is drawn) and `avatarBlinkCycle` (open, closed: hold the closed frame for only a tenth of a second). None of them moves the head. `AvatarFrame` is the type of a frame. A picture with a lowered head, a tongue or a bubble is sized to hold the most of what it adds, so a cycle does not jump.
- **A cow eats grass.** A new `eatPose` (`animalEatPoses`: `none`, `reach`, `chew`, `chew2`), for the cow only, lowers her head and puts a tuft of grass in her mouth; `eatCycle` is the order to play them in, a few tenths of a second a pose: she reaches down for a long tuft, then chews it with her muzzle moving from side to side, the tuft getting shorter and her head bobbing. The grass colour is a new `grass` choice, one of `animalGrass` (`green`, `lime`, `olive`, `hay`), the same for every pose.
- **A cow can wiggle her ears.** A new `earPose` (`animalEarPoses`: `level`, `up`, `down`), for the cow only, flicks the ears a pixel (up also goes a pixel outward) in the front and side views, and `earCycle` (`up`, `down`) is the order to play it in, quickly, a few times, for a wiggle. From behind the ears are hidden by the body.
- **A cow swishes its tail when it stands, too.** A new `tailPose` (`animalTailPoses`: `level`, `left`, `right`), for the cow only, swings the tail in the side and back views, and `tailCycle` (`left`, `level`, `right`, `level`) is the order to play it in, slowly, while the cow idles. A walk still swings the tail by itself.
- **A cow swishes its tail while it walks.** In the side and back views the tail bends to one side on one foot and the other on the next, and hangs straight between, so the walk cycle (`walkCycle`) swings it. The cow's canvas is a little wider to hold the swing.
- **A cow has a coat colour and spots, separately.** The coats are now `brown`, `black`, `red`, `white`, `cream` and `tan` (`spotted` and `ginger` are gone from the cow; a dog keeps `ginger`), and the new `spots` choice (`cowSpots`: `none`, `some`, `many`) and `spotSeed` (0 to `SPOT_SEEDS - 1`) paint spots in a contrasting colour, made from the seed so a cow keeps its markings. `randomAnimal("cow")` picks a level and a seed. The old pale patch on a brown cow is now `spots: "some"`, which is the default.
- **An animal's canvas is worked out from its masks.** `animalSize(species)` is the smallest rectangle that holds every part in every view, leg pose, head pose and choice, the same for all of them, so it follows the masks when they are redrawn, and nothing is clipped. A species no longer states a width and height.
- **A cow is a head and a body.** Its pieces are two groups that are placed on their own, and a new `headPose` (`animalHeadPoses`: `level`, `raised`, `lowered`) moves the head group against the body, so a cow can graze or look up. 
- **The cow is chubby.** A round body on short dark legs, a big head with a pink muzzle and rosy cheeks, and a pale patch on its back and forehead. Its default coat is now `brown` (then `spotted`, `ginger`, `black`, `white`, `cream`); a spotted cow is white with black patches, and a white or cream one has no patch.
- **Animals are drawn to scale with an avatar.** A chicken is now 12×12, a duck 13×11, a dog 19×15 and a cow 39×28 (`animalSize`), so a cow is a little taller than a 16×24 avatar, a dog about half a person and a chicken small, where before the chicken and dog were the same size and the cow was smaller than a person. The art and the canvases changed; the API did not.

## [0.13.0] - 2026-11-29

### Added
- **Animals.** A new category that mirrors avatars: `buildAnimal(config)`, `animalKey`, `resolveAnimalConfig`, `defaultAnimalConfig`, `randomAnimal(species?, seed?)` and a React `<Animal />`. `animalSpecies` is `chicken`, `cow` and `dog`, each with its own coats (`animalCoatsFor`) and choices (a chicken's `comb`, a dog's `ears`, a cow's `horns`), drawn from the front, the side and the back with the avatar `legPose` and `walkCycle`. Every picture of a species is the same size (`animalSize`), and facing left is facing right flipped. Colours are fixed (`animalCoats`, `animalInk`).
- **Plates of food.** `plate_burger`, `plate_pizza`, `plate_noodles`, `plate_salad`, `plate_cake` and `plate_empty` (`dishes`, `plateIds`): 1×1 ground objects to carry, hand over or eat.
- **A `money` icon**, a gold coin, in a new `finance` category.
- **Fence pieces for a pen.** `fence_side` is a fence seen from its end, and `fence_corner_nw`, `_ne`, `_sw` and `_se` join the sides to the front rails. They block the whole tile (each sets its own `foot`).
- **`dilapidated` building damage.** `buildingDamage` is now `none`, `half`, `ruin` and `dilapidated`: a house left to rot rather than bombed. It keeps the building's whole outline and fades its colours, with slipped roof tiles, rain streaks, cracks, moss, creepers and weeds. It is the same every time for the same config. Code that lists `buildingDamage` will see the new value.

## [0.12.0] - 2026-11-27

### Breaking changes
- **Every standing object blocks only its foot, the same depth for all.** `solidBoxes` makes a standing object solid only in the lowest `OBJECT_FOOT` (8) pixels of what is drawn on its blocking cells, as crops and tree trunks already were (an object can still set its own `foot`). A mover can walk up behind a counter, a table, a fence, a shelf or a till until its feet are 8 pixels above the object's base, and the object is drawn over its legs (`mapDrawables` sorts on the base). Counters, tables and tills used to block from near the top of the picture, and crops only 4 pixels. `OBJECT_FOOT` is a new export; `queryCell` and the footprints are unchanged.

### Fixed
- **A character could walk onto the water of a shore tile.** A shore tile is grass and sand over the water's edge, but it was not solid, so `solidBoxes` let a mover stand on the water drawn in its lower part. A tileset can now list `solidFrom`, tiles that block only from a pixel row down (1 to 15), and `townTileset` has `{ shore: 9 }`, so a mover walks on the grass and sand and stops at the water. `queryCell` is unchanged: the shore cell is still walkable for tile movement.

### Added
- **Rooms with thin walls.** Seven new tiles (`room_wall_left`, `room_wall_right`, `room_wall_front`, `room_wall_front_left`, `room_wall_front_right`, `room_wall_front_end_left`, `room_wall_front_end_right`) and blocks for them in `houseTileset` (`l`, `r`, `L`, `R`, `F`, `E`, `S` and `G`): the far wall face on, the side walls seen from above, the near wall from above and a little in front, and `G`, a gap in the near wall for a doorway. A tileset can list `solidArea`, the rectangles of a tile that block pixel movement (`solidBoxes`), so a thin wall blocks only its strip; the tiles are also `solid` for tile movement. The existing `h`, `f` and `b` blocks are unchanged.
- **Nine furnishing objects for a kitchen, a dining room and a grocer's:** `table` (2×1, with a `color` for its cloth), `chair`, `stove`, `sink`, `fridge` (2×2, a double door), `cash_register` (a `counter`), `grocery_shelf` (1×2), `produce_crate` and `chalkboard`. All block movement, all can be damaged (`half`, `ruin`; they break like the counter, door or bookshelf), and `ObjectId` and `objectIds` include them. There are four new fixed ramps (`steel`, `cast_iron`, `cloth_white`, `slate`) and the type `FurnishingId`.
- **Tents: `buildTent`.** A canvas tent in three styles (`ridge`, `dome`, `lean`), three sizes (3 to 5 tiles wide), a colour (`"canvas"`, a common colour or a hex colour) and `damage` (`"none"` or `"ruin"`, a collapsed, scorched and torn tent). `tentBox` and `tentFootprint` give its size and its solid and doorway tiles (`#`, `D`), `resolveTentConfig` and `defaultTentConfig` the resolved choices. It is separate from `BuildingConfig`, which is unchanged. `defineMap` takes placed tents as a fifth argument (`PlacedTent`): solid canvas with an open doorway (`door`), reported by `queryCell` (`tent`), `solidBoxes` and `doorBoxes`, and drawn by `buildMap` and `mapDrawables`; `TileMap` has a new `tents` list. New exports: `Tent` (React), `buildTent`, `PlacedTent`, `tentBox`, `tentFootprint`, `resolveTentConfig`, `defaultTentConfig`, `tentStyles`, `tentSizes`, `tentDamage` and their types.
- **Fruit trees for farming: `fruit_tree` and `fruit_<crop>`.** A 2×3 tile (32×48) tree with a `stage` (`sapling`, `young`, `mature`), a `bearing` (`none`, `flowers`, `fruit`) and a `crop` (`apple`, `cherry`, `peach`, `pear`, `orange`, `lemon`, `olive`), each crop with its own crown, leaves, blossom and fruit. Pass them on a placed object, to `buildObject(id, season, color, damage, options)` or to `<WorldObject>`. Each crop's picked fruit is a 1×1 ground object, `fruit_<crop>`. The new exports are `treeStages`, `treeBearings`, `treeCrops`, `fruitIds` and the types `TreeStage`, `TreeBearing`, `FruitTreeOptions`, `TreeCrop` and `FruitId`. Crowns are generated from a few numbers (a pile of clumps, scaled down for a young tree), so a crop costs a table row instead of a mask. `tree` is unchanged.
- **Farmland tiles and vegetables.** Four soil tiles for the stages of a field, `untilled`, `tilled`, `seeded` and `sprouting` (blocks `u`, `v`, `x` and `y` in `townTileset`), with six new palette colours (`soilBase`, `soilShade`, `soilLight`, `seed`, `sprout`, `sproutLight`) in every palette. Eight vegetables (`vegetables`: carrot, radish, turnip, beet, cabbage, pumpkin, tomato and corn), each as `crop_<name>` in a field (`cropIds`) and `veg_<name>` picked (`vegIds`). Root vegetables (`rootVegetables`) show only their top over the soil. A crop is a standing object that blocks only its base, like a tree trunk, so a character walks behind its leaves; a picked `veg_` object does not. `objectInfo` has a new optional `foot`: the number of pixels at the bottom of what is drawn that block. Tomato and corn (`bushVegetables`) are bushes: `bearing: "none"` draws the bare plant that is left when they are picked. New types `Vegetable`, `CropId` and `VegId`.
- **A count of fruit on a fruit tree and of tomatoes or cobs on a bush.** A new `count` option, on a placed object, in `buildObject` and on `<WorldObject>`, says how many a mature tree (8 at most), a tomato plant (4) or a corn plant (4) shows. More than the limit (`produceLimits`) is not drawn, 0 is bare, and the default is the limit. Fruit are placed in a fixed order, so a tree with fewer has the first of them, and a narrow crown (pear, lemon) now fits all 8.
- An object part can be left out for a season (`seasonal: { winter: null }`), and can be a flat `tone` over another part.

## [0.11.0] - 2026-11-27

### Breaking changes
- **`windows` on a building is a number.** It was `"none"`, `"some"` or `"many"`; it is now `0` up to `maxWindows(width, windowStyle, door)`, spaced evenly along each storey (the ground floor spaces its windows either side of the door). The default is `2`, which matches the old `"some"`. `windowCounts` and `WindowCount` are removed.
- **A building with no `roofColor` or `wallColor` is in its material's natural colour** (`"natural"`: slate, terracotta, straw, brick red, grey stone, natural wood) rather than red and white. Pass the colours to keep the old look.

### Added
- **Composable buildings: `buildBuilding` and `buildingMap`.** A building is chosen from fixed lists like an avatar and seen from above and in front, so the roof shows its slopes and far end. Roof shapes (`gable`, `hip`, `hipFlat`, `mansard`, `gambrel`, `saltbox`, `flat`), pitch, `depth`, `roofMaterial` (`shingle`, `ceramic`, `thatch`, `wood`), wall materials, storeys, a front, left or right `wing` with its own storeys (`wingStoreys`), a door, windows, chimney and props. Flat roofs have a parapet, and `rooftop` puts vents, machinery, boxes, skylights, solar panels or a garden on them.
- **`solidBoxes(map)` and `doorBoxes(map)`: collision in pixels.** A standing object is solid where it is drawn on its blocking cells (a tree is its trunk) and a building where its wall is drawn, so something can come right up to either. The roof rows above the wall are open, and the foot of the door is a box in `doorBoxes`. `queryCell` and `buildingFootprint` are unchanged and still cover the whole box in tiles.
- **`mapDrawables(map, theme, colors)`** returns the map split into its `ground` and each standing object and building as its own raster with a `sortY`, so a game can draw a character behind a building and have the roof cover it. Drawn in order with nothing between, it is the same picture as `buildMap`.
- **A `headscarf` hair accessory** with throwback and tucked styles.

## [0.10.0] - 2026-11-27

### Breaking changes
- **A top is now `topStyle: "top"` with a length, sleeves and a collar.** `topStyle` is `none` or `top`, and the three choices are `topLength`, `sleeveLength` and `collar`. The tops `shirt`, `longSleeve` and `spaghetti`, and the `dress` and `overalls` styles, are removed, along with `LegacyTopStyle` and `legacyTops`; an unknown id falls back to the default top.
- **A dress or overalls is now a `tuck: "onePiece"` look.** A top and a bottom can be worn as one garment with no outline or seam where they meet, in the top colour (`bottomColor` has nothing to colour). A dress is a top over `bottomStyle: "skirt"`, and overalls are a top with `collar: "straps"` over `bottomStyle: "pants"`.
- **`bottomStyle: "shorts"` is removed.** Short pants are `pants` at the default `bottomLength` of `short`, which is the default bottom, so the default look does not change.
- **`legPose: "step"` is replaced by the four frames of a walk.** `LegPose` is now `neutral`, `contactLeft` or `contactRight`, in front, back and side views, and `walkCycle` plays them as left, standing, right, standing. Replace `"step"` with a frame of `walkCycle`, which is also new. An unknown value, such as the old `"step"`, falls back to `neutral`.

### Added
- `randomAvatar(seed?)` makes a random, dressed look from the fixed tables: hair, a top and a bottom (sometimes a one-piece), shoes and piece colours. The same seed always gives the same avatar, and with no seed each call is different.
- Tops have a length (`crop`, `short`, `regular`, `long`, `hip`, `tunic`), sleeves (`none`, `cap`, `short`, `long`) and a collar: `round`, `scoop`, `square`, `v`, `plunge`, `boat`, `sweetheart`, `keyhole`, `shirt`, `polo`, `henley`, `turtleneck`, `mock`, `cowl`, `halter`, `offShoulder`, `oneShoulder`, `straps` and `strapless`. A tube top is the strapless collar, at any length. A `hip` top reaches the row where a bottom begins and a `tunic` hangs past it, widening over the hips, and such a top hangs over the bottom, unless `tuck` is `"tucked"`, which puts the bottom over it. Only a top that reaches a bottom, over a bottom, has a `tuck`. Only a top has them, and a collar with no sleeves (straps, strapless, halter) leaves the arms bare. Shirt collars, plackets, ribbing and folds are drawn in the darkest tone, with a `D` in the collar masks. The opening of a neckline is cut out with no outline of its own, so bare skin shows there; a mask can mark such an opening `N`.
- Skirts have a shape and a length, and there are pants. `bottomStyle: "skirt"` takes `skirtShape`, `flowing`, `pleated` or `pencil`, and `bottomStyle: "pants"` is new. Both take `bottomLength`: `short` (the one-row skirt it always was, or short pants), `knee`, `calf`, `ankle` or `floor`. A flowing skirt flares from the width of the legs, a pleated one flares the same and has a fold line down each pleat in the shadow colour, and a pencil skirt hugs the legs straight down. Flowing and pleated skirts sway when walking like the hair does (toward the planted foot from the front and back, back and forward in profile), and a pencil skirt does not. Pants are made from the legs in every pose, so they step, lift and tuck with them. Anything that reaches the shoes hangs over them, an ankle-length one stops just above the feet so only their last row shows, and a floor-length one hangs over the legs and the tops of the shoes, so only the feet show below its hem. Only a skirt has a shape, only a skirt or pants have a length, and a dress or overalls still hides them. Masks may now use `S` for a fold line, in the pleated skirts.
- Hair swishes when walking. A ponytail, pigtails or loose hair below the chin swings back and forth with the steps, in the same rhythm as the legs and arms: back, hanging, forward, hanging. The top of each lock stays on the head and the rows below it move further the lower they are, and hair accessories stay on their tie. Breaking: so that every pose keeps one size, the picture is made wide enough for the full swing, so avatars with back hair are a few pixels wider than before, in every pose, standing included (the default avatar goes from 16 to 18 wide, and one with a ponytail down the middle to 29, so that its tail can peek out past its sides). It is 24 tall as before.
- Hands. The end of each arm is now its own skin layer, drawn over the clothes with its own outline, so an arm swung in front overlaps the body. Every avatar's pixels change slightly because of it.
- Walk-cycle legs, footwear (boots, shoes, sandals) and, from the front and back, arms and sleeves that swing against the legs, for every view. The right-foot frame is the left-foot one flipped, and the back view is the front flipped. A side view cannot show which foot leads, so both feet share its stride.

### Changed
- Skirts and pants start a row higher, at the row above the hips, and the shortest pants and skirt gain a row. A floor-length skirt or pants no longer hides the legs and shoes: they are drawn under it. Every avatar with a bottom changes, so the golden fixtures are re-recorded.
- The long-sleeve and spaghetti tops end at the same height as the shirt. The long-sleeve top was two rows longer and the spaghetti top one row longer, which left a bare gap above the bottom on the shirt and none on them. Their pixels change, so the golden fixtures with those tops are re-recorded.

## [0.9.0] - 2026-11-26

### Breaking changes
- **The package is now `@ragtechdev/pixel-sprites`.** Up to 0.8.0 it was published as `@ragtechdev/pixel-mask-engine`. The API and the built output are unchanged; only the name differs. To migrate, install `@ragtechdev/pixel-sprites`, change every `@ragtechdev/pixel-mask-engine` import to `@ragtechdev/pixel-sprites` (the `/canvas` and `/react` entries keep their names), and remove the old package. The old package is deprecated with a pointer here and gets no further releases.
- **The repository is now `ragTechDev/pixel-kit`, a pnpm workspace.** The library lives in `packages/pixel-sprites/`, and the studio is its own workspace package. For contributors, `src/`, `test/` and the library scripts moved there; the `pnpm` commands run from the repository root work as before.

### Changed
- **Releases are per package.** Tags are `<package>-v<version>` (this one is `pixel-sprites-v0.9.0`), each package keeps its own changelog, and the release workflow checks that the tag matches the package name and version before it publishes. `scripts/release.mjs` makes the version bump, commit and tag.
- **Studio:** now called Pixel Kit Studio, with install and import snippets for the new package name. It is served from `https://ragtechdev.github.io/pixel-kit/`.

## [0.8.0] - 2026-11-09

### Breaking changes
- **Back hair ids changed.** `loose` is now `looseBlunt`; `highPonytail` and `lowPonytail` are now `highPonytailRight` and `lowPonytailRight`; `doubleHighPonytail` and `doubleLowPonytail` are now `highPigtails` and `lowPigtails`; `shortCropped` is gone (use `looseBlunt` with `hairLength="ear"`). The default back style is `lowPonytailRight`. An id that no longer exists falls back to the default, as before.
- **Tiles, icons and clothes.** The default tile palette is replaced by the four seasons (unknown names, including `default`, fall back to summer). The `_idle` icon ids are removed in favour of `{ idle: true }`, and every icon is drawn on one 20×20 canvas. `fullOutfitStyle` and `outfitColor` are removed: use `topStyle="dress"` or `"overalls"` and `topColor`. `black` is no longer a clothes colour, and `bits` accepts only 1 or 2.

### Added
- **Every avatar view is drawn.** Facing left, right and back used to draw the front. Each body part, garment and hair style now has its own front and side mask, with left as the side flipped. Sleeves sit under the hair and head, and in profile the arm goes over the body clothes.
- **Hair length.** `hairLength` runs from `bald` through `ear`, `chin`, `shoulder` and `armpit` to `midBack`, and the back styles follow it: loose hair hangs to that length and a tail is as long as the hair. Ear length and bald only offer blunt loose hair.
- **Hair styles.** Loose hair is `looseBlunt`, `looseV` or `looseU` (the cuts start at shoulder length). Ponytails are high or low and sit on the right, the left or the middle; pigtails come in pairs. At chin length a high middle ponytail is a coconut-palm tuft.
- **Texture and drape.** `hairTexture` is `straight` (the default), `wavy`, `curly` or `coiled`. `hairDrape` puts the hair over the shoulders, behind them, or with a strand over each and the rest behind.
- **Hair accessories.** `hairAccessory` is a `hairtie`, `scrunchie` or `bow` on a ponytail or pigtails, in its own colour (`hairAccessoryColor`, which follows `clothesColor` until set).
- **Size, bit depth and palette options.** `size` (8 or 16), `bits` (1 or 2) and `palette` (six fixed four-colour presets) on every component, `toVariant` and `toMapVariant`.
- **Seasons and colours.** Seasonal tile palettes (spring, summer, autumn, winter) with seasonal trees and flowers; common colours or any validated hex colour for icons and objects, and a hex colour per group for tiles and maps (`tileColorGroups`); per-piece avatar colours (`topColor`, `bottomColor`, `shoeColor`) and wider palettes.
- **Icons.** `dice`, `reset`, `save` and `copy`.
- **Studio.** A browsable studio replaces the React demo and deploys to GitHub Pages: icons, tiles, objects, avatars and worlds, with code, downloads, every variant and palette, search and docs. The avatar creator has a hair length slider and controls for texture, styles, shoulders and accessories, and the avatar keeps its size however tall the hair is.

### Changed
- Front-facing avatars are unchanged except that sleeves now sit under the head, which shifts a few pixels at the chin corners.

### Fixed
- **Studio:** the popover no longer collapses on iPhone Safari, and it fits the visible screen when the browser toolbar is showing.


## [0.7.0] - 2026-11-08

### Added
- **React components for icons, objects and worlds.** `<Icon id="heart" />`, `<WorldObject id="tree" />` and `<World map={map} theme="autumn" />` join `<Avatar>` and `<Tile>`, so you no longer need `<PixelImage>` with a build call for these. Each takes `pixelSize`, `className` and `title`. `<PixelImage>` is still there for any `Raster` you build yourself.
- **Scaffolding wizard.** `pnpm new` scaffolds the mask files for a new icon, avatar garment, hair style, world object or tile, then lists the edits left to make.
- **Checks and docs tooling.** `pnpm check:masks` validates every mask, `pnpm stats` keeps the counts and bundled sizes in the README current (the tests fail when the counts are stale), and `pnpm docs:images` renders the README pictures from the built package.
- **CONTRIBUTING.md**, and a rewritten README with a rendered banner and examples.

### Changed
- Icon art now lives in lucide-style category folders (`social`, `communication`, `buildings` and so on), with one mask file per mask. `buildIcon` and every icon look the same, but `iconIds` is now listed in category order.
- Copyright for the code and the pixel art is now held by RAGTECH PTE. LTD. The licences (MIT for code, CC BY 4.0 for art) are unchanged.

## [0.6.0] - 2026-11-07

### Added
- **Navigation icons.** `cottage`, `quill` and `cog`, and three candidates for a feed icon: `cottage_row` (three small cottages with a little greenery, 16 pixels wide like the cottage), `willage_map` and `notice_board`. Each has a faded `_idle` copy for when it is not the current page, so `iconIds` lists both.

## [0.5.0] - 2026-11-07

### Added
- **Sky tile.** A pale `sky` tile in every fixed palette (a blue sky by default, a warm hazy one in `autumn`, a grey-blue one in `winter`), and a `k` sky block in `townTileset` (two by two sky tiles). It is a plain tile with a few lighter specks, for the strip of sky above a horizon.

## [0.4.0] - 2026-11-07

### Added
- **Icons.** Small coloured interface icons, drawn like world objects with an outline, shade and highlight in fixed colours: `buildIcon`, `iconIds`, `iconRamps` and `iconInk`. Like (`heart_empty`, `heart`), comment (`comment`), pass it on (`bird_letter_idle`, `bird_letter`, with `basket`, `bird_perch` and `winged_letter` as alternatives), send to one person (`envelope_idle`, `envelope`, with `mailbox` and `note_ribbon`) and save (`bookmark_idle`, `bookmark`, with `pinned_note` and `jar`). An action with an off and an on state has a faded off icon, and the faded icons share one soft outline colour.
- The demo has an Icons tab that groups the icons by use.

## [0.3.0] - 2026-11-07

### Added
- **townTileset:** `<` `=` `>` blocks make a roof one block high (ridge over eave: left, middle, right), so a small house is one roof block over one wall block (`"<==>"` over `"[__]"`, 8 by 4 tiles). The `1`-`9` blocks still make taller roofs.

### Fixed
- The demo's town house is 8 by 4 tiles instead of 8 by 8, so it is in proportion with the trees and objects.

## [0.2.0] - 2026-11-07

### Breaking changes
- The `tilePalette` colour array export is removed. Tile art now names its colours, and the fixed palettes are exported as `tilePalettes` and `tileThemes`. Tile colour indices no longer exist.

### Added
- **Worlds.** A tile, block, tileset and map layering: `defineTileSet`, `defineMap`, `buildMap`, `tileAt`, `queryCell` and `mapTileSize`, with the built-in `townTileset` and `houseTileset`. Maps store one character per block, and terrain behaviour (`solid`, `water`, `grass`) is a list of tile ids per tileset.
- **Objects.** Trees, fences, doors, windows, counters, bookshelves, rugs and flowers are shaded sprites placed on a map by tile coordinates: `buildObject`, `objectIds`, `objectInfo` and `objectRamps`. They are drawn as 0/1 silhouettes and shaded like avatar parts, and carry their own footprint and behaviour (solid, door, counter).
- **29 draft terrain tiles.** Grass, tall grass, path, water, shore, wall, floor, a roof nine-patch, beige pavement edges and corners, and house wall edges. `townTileset` assembles them with phone-keypad block keys (`1`-`9` roof, `A`-`I` pavement, `l h r` and `[ _ ]` wall).
- **Tile palettes.** Fixed palettes `default`, `autumn` and `winter` recolour the whole terrain: `buildTile(id, theme)`, `buildMap(map, theme)` and `<Tile theme>`. Unknown names fall back to `default`.
- The demo is split into an Avatar tab and a World tab with a palette switcher.

### Changed
- Tiles are drawn as 0/1 layers painted in named colours, like avatar parts. Edge and corner tiles are composed from shared edge strips instead of being separate art.
- The shore, four roof corners and two wall base corners differ slightly from earlier drafts. Every other tile is pixel-identical.
- Release notes now come from this file, and the release workflow checks that a section exists for the version before publishing.

### Security
- The dev-only esbuild dependency is pinned to 0.28.1 or newer (GHSA-g7r4-m6w7-qqqr, the dev server on Windows). It is not shipped in the package.

## [0.1.1] - 2026-11-06

- First release published from GitHub Actions with npm trusted publishing and a provenance attestation.

## [0.1.0] - 2026-11-06

- Initial release: avatar and tile rendering core, canvas and React entry points, MIT licence for code and CC BY 4.0 for art.

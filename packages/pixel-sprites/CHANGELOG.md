# Changelog

All notable changes to this package are listed here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project follows
[Semantic Versioning](https://semver.org/). Before 1.0, a breaking change bumps the
minor version.

To draft the next entry from the commit history, run `pnpm changelog pixel-sprites`. See
"Releases" in AGENTS.md for the full flow.

<!-- next-release -->
## [Unreleased]

### Added
- **Tiles for a Japanese house**: `tatami`, `hallway_floor`, `genkan_stone`, `shoji_wall` and `fusuma_wall`, with blocks `t`, `w`, `n`, `j` and `u` in `houseTileset` (the two walls block movement like `h`). They use new palette names (`tatami*`, `timber*`, `stone*`, `paper*`, `lattice`, `fusuma*`) in every palette (the same in the four seasons, darker in `ash`), so `TileColor` and the keys of `tilePalettes` grow.
- **A Japanese living room**: `futon` (`size`: `single` or `double`), `zabuton`, `chabudai`, `kotatsu`, `tansu`, `tokonoma` and `paper_lantern`, drawn in code from the fixed palettes. The futon, zabuton, kotatsu and paper lantern take a common colour or a validated hex colour (the lantern leaves out the named browns and greys); an invalid one is ignored.

## [0.34.0] - 2026-12-29

### Added
- **A capybara** (`species: "capybara"`), drawn from the front, the side and the back, on all fours or sitting upright, with the same face either way. It has its own coats (`sienna`, the default, `tan`, `brown`, `chocolate`, `ginger`, `fawn` and `grey`) and a validated hex `coatColor`, and takes `eyePose` like the other species.
- **`capybaraStage`** (`capybaraStages`: `pup`, `juvenile` and `adult`, the default): a pup is small and round with a big head, a juvenile is on the way to an adult. The face keeps its ears, snout, eyes and cheeks at every size, and all three stages share one canvas.
- **`sitPose`** (`animalSitPoses`: `none` or `sit`): a capybara on all fours, or sitting upright on its haunches with its hands on the ground.
- **`headItem`** (`capybaraHeadItems`: `none`, `leaf`, `sprout`, `daisy`, `crown`, `orange`, `lemon`, `bush`, `lotus` or `laptop`): one fixed item, in its own fixed colours, centred on the top of the head.
- **`blush`** (`animalBlushes`: `none` or `blush`): a pink patch on each cheek.
- The studio's Animals page has controls for growth, pose, head item and cheeks.

### Changed
- `randomAnimal` with no species can now pick a capybara, so a seed gives a different species than before for some seeds. With a species asked for, a seed gives the same animal as before. A random capybara is on all fours, an adult, with no head item or blush.

## [0.33.0] - 2026-12-18

### Changed
- **`bodyPose: "lie"` seen from the front or the back** is laid out as from above a bed, not as the standing picture turned a quarter: the avatar upright with the head at the top (`lieSide: "right"`), or turned right round (`left`), the face (or the back of the head) toward the viewer. The arms are in the neutral pose, as standing, unless an `armPose` is given. Seen from the side, the whole avatar is still turned a quarter, with the head at `lieSide`.
- A lying avatar's feet show the soles of the shoes, two mirrored soles tilted slightly in, drawn over the bottom of the legs. The old square shoes are replaced by the leg or hem above them, and the legs and bottom clothes keep their length and go on between the feet but are cut at the outer edge of each foot. The picture is 6 pixels wider to make room, and as tall as the standing one. With no shoes to show (`shoeStyle: "none"`, or clothes that cover the feet) the feet are only let fall outward.
- **`bodyPose: "prone"`** has its arms out when no `armPose` is given, so a plain `prone` is the same picture as the fifth frame of `faint`.

## [0.32.0] - 2026-12-18

### Removed
- **`legs: "tucked"`** for `sitFloor` (breaking): a config that asks for it now sits crossed. Use `crossed`, or `splayed` to show the soles.

### Added
- **`drain`** (`none`, `high`, `mid`, `low`) and **`drainTint`** (a complexion, `blue` by default): a colour laid over the skin from the top of the head and fading smoothly down the face, row by row from the blue complexion towards the natural skin. `drained` now plays the first four frames of `faint`, then sits as in `slump` and shakes its head as in `headache`, with the blue flowing down the face. `faint` lays a green one over the face as the avatar sways and falls.
- **`headTurn`** (`none`, `left`, `right`) turns only the head and leaves the body facing front, and `cycleRoom: "turn"` keeps the picture one size across such frames. `headache` now shakes its head this way, with a frown, instead of turning the whole avatar. A body in profile turns its head to show its front or back, the arms follow the head, and a fallen avatar facing right is the facing-left picture mirrored, so its face is away from its legs.
- **`bodyPose: "prone"`**, face down on the ground and seen from the front: the head in front of half the torso, the near leg along the ground and the arms held out. `headHeight` (`headHeights`: `raised`, `ground`) sets how high the head is held. `faint` ends with it.
- **`armPose: "fall"`**, an arm gesture for going over to the left: the right arm out and down to the left of the picture, the left arm hanging. `faint` uses it as the avatar tips over.
- A `frown` with closed eyes puts a pixel above and one in from the inner end of each eye (the end nearest the nose, from the front and in profile), so the lids slant down and the face looks pained, and draws no mouth. Other expressions and open eyes are as they were.
- `lean` on the avatar (`leans`: `none`, `left`, `right`): a standing body leans to the left or right of the picture. The head with its hair, scarf and mark, the body and the legs with their shoes are each moved over whole (2, 1 and 1 pixels), so hair and a scarf are not bent and the feet go with the legs. The picture is 4 pixels wider to make room, and `avatarHands` and `avatarSeat` follow the body. Only a standing body has one. `faint` uses it to sway before it falls.
- `legs: "splayed"` for `sitFloor`: the crossed pose with the soles of the feet shown (a block at each foot from the front, at the toe in profile). `slump` sits this way.
- `headPose: "bowed"`: the head bent right forward. From the front and the back the face is to the ground and the back of the head shows, in profile the head is turned forward and down about the neck, the face to the ground. A lowered or bowed head takes the hair that hangs behind the body with it. `stoop` and `slump` use it.
- `cycleRoom: "on"` keeps room for what a cycle may add (an emote, a bowed head), so a cycle where a mark comes and goes (the sweatdrop in `wipeBrow`) is one size in every frame and the avatar does not shift when the mark appears. The tiredness gestures that use a mark set it.
- `browAcross`, an arm pose with the hand across the forehead towards the other temple: `wipeBrow` alternates it with `brow` to wipe from side to side.
- Three arm gestures: `brow` (one hand to the forehead, as when wiping off sweat), `head` (both hands holding the head) and `knees` (hands on the knees, bent over).
- `complexion` on the avatar (`complexions`: `natural`, `green`, `blue`, and `tintedSkin`): the skin takes on a colour, with its outline kept.
- Six gestures for tiredness, each a sequence of 5 to 12 frames to play once and slowly: `wipeBrow`, `stoop`, `slump`, `faint`, `headache` and `drained`. The last frame of the ones that stay is the pose to hold. `GestureFrame` now also carries `headPose`, `headOrientation`, `complexion`, `bodyPose`, `legs` and `lieSide`.

## [0.31.0] - 2026-12-07

### Added
- **`scaleRaster(raster, factor)`**: a picture drawn a whole number of times as large, each pixel a crisp square block. For a small mark that has to be seen, such as an emote icon over a head.
- **`outlineRaster(raster, color, reach?)`**: a picture with a halo of one hex colour round what is painted, grown by `reach` pixels (1 by default) so it is not cut off. For a mark that has to be read on any ground, such as a question mark over someone's head.
- **`cardboard` and `pencil` icons** (in `files`): a flattened, torn piece of cardboard with its corrugation, and a pencil on the diagonal with an eraser and a worn, bent nub, for things found lying about and things to write or draw with. A `cardboard` ramp joins the icon colours.
- **`copper_wire`, `flat_tin` and `laptop` icons** (in `devices`): a loose coil of copper wire with a bare tip, a tin can stamped flat and creased, and an open laptop with a lit screen above rows of keys, for scrap to find, sell and trade and a computer to mend. A `copper` ramp joins the icon colours.
- **`smartphone` icon** (in `devices`): a phone seen from the front, with rounded corners, a speaker slot, a status bar, a lit home screen of coloured app tiles and a home bar, for a game's phone, messages or a clock that needs charging.

## [0.30.0] - 2026-12-06

### Added
- **`tideCoast(coast, frame, { frames, swing, wavelength })`** and **`glisten(raster, isWater, colors, { frame, frames, sparkle })`**: a moving sea. `tideCoast` moves a coast curve in and out in swells that roll along the beach, and `glisten` makes the open sea flash with points of light and drift faint ripples across it. Make one picture per frame of a loop (`tideCoast` as the sea's edge, then `paintShore`, then `glisten`) and play them in turn; the last frame leads back to the first without a jump.

## [0.29.0] - 2026-12-06

### Added
- **`buildSceneShadows({ light, width, height, casters, wallY? })`**: the shadows in a room lit by one lamp, on the floor, on the back wall and on the things in it. Every picture is a cut-out standing upright on its foot line, with real height; each pixel to be lit has a ray traced to the lamp, so a tall thing's shadow crosses the floor and climbs the wall, and one thing can shade another (`onCaster[i]` is the shadow on caster `i`, on its own pixels only). Use it per lamp, indoors; for a whole town, `castShadow` is still the cheap one. Outdoors, give `sun` (parallel rays from `{ azimuth, elevation }`) in place of `light` and `ground: false` to skip the floor: a person walking past a tent throws their shadow on its front, and tents and boxes shade each other, while the ground keeps its `castShadow` shadows. Give a caster a `depth` (pixels behind its foot line) and it is a slab, not a flat cut-out: light can pass beside it but not through it, and its sides take shadows, so a person standing beside a tent shades its side when the sun is low and along its width. Anything standing within a slab's depth of its flat front is walking along it and shades its sides, not its facade. The studio's Light page has a switch for it.

## [0.28.0] - 2026-12-06

### Added
- **A `sand` tile**, pale and warm in every palette (it stays bright even in `ash`, the one light ground in a ruined city), with wind ripples and grains. `townTileset` has it as the block `a`; it can be walked on, and `paintShore` / `shoreColors().sand` treat it as sand, so a beach of `a` blocks beside `w` water gets its wet sand and foam.

## [0.27.0] - 2026-12-06

### Changed
- **Low-sun shadows are shorter and ease in.** `castShadow` and `shadowVector` now default `maxLength` to 2 (was 4), and a shadow is exact down to a light at 45 degrees, then eases towards the cap as the light sinks instead of running to a hard limit. Sunrise and sunset shadows are no longer long flat stripes.

### Added
- **Point lights.** A `PointLight` is `{ x, y, height, radius, color? }`: a lamp, lantern or fire with a place. `castPointShadow(raster, { light, x, y, ... })` lays the floor shadow of any picture from it, fanning away from the lamp (taller things throw longer shadows, things under the lamp almost none). `buildGlow(light, { intensity?, levels? })` is its warm, dithered pool of light and `buildDarkness(width, height, lights, { ambient, ... })` the dark of a room, clear where a lamp reaches, so a room can be faint by day and strong at night. Their colours carry transparency, so canvas painting now reads `#rrggbbaa`. `lightReach(light, x, y)` says how strongly a lamp lights a spot, so with several lamps (one shadow and glow each; `buildDarkness` takes them all) a far lamp's shadow can be drawn fainter.

## [0.26.0] - 2026-12-05

### Added
- **Light and shadow.** A `Light` is `{ azimuth, elevation }` in degrees (0 at the top of the picture, 90 at the right; elevation 90 is overhead). `sunLight(hour)` moves one through the day (east at sunrise, south at midday, west at sunset); `shadowVector`, `normalizeLight`, `quantizeLight`, `DEFAULT_LIGHT` and `MIN_ELEVATION` are its helpers.
- **`castShadow(raster, { light, height?, groundY?, color?, maxLength? })`** lays the ground shadow of any finished picture: each pixel is a point at a height above the ground line, carried along the ground by the light, so a taller thing throws a longer shadow and a lower light a longer one. **`avatarShadow`** does it for a character from their tile's corner, and `mapDrawables(map, theme, colors, { light, shadowHeights })` returns `shadows` for every standing object, building and tent. `SHADOW_ALPHA` is the opacity to draw them at.
- **`setLight(light)`** shades avatars, objects, buildings, tents, icons and animals to face a light: the highlight goes to the edges that face it and the shade to the edges that face away, snapped to eight directions. Pictures made in another direction are forgotten and built again on request. The default is the top left the art was drawn in, so nothing changes until a game sets a light. `getLight`, `shadeDirectionOf` and the `ShadeDirection` type go with it.
- The studio has a **Light** page (Library) and a Docs topic: move the sun through the day or set the direction by hand and see the shadows and shading on a camp.

### Fixed
- **`buildTentWalls`**: the cloth rectangles on the two side walls were cut for a wall 9 pixels wide, so on a thinner wall they spilled onto the floor on the left and were clipped on the right. They now run the whole width of the wall, flush with the seam, and the light crease beside the seam was one pixel off on the right. The two sides are now mirror images at any `side`.

## [0.25.0] - 2026-12-05

### Added
- **`paintBank`** cuts a bank along the edge of any water (a stream or a pond): a few pixels of darker earth where the ground drops to the water and a lighter line along the top, so the water looks sunk into the ground. Like `softenGround` it takes the picture with its objects and the ground alone, so only ground pixels change. Draw it after `paintShore`. `BankOptions` is the type.
- **`reeds`**, a species of `shrub`: a fan of blades with two cattail heads, for a bank or a pond's edge.
- **`softenGround`** takes the tile-grid look off the boundaries between kinds of ground (a path against scorched earth, paving against dirt): each boundary is rounded and wanders a little, the lower ground gets a darker rim and the higher a lighter edge, so a path looks worn into the earth. It is given the finished picture and the same picture of the ground alone, so only ground pixels change and anything standing on it keeps its own. `kindOf(x, y)` and `ranks` say which kind each pixel is and how high it lies. `SoftenOptions` is the type.
- **`waterway`, `meander`, `ramp` and `inPool`** make streams and ponds as shapes rather than tiles: a winding centre line (`meander`), a half-width that thins to a thread and opens into a mouth (`ramp`), small uneven pools such as a spring, and stretches kept dry for a bridge. `waterway(options)` answers `isWater(x, y)` for a picture's pixels, so it goes straight into `paintShore`. `Pool`, `Wave` and `WaterwayOptions` are the types.
- **`paintShore`** draws a shoreline wherever the sea meets the sand, in any shape (a beach, a curve, a cove): a few pixels of wet sand, a broken line of foam and light shallows that fade, dithered, into the water already in the picture. `isWater(x, y)` says which pixels are sea, so the coast can be a tile edge or any curve, and only sand and water colours are repainted, so things on the beach keep their look. **`shoreColors(theme)`** gives the tones from a tile palette. `ShoreColors` and `ShoreOptions` are the types.
- **`MapDrawOptions.shore`**: `"auto"` draws that shoreline wherever water tiles meet land in `buildMap` and `mapDrawables`. The default, `"off"`, is the plain tile edge, so no existing picture changes.

## [0.24.0] - 2026-12-03

### Added
- **`placeAvatar`, `avatarFrame`, `avatarHandPoint` and `avatarPortrait`** set an avatar on a map tile (the feet at the foot of the tile, an emote's extra size shifted away, a sitting or lying body by its rest point), find where its hands are on that tile, and cut a head-and-shoulders portrait. **`trimRaster`** cuts the empty edges off a picture, and **`buildHeldObject`** is an object at avatar scale, trimmed, to hold in a hand. `Facing` and `Placement` are the types.
- **Fire frames.** A `brick_stove`'s `fire` now takes `none`, `lit`, `flare` and `dim`, and a `lantern` has a new `fire` choice (`lit`, `flare`, `dim`; `lit` is the lantern as it was). `lit` is the flame at rest, `flare` is taller and `dim` is low and small, so a game that swaps frames makes the fire flicker. `fireCycle` is a ready loop of the frames (`lit`, `flare`, `lit`, `dim`, `flare`, `dim`) and `fireFrames` lists them. The size and footprint do not change from frame to frame.

- **`stampRasters`** sets pictures on a new one, the later over the earlier. **`buildLeaf`** is an olive leaf at any angle, drawn clean in the `olive_leaf` colours. **`buildHandshake`** is two avatars shaking hands, set hand to hand on one ground.
- **`buildTentWalls`** is the inside of a tent: the tarp walls round a room of any size (a back and a front picture, with a gap in the near wall for the way out) in the tent's canvas or dye.
- **`flameAt`**, `burningObjects`, `burningIds` and `FLICKER_STEP` give a placed stove or lantern at the frame of `fireCycle` it is on at a given time, each out of step with its neighbour, to draw over the map's object.
- **Overhead objects.** `ObjectInfo.overhead` (`rope` or `washing`) marks a thing that hangs above a walker's head. It may share a tile with a standing object or with overhead things of the other kind, so a `laundry` garment can hang on the same tile as a `clothesline` piece; two of the same kind still cannot overlap. The clothesline's rope and the laundry use it.

### Changed
- An even-width tent (size 4) now has two open door cells at the foot of its doorway, the two tiles the drawn door spans, so a walker can enter from either side of it (`tentFootprint` gives `##DD##`-style rows; odd widths keep one). `queryCell` reports `door` and `tent` on both.
- From behind, the `reach`, `carry` and `work` gestures show the arm to the elbow and no hand, as the hand is in front of the body, and `avatarHands` has no hands for them in the back view. The other views are unchanged.

## [0.23.0] - 2026-12-03

### Added
- **Avatar `bodyPose`** (`bodyPoses`: `stand`, `sit`, `sitFloor`, `lie`): `stand` is the avatar as it has always been, `sit` is on a seat (a stool, a chair, the edge of a bed), `sitFloor` is on the ground and `lie` is on the back, drawn from above with the face up. Each is made from the avatar's own hair, face, skin, clothes and growth stage, so every look has all four, in every view, and expressions, emotes and gestures still work (a lying avatar's emote is set upright above its head).
- **`legs`** (`floorLegs`: `crossed`, `tucked`) for `sitFloor`, and **`lieSide`** (`left`, `right`) for `lie`. Cross-legged rests on the legs, with a one-pixel foot at the end of each; tucked has the legs up. Each is one height in every view.
- **`avatarSeat(config)`** gives the point of the picture that rests on the surface (the hips of a sitting avatar, the ground under a floor-sitter, the middle of a lying one, the feet of a standing one), so a game can set it on a stool, a rug or a bed. `avatarHands` follows the pose.
- The studio's Avatars page has a Pose tab.


## [0.22.0] - 2026-12-03

### Added
- **Emote icons.** Twelve small marks in a new `emotes` icon category: `sweatdrop`, `tear`, `anger`, `eye_flame`, `dizzy`, `sparkle`, `zzz`, `question`, `exclamation`, `idea`, `gloom` and `love`, a few pixels each. They are in the studio's Icons library.
- **Avatar `emote`** (`emotes`: `none`, `sweatdrop`, `tears`, `anger`, `fire_eyes`, `dizzy`, `sparkle_eyes`, `sleepy`, `question`, `exclamation`, `idea`, `gloom`, `love`) draws those icons on the head, by the eyes, at the temple or above the head, in every view (mirrored for left, and the marks on the face left out from behind). The picture is one size whichever emote it shows. `emote` is also a field of `AvatarFrame`. New gestures: `cry`, `angry`, `dizzy` and `panic`. The studio's Face tab has an Emote section and play buttons for the new gestures.

### Changed
- The front smile is a small v and the front frown a small upside-down v, a pixel higher. Tears are one straight stream directly below each eye.

## [0.21.0] - 2026-12-03

### Added
- **Avatar expressions and blush.** `expression` (`expressions`: `neutral`, `smile`, `grin`, `frown`, `surprised`), `blush` (`blushes`: `none`, `flushed`) and the eye poses `happy` and `wink`.
- **Avatar arm gestures.** `armPose` gains `raised`, `cheer`, `out`, `reach`, `carry`, `drink`, `wave`, `point` and `work` (`gesturePoses`), in the front, side and back views, with sleeves cut from the top's own. `armSide` (`armSides`) picks the arm for `wave`, `drink` and `point`; the other arm rests.
- **`avatarHands(config)`** gives the middle of each hand in the avatar's picture, to draw a cup, newspaper or brick in it, and **`gestures`** has named loops (`wave`, `cheer`, `drink`, `receive`, `laugh`). The studio's Avatars page has Face and Arms tabs and buttons to play each gesture.
- **Objects with parameters.** One item per kind, with choices that change its form (`PlacedObject.params`, `objectInfoOf`, `defaultParams`): rug, mattress, stool, table, shelf, crate, cup, bowl, plate, tray, jar, can, packet, laundry, trees and more. Furniture and food are separate items to combine: a bare workbench, crate, shelf and market table, with tools, jars, dishes and food as their own items. New camp and tent items (stove, pot, teapot, water bottle, gas cylinder, clothes line, many trees, cacti and shrubs) and `newspaper` icon.
- The studio's Objects library has categories, parameter controls and example scenes showing combinations.

### Changed
- **Breaking:** object ids that were variants are now one item with parameters (for example `bookshelf` is `shelf`, `laptop_off` is `laptop` with a state, and the `plate_*` ids are `plate` with a dish). Object source files moved into category folders.


## [0.20.0] - 2026-12-03

### Added
- **`olive` and `olive_leaf` icons.** A dark green olive on its stem and a long silvery olive leaf, drawn to sit together as an olive branch, with new `olive` and `olive_leaf` icon ramps. They are in the studio's Icons library.
- **Softer borders between kinds of ground.** `buildMap` and `mapDrawables` take a last argument `{ edges }` (`tileEdges`: `hard`, the default and today's picture, `dither`, `round` and `soft`). `dither` mixes the two colours in a checkerboard two pixels deep either side of a border, `round` cuts the outer corner of a patch of ground and `soft` does both. Only plain ground changes (not walls, roofs, water, shores, objects, buildings or tents), only pixels in the tile's base colour, and the result is the same every time. `<World edges="dither" />` takes it too. Exports `tileEdges`, `resolveTileEdges`, `TileEdges` and `MapDrawOptions`. The studio's Worlds page has a Borders control.
- **Growth stages for avatars.** `AvatarConfig.growthStage` (`growthStages`: `child`, `teen`, `adult`, the default) sets the proportions: a teen has an adult's head on a shorter torso, arms and legs, and a child has a smaller head too, two rows shorter and two columns narrower, on a narrower body (a 7-wide torso and 2-wide arms from the front), with its eyes a pixel lower and, from the front and the back, cheeks that round out instead of an adult's jaw that curves in (a teen is 22 rows tall, a child 19, an adult 24). Clothes, hair, poses, views and walks all work at every stage, since a stage is the adult art with rows and columns left out (the child's front and back head is one mask of its own). A `child` is dressed modestly: `resolveAvatarConfig` replaces a `crop` top, the `plunge`, `sweetheart`, `halter`, `offShoulder`, `oneShoulder`, `straps` and `strapless` collars, and the one-row `short` bottom length with plainer ones. `randomAvatar(seed, growthStage)` takes the stage. Exports `growthStages` and `GrowthStage`. Adult avatars are unchanged, pixel for pixel. The studio's Avatars customizer has an Age control.

## [0.19.0] - 2026-12-02

### Added
- **Rubble you can clear a piece at a time.** `rock` and `stick` are single stones and planks (or iron bars, the broken timber and metal of a ruined street, not twigs), and `rock_pile` (2×2 tiles) and `rock_heap` (1×1) are piles built from stones, concrete lumps, timber and iron bars in fixed shapes and places. A pile or heap shows the first `count` of its pieces (up to 10 and 6, listed in `produceLimits`), so a pile can be cleared with `editMap` and a heap can grow, and every count is a believable smaller pile. The pieces are drawn from new `stone` and `concrete` ramps. All four block only their front, so a mover can walk behind one and be covered by it. They are in the studio's Objects library with a Pieces control.
- **`produceLimits` also lists `rock_pile` and `rock_heap`.** It still lists the fruit and vegetable limits, so code that reads it by id is not affected.

### Changed
- The `rubble` terrain tile is unchanged. Place rubble as a `rock_pile` object when it should be cleared.

## [0.18.1] - 2026-12-02

### Fixed
- **A mover cannot walk through a tent from behind.** The doorway was the one gap in a tent's front, so something behind the tent could walk straight out through it. A short box now sits across the doorway just above its foot: the doorway is a recess as deep as the front, a mover can step into it from the ground and no further, and one behind the tent has to walk round.

## [0.18.0] - 2026-12-02

### Breaking changes
- **A tent has depth for a mover.** `solidBoxes` now blocks only the front of a tent, the lowest 8 rows of what is drawn and as wide as the drawing is there, with the doorway open. The whole body above it is open, so something can walk behind the tent, right up to its back, and be covered by it when drawn with `mapDrawables`. Before, the body below the peak was solid. A walker on tiles is not affected: `queryCell` still reports every tent tile as solid. If your game kept a mover out of a tent's body, add your own box for it.
- **`kettle`, `laptop` and `laptop_off` are standing objects.** They were ground objects, which a mover could walk over. Now `mapDrawables` draws them with the standing things, so a mover behind one is covered by it, and `solidBoxes` and `queryCell` report them as solid, blocking only their front 4 pixels (`foot`). If your game added its own boxes for them, remove those.

## [0.17.1] - 2026-12-02

### Fixed
- **A mover can walk right up to a tent's outline.** `solidBoxes` now follows the tent's drawn shape below its peak, row by row, instead of a rectangle of whole tiles. The empty corners beside a ridge, dome or lean tent are open, and the slanting sides block exactly where they are drawn. The peak row is still open, and so is the doorway. A walker on tiles is not affected. If your game worked around the old rectangle, you can remove it.

## [0.17.0] - 2026-12-02

### Breaking changes
- **A mover can walk behind a tent.** `solidBoxes` no longer includes the top row of a tent, its peak, so something can walk up behind the tent and be covered by it when drawn with `mapDrawables`, as it can behind a building's roof. Before, the whole tent was solid. A walker on tiles is not affected: `queryCell` still reports every tent tile as solid. If your game kept a mover out of that row, add your own box for it.

## [0.16.0] - 2026-12-02

### Breaking changes

- **One middle growth stage, `juvenile`, for every animal.** The cow's `stage: "young"` is now `"juvenile"` (`animalStages`: `calf`, `juvenile`, `adult`, `mother`) and the sheep's `sheepStage: "growing"` is now `"juvenile"` (`sheepStages`: `lamb`, `juvenile`, `adult`, `pregnant`), so a chicken, a duck, a cow, a sheep and a dog all go baby, `juvenile`, adult. A saved config with the old value resolves to `adult`, as any unknown value does; the pictures at each stage are unchanged. The sheep's `fleece: "growing"` is a different option and is the same.

### Added

- **A dog moves like a cow.** Its head is its own group (`buildAnimalParts` gives it a head and a body), so `headPose` raises and lowers it. `tailPose` wags its tail, and a walk wags it by itself (`tailCycle`). `earPose` perks a pointed pair up and closes their tips, and opens a floppy pair a little at the bottom or closes it against the head (`earCycle`); `upLeft` and `upRight` perk one ear at a time (`earPerkCycle`, which only a dog has). `eyePose`, `tonguePose`, `snot` and `snotNostril` close its eyes, put its tongue out and blow a bubble at its nose, so `blinkCycle`, `sleepCycle` and `drinkCycle` work on it.
- **A dog grows.** `dogStage` (`dogStages`: `puppy`, `juvenile`, `adult`, the default): the same dog scaled down, a puppy with a big head, a short broad snout and a one-pixel cheek, and its feet on the same ground. Its legs swing forward and back from the side as it walks (`DOG_LEG_SWING`).
- **Dog coats and markings.** Four new coats (`chocolate`, `cream`, `fawn`, `blue`, ten in all), a hex `coatColor` as a cow has, and `dogMarking` (`dogMarkings`: `none`, `tuxedo`, `points`, `saddle`, `brindle`, `merle`, `spotted`) with an optional hex `dogMarkingColor`. Where the spots and patches fall comes from `spotSeed`.
- **Dog ears, tails, coats and builds.** `ears` also take `folded` and `rose`. `dogTail` (`dogTails`: `straight`, `curled`, `bobbed`, `plumed`), `dogFur` (`dogFurs`: `short`, `long`, `curly`, `fluffy`), `dogLegs` (`dogLegLengths`: `normal`, `short`, with the feet on the same ground) and `dogMuzzle` (`dogMuzzles`: `medium`, `short`, `long`).
- **`dogBreeds`**: seventeen ready-made dogs (`labrador`, `goldenRetriever`, `germanShepherd`, `husky`, `corgi`, `dachshund`, `poodle`, `pug`, `bulldog`, `dalmatian`, `borderCollie`, `beagle`, `shibaInu`, `rottweiler`, `doberman`, `greyhound`, `australianShepherd`) to spread into a config, as `duckBreeds` does. They are looks drawn to the kit's art, not exact copies.
- **`editMap`** changes a map while it is played. A map never changes in place: it returns a new map with terrain blocks replaced and objects added or removed, with its own collision and picture, and checks every change as `defineMap` does.
- **A rebuilding street.** Seventeen objects (solar panel and array, battery, rain barrel, solar still, brick stack, market table, kettle, wall shelf, workbench, box, olive stump, book, keyboard, laptop, laptop off, desk with laptop), each with a war-damage recipe, and ten icons (rubble, brick, water drop, sapling, sun, rain, almanac, quest marker, battery, part slot) in two new categories, `nature` and `devices`.

### Changed

- **A dog is redrawn**: a rounder body, a head with the face turned a little from the side as the cow's and the sheep's are, a snout, a tongue, cheeks, and two-pixel eyes. Its picture is 28 by 18 (it was 19 by 15) to hold every pose and choice.
- **Shared parts**: the blush, closed-eye and snot-bubble masks are shared by every animal, and a dog's and a bird's positions are named constants shared by their front and back views, so the views cannot drift apart. The face of an avatar uses one set of eye, mouth and nose positions.
- **An animal's size is worked out faster**: a tenth of the time it took.

## [0.15.0] - 2026-12-01

### Added

- **A duck moves like a chicken**: `wingPose`, `scratchPose`, `headPose` (a dip), `tailPose`, `eyePose`, `snot` and `snotNostril` now apply to a `duck` as well as a `chicken`, and are in `animalChoices.duck`. A duck has no comb, wattle, crest or sickle tail, and no growth stages yet.
- **A duck grows**: `duckStage` (`duckStages`: `duckling`, `juvenile`, `adult`). A juvenile is an adult scaled down; a duckling is smaller still with a bigger head, and one colour, its down (yellow for a white, yellow or cream duck, and brown, black or golden for the others; `duckDownCoats`), with none of the feather colours, markings or ring of a grown duck. A custom hex colour still applies. All the poses (wings, tail, feet, pecking, eating and swimming) work at every stage, on the same canvas. A young duck has a smaller head and bill, its legs grow with it and swing as it steps so that its walk shows, and a duckling tucks its head back a pixel when floating instead of going forward off its body.
- **Duck colours**: a duck's head, chest, wings and tail can each be a colour of feathers (`headPlumage`, `chestPlumage`, `wingPlumage`, `tailPlumage`) or a custom hex colour (`headColor`, `chestColor`, `wingColor`, `tailColor`), and its bill and legs a shade or a hex colour (`beakShade`, `beakColor`, `legShade`, `legColor`), as for a chicken. The duck coats are now `white`, `yellow`, `brown`, `black`, `grey`, `cream` and `tan`.
- **Duck markings and ring**: `pattern` (`duckPatterns`: `none`, `speckled`, `mottled`, `patched`) marks a duck's body, in the dark tone of its coat or a hex `patternColor`, and `spotSeed` says where, as for a cow. `collar` (`duckCollars`: `none`, `ring`) puts a white neck ring on it, or one of a hex `collarColor`.
- **A duck eats grass**: `eatPose` (`eatCycle`) and `grass` now apply to a `duck` as well as a cow and a sheep. It lowers its head and has a tuft of grass in its bill, longer as it bites and shorter as it chews, with its head bobbing a pixel.
- **A duck swims**: `swimPose` (`animalSwimPoses`: `none`, `float`, `paddle`, `tip`, `upend`), with `swimCycle` (float, paddle) and `dabbleCycle` (afloat, tip, upend, upend, tip, afloat) to play. Afloat, the legs and the lower body are under the surface and not drawn, and a pale foam shows where it meets them, so it reads on any water. A `tip`ping duck puts its head down into the water with its tail coming up, and an `upend`ed one has its head under and only its rump and tail showing. A swimming duck's head bobs: a pixel further forward when `paddle`ing than when `float`ing, so `swimCycle` bobs it forward and back. The picture is wider (`animalSize("duck")`) for the head going forward.
- **`duckBreeds`**: ready-made ducks (`pekin`, `mallardDrake`, `mallardHen`, `muscovy`, `cayuga`, `khakiCampbell`) to spread into a config, as `chickenBreeds` does.
- **A chicken can sleep with a snot bubble.** Chickens now take `eyePose` (`closed` makes her eyes short lines on the row of her beak), `snot` (`none`, `small`, `large`: a blue dot, then a ring) and `snotNostril` (`left` or `right`, the two sides of her beak from the front), as a cow does, at every stage. A new `chickenSleepCycle` plays it: her head level and eyes closed, a bubble that grows, is held and pops, once at each side. Her bubble is small: a single blue dot, then the smallest ring.
- **A chicken grows.** A new chicken-only `chickenStage` (`chickenStages`: `chick`, `juvenile`, `adult`, as she was drawn). A chick is drawn on her own, not scaled down from an adult: a round ball of down with a small head, a tiny beak, stubby legs and a tuft for a tail, yellow, white, brown or black (`chickenChickCoats`: a golden or grey coat is yellow, `chickenDown`), with no comb, wattle, crest, muffs, earlobes, leg feathers or sickle; a juvenile is a smaller young chicken, male or female with a small comb and wattle and no sickle tail. They stand on the adult's line and walk, peck, flap their wings (a chick's wings are small shapes of their own at every pose), scratch the ground and wiggle the end of the tail (only the tip, a pixel or two) like an adult. Seen from behind, a chicken's body and tail are in front of her head (at every stage), so when she pecks her head goes down behind her body. A juvenile, who is male or female, is symmetric from the front and from behind and on the adult's middle line, in every combination. `randomAnimal` picks a stage too, after everything it picked before; a chick is one colour, so the fixed colours of feathers (green, bronze and the like) of a grown bird do not apply to her, wherever they came from (a custom hex colour still does). The studio's Animals page has a Growth stage row.
- **A chicken can be a silkie.** New chicken-only, optional choices: `crest` (`chickenCrests`: `none`, `small`, `puff`), `muffs` (`none`, `muffs`), `legFeathers` (`none`, `feathered`, which move with the legs), `fluff` (`smooth`, `fluffy`: a rounder body, a fuller tail and flecks of light), `beakShade` or `beakColor` (`orange`, `dark`), `faceShade` or `faceColor` (bare skin round the eyes and beak: `none`, `dark`, `red`, `pink`) and `earlobe` or `earlobeColor` (`none`, `white`, `turquoise`, `red`). `chickenBreeds.silkie` sets them together with a white coat, a short walnut comb and dark legs. `randomAnimal` makes a chicken a silkie (all of those parts, with a short walnut comb and dark legs) or an ordinary one (none of them), never a mix, after drawing everything it drew before. The studio's Animals page has a tile for each, and a Silkie button.
- **The parts of a chicken can each be a different colour, all optional.** Chicken-only `chestPlumage`, `wingPlumage`, `headPlumage`, `hacklePlumage` (her neck) and `saddlePlumage` (her back) (`chickenChestPlumages` and the like: `coat`, as she was drawn, `black`, `green`, `bronze` or `white`), each with a custom hex colour (`chestColor`, `wingColor`, `headColor`, `hackleColor`, `saddleColor`), alongside the tail's; and `legShade` (`chickenLegShades`: `yellow`, as she was drawn, `grey`, `pink`, `green`, `dark`) or a hex `legColor`. Without them a chicken is only her coat. `randomAnimal` now picks each of these from its whole table; it draws them last, so a seed gives the same coat, comb, wattle, tail, ears, horns and spots as before.

### Changed

- **A duckling's feet show.** They were hidden behind its body when standing and when lifted to step or scratch, so a duckling's legs are now drawn over its body.
- **A juvenile chicken's wattle hangs under its beak from the side.** Scaled down, her beak ended up inside the front of her head and her wattle beside it and her eye on the top row of her head; they are now where they are on an adult, in front of her head and below her eye.
- **A duck is the size of a chicken at each stage of growth.** An adult duck is a row taller (its head is a row higher, so it is as tall as a chicken with her comb), a duckling is bigger and a juvenile is the same size as a juvenile chicken, so a duckling is about the size of a chick. The picture of a duck is a row taller (`animalSize("duck")` is 23×13).
- **A shore tile blocks from its first row of water.** The water part of a shore tile (`solidFrom`) starts at pixel row 8, not 9, so a walker can no longer stand on the pale first row of the water.
- **A chicken and a duck peck at the ground.** Seen from the side, a lowered head is turned down towards the ground, with the beak, comb, wattle and eye turned with it so that the beak keeps its place on the head and its tip is on the ground, where it was held up in the air in front of the bird. A duck eating grass has the tuft standing up in front of its bill. Chickens keep their size, and a duck is 23×12.
- **The duck is drawn in the chicken's way**, with a rounder body, a lower head and a flat bill (wide from the front, long from the side), in a body and a head. Its picture is wider, as its bill and its head dipping forward need room (`animalSize("duck")`).

## [0.14.0] - 2026-12-01

### Added
- **A chicken can open her wings, flap them and fold them.** A new chicken-only `wingPose` (`animalWingPoses`: `folded`, the default and the chicken as she was drawn, then `hang`, `down`, `out` and `up`) holds her wings at her sides, or turns one wing about the shoulder: loose from her body, lowered, level with her back, or raised. It is the same wing of the same length at each angle, so a flap sweeps instead of bending at an elbow. Three cycles are the order to play them in, a tenth of a second or so a pose, and each begins one angle from where the last ends: `spreadCycle` (`hang`, `down`, `out`) opens her wings from rest, `flapCycle` (`up`, `out`, `down`, `out`) is the flap, and `foldCycle` (`down`, `hang`, `folded`) closes them again. A wing that is not folded is a shape of its own with an outline: from the front and from behind a pair, one the mirror image of the other, drawn behind her body, and from the side the near wing, pointing back. Her canvas is now 18×13 (it was 13×13) to hold them. The Animals page has a Wings option and a Flap wings button that opens her wings, flaps them, and when it is pressed again finishes the flap and folds them.
- **A chicken's tail can be a rooster's sickle, in any of the colours of feathers or a custom one.** A new chicken-only `tail` (`chickenTails`: `normal`, as she was drawn, or `sickle`, long feathers that arch up and back over her rump and droop from the side, and over her back from behind; from the front, where there is no tail, nothing changes). Its colour is her coat's unless she has a `tailPlumage` (`chickenTailPlumages`: `coat`, `black`, `green`, `bronze`, `white`, the colours in `chickenPlumage`) or a custom `tailColor`, a hex colour checked by `parseHex` with the other tones shaded from it as for an icon's colour (anything else is ignored). `randomAnimal("chicken")` picks a tail and a colour. Her canvas is now 19×14 to hold a sickle. The Animals page has Tail and Tail colour options and a custom Tail colour. In the play demo the golden chicken is a rooster with a sickle tail.
- **The chicken coop has a nest box on each side.** It had one, on the right; a second on the left reaches the edge of its tiles, so a fence runs up to it from either side.
- **A chicken can scratch the ground with her feet.** `scratchPose` (`animalScratchPoses`: `none`, `lift`, `rake`) has her stand on one leg while the other is lifted off the ground and then raked back along it, from the side, the front and behind; `scratchCycle` (`lift`, `rake`) is the order to play them in, and it is a choice only a chicken has. The Animals page has a Scratch button, and in the play demo the hens scratch in turn with pecking, shaking and flapping.
- **A chicken can peck and shake her tail.** Her head is now a group of its own, as a cow's is, so `headPose` (`level`, `raised`, `lowered`) moves it on a body that stays where it is: raised it goes back and up a pixel, lowered it goes down and forward, to the ground from the side, and `peckCycle` (`raised`, `lowered`, `level`) is the order to play them in for a peck. `tailPose` (`level`, `left`, `right`) now moves her tail a pixel, to one side and the other from behind, and back and forth along her body from the side, where the tail is bent about its root, which stays joined to her, so the tip swings (there is no tail to see from the front); play `tailCycle` quickly for a shake. Both are choices only a chicken has among the birds. A chicken drawn with her head and tail level is as she was, but her canvas is now 20×15 (it was 19×14) to hold a raised head and a swinging sickle. The Animals page has Peck and Shake tail buttons, and in the play demo the hens go through pecking, shaking their tails, and opening, flapping and folding their wings in turn whenever they stop, and a hen the hero pets or feeds flaps her wings at them.
- **A chicken's comb and wattle can be a pale red or a custom colour, and the comb sweeps back from the side.** A new chicken-only `combShade` (`chickenCombShades`: `bright`, the red she always had, and `pale`; the colours are in `chickenCombColours`) sets the red of her comb and wattle together, and a custom `combColor`, a hex colour checked by `parseHex`, is used in place of either (anything else is ignored). `randomAnimal("chicken")` picks a shade. From the side the comb no longer stands straight up: its base is on the top of her head and each row above it is a column further back, so it leans back along her head; from the front and from behind it is as it was.
- **A chicken's comb and wattle vary in height, and she always has both.** The comb is two across and two, three or four rows tall (`short`, `medium`, `tall`; `medium`, three, is the chicken as she was drawn), standing on one row above the outline of her head in every view, so it grows upwards and a pixel or two of it shows over the top of her head. The new `wattle` choice (`chickenWattles`: `short`, `medium`, `long`) is one, two or three rows long, hanging from under her beak in the front view (two across, which she did not have before) and the side view, so it grows downwards; she has none from behind. Her eyes, beak and wattle are at the same rows from the front and from the side (the side beak was a row higher). `randomAnimal("chicken")` picks both. Her canvas is 18×14 (it was 12×12).
- **A sheep grows through stages.** A new sheep-only `sheepStage` (`sheepStages`: `lamb`, `growing`, `adult`, `pregnant`; the default `adult` is the sheep exactly as she was drawn). A lamb and a growing lamb are made the way a calf and a young cow are, by scaling her existing masks about her feet and neck (no new art), so a lamb is the smallest with a big head for her body and a growing lamb is a size on the way to an adult; they stand on the same ground as an adult. A pregnant sheep is an adult's shape with the line of a bulging belly under her fleece, a thick curve of her body's shadow colour in three pieces, and no udder. Her wool, colours and poses go through every stage, and her canvas is the same size in all of them. A lamb has not so much wool, least of all on her head: her head has only the small tuft of a sheep whose wool is just growing, a growing lamb's puff is the short one, and her body is the slim, smooth one of a sheared sheep drawn in wool, which sits higher so her legs show (a growing lamb has the body of the short fleece). The puff of wool stays in the middle of her head as it is scaled, not half a pixel to one side (a new optional `centred` on `AnimalPart`). A sheep is symmetric at every stage, from the front and from behind: the legs of a stage are put by their middles, the small marks of a face round a tie away from its middle, a lamb's face is one pixel narrower from the front (eight across), a big shape keeps the parity of its width when it is scaled (a lamb's body is eight across from behind, not seven, so it is in the middle of her head), and the tail of a sheep seen from behind hangs from the middle of her body (it was a pixel and a half to one side). Her eyes, legs, body, tail and the wool on her head are on one line. A lamb's tongue is two pixels wide, from the front and from the side. A lamb and a growing lamb have only the line of the snout on their small faces, with no nostrils. A lamb's line is two pixels wide from the side as well as from the front. A lamb's closed eyes are further apart than the other stages', since her small face pulls them in: a pixel each from the front, and from the side the eye furthest from her body a pixel, the one nearest it staying where it is. A lamb raises and lowers her head half as far as an adult, so her muzzle reaches the ground and no further. The `headOffset` of a species now also gets the traits.
- **Custom colours for the cow and the sheep.** A cow takes a `coatColor` and a sheep a `woolColor` and a `bodyColor`: each a hex colour (`#rgb` or `#rrggbb`, checked by `parseHex`; anything else is ignored and the fixed coat is used), with the other tones shaded from it as for an icon's colour. A cow's spots keep their own colour, light on a dark coat colour and dark on a light one. A sheep's wool colour is her fleece, the patches of it growing back and the puff on her head; her body colour is her face, ears and legs, and her skin, a paler shade of it, when she is sheared. The other species ignore them. `sheepFaces` and `sheepSkins`, the fixed ramps of a sheep's face and skin for each coat, are exported next to `animalCoats`.
- **A `sheep`** among the animals (`animalSpecies` is now `chicken`, `cow`, `dog`, `duck`, `sheep`): a cow at about three quarters of her size in a fleece, with the coats `white`, `cream`, `grey`, `brown` and `black`. It reuses the cow's leg, ear, tail, tongue, bubble and grass masks and her head, ear, tail, eating, eye, tongue and snot poses (`headPose`, `earPose`, `tailPose`, `eatPose`, `grass`, `eyePose`, `tonguePose`, `snot`, `snotNostril`), and adds a scalloped wool body, a head and a puff of wool on the head. Its canvas is 32×23 (the cow's is 39×28). It has no horns, spots or `stage`. A new sheep-only `fleece` (`animalFleeces`: `full`, `growing`, `patchy`, `sheared`; the default `full` is the sheep as she was drawn) is her wool: `growing` is the wool grown back short, with a smaller, smoother body and a smaller puff on her head, `patchy` is the wool only just growing back, in irregular patches on her skin with a tuft on her head, and `sheared` is the fleece off, with a slim body in a paler colour of her skin, no puff and her legs showing longer.
- **A `duck`** among the animals (`animalSpecies` is now `chicken`, `cow`, `dog`, `duck`), with the coats `white`, `yellow`, `brown` and `black` and a 12×11 picture in every view.
- **A `chicken_coop` object**, a 2×2 hen house.

### Changed
- **BREAKING: a chicken's `comb` is its height, and there is no `none`.** `chickenCombs` is now `short`, `medium` and `tall` (it was `single` and `none`), and `ChickenComb` the same. A chicken always has a comb and a wattle, so the choice to leave the comb out is gone: any old value (`single`, `none`, or anything else) is `medium`, the comb she had, and a chicken drawn with `comb: "none"` now has one.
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

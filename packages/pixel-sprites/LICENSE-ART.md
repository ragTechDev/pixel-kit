# Art licence

The pixel-art assets in this repository are © 2026 RAGTECH PTE. LTD., a company registered in Singapore (UEN 202602756N), and are licensed under the
[Creative Commons Attribution 4.0 International licence (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/).
Full legal text: https://creativecommons.org/licenses/by/4.0/legalcode

## What counts as art

- Avatar masks: `src/avatar/masks/**`
- Animal masks: `src/animal/masks/**`
- World masks (terrain tiles and object parts): `src/world/masks/**`
- Block layouts: `src/world/tilesets/**`
- Building roofs and walls, which are drawn in code rather than from masks: `src/world/buildings/roof/**`, `src/world/buildings/wall.ts`, `src/world/buildings/tent.ts`
- Fruit tree crowns and trunks, which are also drawn in code: `src/world/objects/farm/fruitTree.ts`
- Household things, a camp kitchen, the washing line and camp things, and the plants of a warm, dry country, which are drawn in code too: `src/world/objects/home/home.ts`, `src/world/objects/kitchen/kitchen.ts`, `src/world/objects/camp/camp.ts`, `src/world/objects/nature/plants.ts`
- A small Japanese kitchen and bathroom (ofuro, wash basin, gas hob, rice cooker, low sink, slipper rack, shoe cabinet), drawn in code: `src/world/objects/japanese/kitchenBath.ts`
- Interface icons: `src/icons/**/*.mask.ts`
- Images rendered from the art: `docs/images/**`

Everything else, including the palette tables, style tables, rendering code, build scripts and tests, is source code under the MIT licence in [LICENSE](LICENSE).

## Attribution

If you redistribute the art or anything rendered from it, credit it like this:

> Pixel art from pixel-sprites by RAGTECH PTE. LTD., licensed under CC BY 4.0.

## Origin

Masks are created by the maintainers and contributors, some with the help of coding agents, and are reviewed before they are merged.

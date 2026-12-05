// "1" is painted, "0" is left to the layer below.
// The colour role of each layer is set in src/world/tiles/tileDefs.ts.
// Wind ripples: short, shallow dashes lying across the tile, offset from row to row, so a field of sand never shows a grid.
export const sandShadeMask = [
    "0000000000000000",
    "0011100000000000",
    "0000000000000110",
    "0000000000000000",
    "0000000011100000",
    "1100000000000000",
    "0000000000000000",
    "0000110000000000",
    "0000000000011100",
    "0000000000000000",
    "0111000000000000",
    "0000000000000000",
    "0000000001100000",
    "0000000000000011",
    "0000000000000000",
    "0000001110000000"
];

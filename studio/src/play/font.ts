/**
 * A tiny pixel font for the world's own text (the menu): capitals, digits and a little punctuation, each glyph 3 pixels wide and 5 tall,
 * one string per row. It is drawn a pixel at a time, so it stays sharp at any zoom, and holds no data a page could change.
 */
const glyphs: Record<string, string> = {
    A: "010 101 111 101 101", B: "110 101 110 101 110", C: "011 100 100 100 011", D: "110 101 101 101 110", E: "111 100 110 100 111",
    F: "111 100 110 100 100", G: "011 100 101 101 011", H: "101 101 111 101 101", I: "111 010 010 010 111", J: "001 001 001 101 010",
    K: "101 101 110 101 101", L: "100 100 100 100 111", M: "101 111 111 101 101", N: "110 101 101 101 101", O: "010 101 101 101 010",
    P: "110 101 110 100 100", Q: "010 101 101 111 011", R: "110 101 110 101 101", S: "011 100 010 001 110", T: "111 010 010 010 010",
    U: "101 101 101 101 111", V: "101 101 101 101 010", W: "101 101 111 111 101", X: "101 101 010 101 101", Y: "101 101 010 010 010",
    Z: "111 001 010 100 111",
    "0": "111 101 101 101 111", "1": "010 110 010 010 111", "2": "110 001 010 100 111", "3": "110 001 010 001 110", "4": "101 101 111 001 001",
    "5": "111 100 110 001 110", "6": "011 100 111 101 111", "7": "111 001 010 010 010", "8": "111 101 111 101 111", "9": "111 101 111 001 110",
    "$": "011 110 010 011 110", ":": "000 010 000 010 000", ".": "000 000 000 000 010", "!": "010 010 010 000 010", "?": "110 001 010 000 010",
    "-": "000 000 111 000 000", ">": "100 010 001 010 100", " ": "000 000 000 000 000"
};

/** Pixels from one letter's left edge to the next. */
export const GLYPH_ADVANCE = 4;
/** Height of a letter. */
export const GLYPH_HEIGHT = 5;

/** The width of `text` in pixels. */
export const textWidth = (text: string) => Math.max(0, text.length * GLYPH_ADVANCE - 1);

/** Draws `text` (anything the font does not have is skipped) with its top-left at (x, y). */
export function drawText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color: string) {
    ctx.fillStyle = color;
    [...text.toUpperCase()].forEach((char, i) => {
        const rows = (glyphs[char] ?? glyphs[" "]).split(" ");
        rows.forEach((row, dy) => {
            for (let dx = 0; dx < 3; dx += 1) if (row[dx] === "1") ctx.fillRect(x + i * GLYPH_ADVANCE + dx, y + dy, 1, 1);
        });
    });
}

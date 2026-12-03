import { dishes, type Dish, type ObjectId } from "@ragtechdev/pixel-sprites";
import { GLYPH_HEIGHT, drawText, textWidth } from "./font";
import { trimmedIcon, trimmedObject } from "./sprites";
import { drawRaster } from "@ragtechdev/pixel-sprites/canvas";

/** What the restaurant serves, and what each dish costs. Prices are shown with the money icon: the demo keeps no purse. */
export const menu: readonly { readonly dish: Dish; readonly name: string; readonly price: number }[] = [
    { dish: "burger", name: "Burger", price: 5 },
    { dish: "pizza", name: "Pizza", price: 6 },
    { dish: "noodles", name: "Noodles", price: 4 },
    { dish: "salad", name: "Salad", price: 3 },
    { dish: "cake", name: "Cake", price: 2 }
];

if (menu.some((m, i) => m.dish !== dishes[i])) throw new Error("the menu lists the dishes in order");

/** What a dish is served as: the plate with the dish drawn over it (the kit keeps them as separate items). */
export const plateOf = (dish: Dish): ObjectId => `serve_${dish}` as ObjectId;

const ROW = 15;
const PAD = 4;
const PAPER = "#f4ecd8";
const INK = "#3a2a1c";
const BORDER = "#7a5434";
const PICK = "#e8c557";

/**
 * Draws the menu over the bottom of a view `width` by `height` pixels, with `selected` marked, and returns nothing: a page does not need to
 * know where it is. Each row is the plate, its name and its price beside the money icon.
 */
export function drawMenu(ctx: CanvasRenderingContext2D, width: number, height: number, selected: number) {
    const panel = { width: Math.min(width - 8, 148), height: PAD * 2 + GLYPH_HEIGHT + 3 + ROW * menu.length };
    const x = Math.floor((width - panel.width) / 2);
    const y = height - panel.height - 4;
    ctx.fillStyle = BORDER;
    ctx.fillRect(x - 1, y - 1, panel.width + 2, panel.height + 2);
    ctx.fillStyle = PAPER;
    ctx.fillRect(x, y, panel.width, panel.height);
    drawText(ctx, "MENU", x + PAD, y + PAD, INK);
    const hint = "A ORDER  B BACK";
    if (textWidth(hint) + textWidth("MENU") + PAD * 3 <= panel.width) drawText(ctx, hint, x + panel.width - PAD - textWidth(hint), y + PAD, BORDER);
    const coin = trimmedIcon("money", undefined, 20);
    menu.forEach((item, i) => {
        const top = y + PAD + GLYPH_HEIGHT + 3 + i * ROW;
        if (i === selected) {
            ctx.fillStyle = PICK;
            ctx.fillRect(x + 2, top, panel.width - 4, ROW - 1);
            drawText(ctx, ">", x + 4, top + 5, INK);
        }
        const plate = trimmedObject(plateOf(item.dish));
        drawRaster(ctx, plate.raster, x + 10 - plate.left, top - 1 - plate.top + Math.floor((ROW - plate.height) / 2));
        drawText(ctx, item.name, x + 30, top + 5, INK);
        const price = String(item.price);
        const at = x + panel.width - PAD - textWidth(price);
        drawText(ctx, price, at, top + 5, INK);
        drawRaster(ctx, coin.raster, at - 3 - coin.width - coin.left, top + Math.floor((ROW - 1 - coin.height) / 2) - coin.top);
    });
}

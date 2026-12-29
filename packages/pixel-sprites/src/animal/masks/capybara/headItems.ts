/**
 * The things a capybara can wear on its head, each drawn in its own fixed colours (never a colour from outside). A picture is rows of letters, one per colour in `headItemColours`, and a dot is empty;
 * the bottom row sits on the top of the head, over its first row, and the picture is centred on the head, so each is an odd number of columns wide.
 */
export const headItemColours = {
    o: "#3A2A22",
    g: "#4E9A45",
    G: "#2F6B3A",
    l: "#8FD16A",
    w: "#FFFFFF",
    y: "#F4D03A",
    r: "#F28A2E",
    R: "#C95A1E",
    u: "#F7E04A",
    p: "#F4A6C0",
    P: "#E0709A",
    b: "#7EC8F2",
    k: "#B8BEC8"
} as const;

export const headItemRows = {
    leaf: ["....oo.", ".oggglo", "oggo..."],
    sprout: [".oo.oo.", "ogglogo", ".oogoo.", "..oGo.."],
    daisy: [".owo.", "owywo", ".owo."],
    crown: ["owo.owo.owo", "wyw.wyw.wyw", "owogowogowo"],
    orange: ["...gl..", ".ooooo.", "orrrrro", "orrrRro", ".ooooo."],
    lemon: ["...gl..", ".ouuuo.", "ouuuuuo", ".ooooo."],
    bush: ["..ooo..", ".oGgGo.", "oGgGgGo", "ooGGGoo"],
    laptop: [".ooooo.", "obbbbbo", "obbbbbo", "ooooooo", "kkkkkkk"],
    lotus: ["..oPo..", ".opPpo.", "oppPppo", "oGGGGGo"]
} as const satisfies Record<string, readonly string[]>;

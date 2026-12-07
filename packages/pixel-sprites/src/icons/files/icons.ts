import type { IconParts } from "../parts";
import { iconInk, iconRamps } from "../ramps";
import { almanacCover } from "./almanac/cover.mask";
import { almanacLabel } from "./almanac/label.mask";
import { almanacLines } from "./almanac/lines.mask";
import { almanacPages } from "./almanac/pages.mask";
import { bookmarkMask } from "./bookmark.mask";
import { newspaperColumns } from "./newspaper/columns.mask";
import { newspaperMasthead } from "./newspaper/masthead.mask";
import { newspaperPaper } from "./newspaper/paper.mask";
import { noteMask } from "./note-ribbon/note.mask";
import { ribbonBand } from "./note-ribbon/ribbonBand.mask";
import { ribbonKnot } from "./note-ribbon/ribbonKnot.mask";
import { cardboardRidges } from "./cardboard/ridges.mask";
import { cardboardSheet } from "./cardboard/sheet.mask";
import { pencilBody } from "./pencil/body.mask";
import { pencilEraser } from "./pencil/eraser.mask";
import { pencilLead } from "./pencil/lead.mask";
import { pencilTip } from "./pencil/tip.mask";
import { noteLines } from "./pinned-note/noteLines.mask";
import { pinMask } from "./pinned-note/pin.mask";
import { pinnedNote } from "./pinned-note/pinnedNote.mask";

export const filesIcons = {
    // A closed notebook with a label and two lines on it, for a field guide or a collection of notes.
    almanac: [
        { shaded: almanacPages, ramp: iconRamps.cream, x: 2, y: 15 },
        { shaded: almanacCover, ramp: iconRamps.cloth_green, x: 1, y: 0 },
        { shaded: almanacLabel, ramp: iconRamps.cream, x: 4, y: 3 },
        { flat: almanacLines, color: iconInk.dark, x: 5, y: 4 }
    ],
    // A folded newspaper or pamphlet: a dark masthead over two columns of print.
    newspaper: [
        { shaded: newspaperPaper, ramp: iconRamps.cream, x: 3, y: 4 },
        { flat: newspaperMasthead, color: iconInk.dark, x: 5, y: 6 },
        { flat: newspaperColumns, color: iconInk.flap, x: 5, y: 9 }
    ],
    note_ribbon: [
        { shaded: noteMask, ramp: iconRamps.cream, x: 0, y: 0 },
        { flat: ribbonBand, color: iconInk.seal, x: 0, y: 4 },
        { shaded: ribbonKnot, ramp: iconRamps.heart, x: 4, y: 3 }
    ],
    // A torn piece of flattened cardboard with its corrugation showing: something found lying about, for making or mending.
    cardboard: [
        { shaded: cardboardSheet, ramp: iconRamps.cardboard, x: 3, y: 5 },
        { flat: cardboardRidges, color: iconRamps.cardboard.shadow, x: 3, y: 5 }
    ],
    // A pencil on the diagonal: yellow shaft, a pink eraser, a sharpened point.
    pencil: [
        { shaded: pencilBody, ramp: iconRamps.gold, x: 3, y: 3 },
        { shaded: pencilEraser, ramp: iconRamps.coral, x: 3, y: 3 },
        { shaded: pencilTip, ramp: iconRamps.skin, x: 3, y: 3 },
        { flat: pencilLead, color: iconInk.eye, x: 3, y: 3 }
    ],
    bookmark: [{ shaded: bookmarkMask, ramp: iconRamps.coral, x: 0, y: 0 }],
    bookmark_idle: [{ shaded: bookmarkMask, ramp: iconRamps.cream_soft, x: 0, y: 0 }],
    pinned_note: [
        { shaded: pinnedNote, ramp: iconRamps.cream, x: 0, y: 1 },
        { flat: noteLines, color: iconInk.flap, x: 1, y: 4 },
        { shaded: pinMask, ramp: iconRamps.heart, x: 4, y: 0 }
    ]
} as const satisfies IconParts;

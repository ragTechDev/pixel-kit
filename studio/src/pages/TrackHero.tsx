import type { ReactNode } from "react";

/**
 * A little tune drawn on a step grid, as the editor draws it: a column is a sixteenth note and a row is a degree of the scale, the root at
 * the bottom. It is a picture, not a track: the page is the same with it hidden. A bar sweeps across it and each note lights as the bar
 * reaches it, over four seconds, which is the editor's own highlight in miniature. With reduced motion it stands still, notes lit.
 */
const rows = 6;
const columns = 16;
const lead: (number | null)[] = [4, null, 2, null, 3, null, 5, null, 4, null, 2, null, 0, null, 2, null];
const bass: (number | null)[] = [0, null, null, null, 0, null, null, null, 1, null, null, null, 0, null, null, null];

function GridPicture() {
    return (
        <div className="te-art" aria-hidden>
            <div className="te-art-grid" style={{ gridTemplateColumns: `repeat(${columns}, 1fr)`, gridTemplateRows: `repeat(${rows}, 1fr)` }}>
                {Array.from({ length: rows * columns }, (_, i) => {
                    const column = i % columns;
                    const degree = rows - 1 - Math.floor(i / columns);
                    const kind = lead[column] === degree ? "lead" : bass[column] === degree ? "bass" : "";
                    return <i key={i} className={`te-art-cell${kind ? ` on ${kind}` : ""}${column % 4 === 0 ? " beat" : ""}`} style={{ ["--c" as string]: column }} />;
                })}
            </div>
            <div className="te-art-bar" />
        </div>
    );
}

/** The top of the Sounds page: what the track editor is, with the one button that opens it. */
export function TrackHero({ title, onOpen, children }: { title: ReactNode; onOpen: () => void; children?: ReactNode }) {
    return (
        <section className="panel te-hero" aria-labelledby="te-hero-title">
            <div className="te-hero-text">
                <p className="te-eyebrow">{title}</p>
                <h2 id="te-hero-title">Make your own music</h2>
                <p>Build a tune on a step grid, or generate one from a feel and a style. Hear it, then copy the code or a link.</p>
                <p className="te-noai">
                    <strong>No AI.</strong> Just music rules and dice rolls. Nothing is learned from anyone's songs.
                </p>
                <button type="button" className="btn primary te-cta" onClick={onOpen}>♪ Make a track</button>
                {children}
            </div>
            <GridPicture />
        </section>
    );
}

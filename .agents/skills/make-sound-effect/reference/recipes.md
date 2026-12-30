# Sound recipes

Recipes from two sound-design articles, restated in our own words (the figures are the authors' starting points, not rules; credit is theirs; read 2026-12-30), and the designs tried here. The presets are in `packages/pixel-engine/src/audio/synth.ts`. `click`, `success`, `fail`, `explosion` and `clink` are based on these recipes but differ in detail (`explosion` is the small variant, cut at 0.5 s by the engine's noise buffer; `fail` is a G4 E4 C4 phrase of its own), and `pop`, `whoosh` and `thud` deliberately differ. Read the history section before "correcting" one back to an article.

To learn from a new article, add a section below with its link, what it covers and the recipes, in your own words. Do not copy its text. Do not edit `SKILL.md`.

## Source 1: ggt_sound, game sound effects from synthesis

Article (Japanese): <https://note.com/ggt_sound/n/n2c7f11b08866>

| Sound | Recipe |
|---|---|
| Click | A sine near 2600 Hz that dies away fast, with a tiny noise burst at the very start that dies faster. About 0.07 s. A lower centre (about 1500 Hz) with a longer decay is a softer click. |
| Pop | A sine whose pitch falls exponentially from about 850 Hz to 160 Hz, with the volume falling at about the same rate. About 0.12 s. The fall is quick at first and slows. A higher start gives a smaller pop and a lower one a bigger pop. |
| Success jingle | Four sine notes, C5 E5 G5 C6 (523.3, 659.3, 784.0, 1046.5 Hz), about 0.13 s each, each with its octave overtone mixed in at roughly 30%. Hold the last note longer so it feels like arriving. For failure, step down and hold the last note. |
| Whoosh | White noise (not a sine) through a band-pass filter whose centre sweeps from about 320 Hz up to 3400 Hz, so it opens from muffled to sharp. A hill-shaped volume, loudest in the middle, panned left to right. About 0.55 s. Sweep downward for a reverse, or shorten to about 0.22 s with a faster sweep for a cut. |
| Explosion | Three layers: a crack (short filtered noise), a body (low-passed noise whose cutoff falls so it darkens as it fades) and a rumble (a sine sweeping from about 120 Hz down to 27 Hz). About 1.5 s for a large one; about 0.65 s with the rumble from 150 Hz to 44 Hz for a small one. Check the summed peaks so it does not clip. |

## Source 2: aminome_saku, simple sounds with the Python standard library

Article (Japanese): <https://note.com/aminome_saku/n/ne41f8c1c32a3>

| Sound | Recipe |
|---|---|
| Two-tone mouse click | A 1050 Hz tone, then a 630 Hz tone starting about 11 ms later. At that gap the ear hears one click, not two. Widen the gap to about 180 ms and it is heard as two separate clicks. |
| Chime | Two notes, 784 Hz at 0 s and 1175 Hz at about 0.13 s, each lasting about 0.5 s (about 0.63 s in all), each scaled to a low level (about 0.18). Start both together for a chord. Halve each note's length to about 0.25 s for a notification. |
| Sparkle | Four rising tones, 1319, 1568, 1976 and 2637 Hz. With 0.25 s notes spaced 0.25 s apart they are separate and gentle; spaced about 0.064 s apart they overlap into a quick glitter. |

Terms the article explains, useful when describing a sound:

- **Sample rate:** samples per second (44100 Hz in the article). The highest pitch that can be recorded, the Nyquist frequency, is half of it.
- **Samples per cycle:** the higher the pitch, the fewer samples draw each wave; an octave up halves the count. A low sample rate removes high-pitched content (a cymbal goes dull at 8000 Hz) but leaves a 440 Hz tone almost unchanged.
- **Envelope:** the article uses a plain falling envelope, `(1 - age / length)` squared, rather than attack, decay, sustain and release. A repeated note at one third the level, and a last note that fades slowly, give the sense of an echo or a tail.

## Designs tried here, and what is known

The click went through six designs (issue #63 says five; the table also counts the original square wave). The sources are the repository's git history (commit hashes below), the "Listen to" boxes in PR #58's description and the description of issue #63, both on GitHub. The maintainer's exact words are mostly not written down, and where a reason is not recorded the table says so. Do not offer these again without a new idea.

As quoted in #63: "it sounds like static" and "a tap on glass" as the kind of feedback a round of design gets, and PR 58's "Listen to" boxes name a static, a squeak, a thud, a hiss and a buzz as failures.

| Order | Design (commit) | What is recorded |
|---|---|---|
| 1 | A square wave falling 1400 to 1000 Hz, 25 ms (original, replaced in `63fca94`) | Replaced in a pop and click redesign. No reason recorded. |
| 2 | Noise through a 2 kHz high-pass, 10 ms (`63fca94`) | Replaced by the next design. No reason recorded. |
| 3 | A triangle falling 1000 to 350 Hz plus a narrow band-pass noise tick at 3.5 kHz (`a19a995`) | Replaced by the 2600 Hz sine design. No reason recorded. |
| 4 | A 2600 Hz sine for 65 ms plus a 4 ms noise burst, the article 1 click (`dc6902b`) | Renamed `tap`, then `clink` ("a fingertip on glass"; `ac17b4a`, `dcf5cba`) and replaced as the click. #63 quotes "a tap on glass" as an example complaint, which fits but is not recorded against this design. |
| 5 | Sine 2600 Hz, 70 ms at 0.4, plus noise 20 ms at 0.4 (2 ms attack) through four stacked 12 dB/octave high-pass stages at 8 kHz (`ac17b4a`) | Replaced the next commit. The history does not say why. "Static" is a plausible complaint for the noise-heavy design, but that is an inference, not a record. |
| 6 | Two sines, 1050 Hz and 630 Hz 11 ms later, 50 ms each (`dcf5cba`, the current `click`) | The article 2 design, shipped. PR 58 asks the listener for "a crisp mouse-button click made of two short tones" and lists a tap on glass, static, a squeak or a hiss as failures. Not recorded as accepted by ear. |

Other sound changes with a recorded reason:

- The first `whoosh` (noise band-passed 300 to 2400 Hz, 0.35 s) was renamed `thud` for the door, and a breathy `whoosh` (noise band-passed 500 to 1800 Hz with a 0.1 s attack) was added for the season change, (commits `63fca94` and `a19a995`; the reason, that the door should thud and the season move like air, is inferred from how the names are used).
- `pop` was changed from a falling 520 to 160 Hz sine to a rising 300 to 900 Hz sine (`63fca94`), described as a light bubble blip in PR #58. Article 1's pop falls; try it knowing the rising one was chosen here.
- Footstep, thud and whoosh were made louder (`df1e7ab`), then footstep and thud were lowered a little so walking through a door did not clip (`ebdcd9a`). Level is a recurring problem: check the rendered peak, and the peak of sounds that play together.

Little else of the maintainer's by-ear feedback is written down. When you get new feedback, add a row with the design, the words used, and the commit or PR it came from.

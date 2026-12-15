# AI sprite pilot: Stage 4 playable obstacles (2026-12-15)

Goal: replace the hand-drawn art of real, playable Stage 4 obstacles with Midjourney sprites, with hitboxes, surfaces and grind lines untouched.
`?art=old` shows the hand-drawn art (default is the sprites). Code: `src/obstacles/playground.js` (draw only), `src/render/play-art.js`, `src/obstacles/playground-sprites.js` (generated).

## Workflow
1. Two Midjourney v7 jobs (`--ar 3:2`, "chunky pixel art game sprite sheet of ..., side view, thick black outline, bold flat cel shading, plain flat solid magenta background"):
   one for blocks / ball pit / sandbox, one for slide tower / chute / monkey bars / seesaw. Sheets in design/stage4-sprites/raw/. Midjourney ignores "magenta" (gets pink, grey, green): the cutter only needs a flat edge colour.
2. `scripts/cut-obstacles.py`: crop a prop by bbox, mask background, **stretch to the hitbox size** (obstacle art has to fill its box), 16 colours, black outline.
3. `scripts/pack-sprites.py` into `src/obstacles/playground-sprites.js`.

## Which obstacles hold up
| Obstacle | Result |
|---|---|
| Toy blocks (4-1) | Works. Three cubes at 13x10 / 13x16 / 13x10 px read as toys; lose the stepped silhouette a bit (the green one is tallest). |
| Block tower (4-6) | Works best. The A/B/C stack squashed to the 30x31 px hitbox still reads. |
| Ball pit (4-7) | Worse than the hand-drawn art. Piles of balls with outlines tiled along the pit are muddy and busy at 28 px; the code-drawn rows of balls read cleaner. |
| Sandbox (4-3) | Not done: flat sand has nothing to sprite. |
| Slide, seesaw, monkey bars | Not done: Midjourney draws tall towers and ~45 degree chutes, our chute is ~16 degrees and the grind lines must match; the seesaw tilts (animated) and the monkey bars is a 127 px long bar. Same ramp-shape failure as before (raw/equipment-sheet-not-used.png). |

## PixelLab (Pixen, 64x64 / 128x64, transparent bg, side view, black outline) - added same day
`?art=pl`. 8 generations used (cube, yellow cube (castle, unused), 3-block tower (one block wide, unused), ball pit, slide, seesaw x2, monkey bars x2).
Extraction: the page blocks reading image data, so `scripts/decode-pixellab-shot.py` rebuilds real pixels from a 16x magenta-overlay screenshot; `scripts/cut-pixellab.py` fits them to hitboxes (stray scribbles removed, hue-shifted cube for the other colours, tower composed from three cubes).
| Obstacle | Midjourney | PixelLab |
|---|---|---|
| Toy blocks | OK | OK, a bit chunkier; same cube hue-shifted |
| Block tower | best of MJ | composed from 3 cubes, readable, a little busy |
| Ball pit | muddy | a strip of balls: cleaner than MJ, still no better than the hand-drawn rows |
| Slide | not possible | whole slide (deck + chute + lip) as one sprite: the nicest result, but the chute angle and the grind line were only matched by eye |
| Monkey bars | not possible | reads, but the rings get squashed to fit 37 px |
| Seesaw | not possible | comes out isometric (and once with a full background): not usable, and the real one tilts |

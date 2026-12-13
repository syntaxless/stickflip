# AI sprite pilot: Stage 1 (2026-12-13)

Goal: see what it takes to get game-ready sprites out of Midjourney and PixelLab, and whether they sit in the game.
Stage 1 was picked as the simplest stage (no scripted setpieces). Its obstacles are mostly geometric (rails, stairs, quarter pipe),
so only the **rock** is a real sprite candidate; the pilot also adds **background scenery** (street lamp, tree, hydrant) it never had.

## What stays in code
Rails, stairs, banks, gaps, quarter pipe, the city sign: variable length or surface-defining, so they stay code-drawn.
Hitboxes and surfaces are untouched (the rock sprite fills the same 16 x 9 game-pixel box). The scenery is drawn behind everything
with parallax and washed toward the sky, so it never touches gameplay.

## Try it
`?art=mj` (default), `?art=pl` or `?art=old` on any Stage 1 URL (`/unstable/?level=1-1&art=pl`). Code: `src/render/sprites.js`
(flag + blitter), `src/render/street-sprites.js` (generated), `Renderer.drawStreetSprites`, `src/obstacles/rock.js`.

## Workflow
1. **Generate** a prop sheet. Midjourney (v7, `--ar 3:2`):
   `chunky pixel art game sprite sheet of city street skate props, rounded grey boulder rock, ..., side view, thick black outline, bold cel shading, limited bright palette, each prop separate, plain flat solid magenta background`.
   4 images per job, ~1 min, 1 fast job. PixelLab: Create image > **Pixen** (1 generation each), 64x64, transparent background, low detail, black outline, side view;
   one prop per generation, ~35 s each. Don't use the Pro model for this (10 generations each).
2. **Download.** Midjourney: `https://cdn.midjourney.com/<job-id>/0_<n>.png` (full 1344x896, plain curl works from the sandbox).
   PixelLab: gallery images are 64x64 data URLs; the page blocks reading the base64, so lay them on a magenta overlay and screenshot (see below).
3. **Cut** (`scripts/make-sprites.py sheet.png outdir name:height[xwidth] ...`): background mask, connected components left to right, box downscale
   to game height, saturation/contrast boost (Midjourney is muted), 16 colours, 1px black outline. `scripts/fit-sprites.py` does the shrink for PixelLab's already-cut PNGs.
4. **Pack** (`scripts/pack-sprites.py out.js mj=dir pl=dir`) into palette + row strings, same format as the candy sprites.
5. **Wire** in with `blitSprite()` and compare with `?art=`.

## Findings
| | Midjourney | PixelLab (Pixen) |
|---|---|---|
| Cost | 1 job = 4 sheets of 5-6 props | 1 generation per prop (4 used + 2 wasted) |
| Look at game size | softer, muted, fine as distant scenery; needs saturation boost | chunkier, bolder outline, closer to our style; the tree is the best sprite of the set |
| Consistency | one sheet = one style, props match each other | each prop is separate, style drifts (curly lamp, orange fruit on the tree) |
| Failure modes | asked for a kicker ramp, got a lounge chair and a skateboard; sheet bg/ground strip needs cutting; magenta bleeds into pixels near the edge | 64px output is already pixel art, shrinking to ~11 px height loses it (rock turns to mush); big thick halo outline |
| Best for | larger scenery, sheets of several props | hero props at native 32-64 px, not tiny ones |

What did not work: wedge/ramp shapes (Midjourney drew a chair), tiny props (rock at 14 x 7 px is blurry in both), PixelLab prompts with leftover
text in the box (the textarea needs a real input event, a plain ctrl+a typed over nothing and merged two prompts into a rock-on-dumpster).
Rule of thumb: generate the sprite at ~3-4x its game size, not bigger, and avoid shrinking more than 3x.

Extraction trick for PixelLab: draw the gallery `<img>`s on a `#ff00ff` overlay with `image-rendering: pixelated`, `zoom` screenshot with `save_to_disk`, sample cell centres (drop colours with R,B high and G low).

Time per sprite (hands-on, including cut and wiring) ~5 minutes once the scripts exist. Raw sheets and sprites are in /mnt/project-files/stage1-sprites/.

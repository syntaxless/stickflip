# AI sprite pilot: Stage 4 playground (2026-12-15)

Midjourney v7 prompt (one job, 4 sheets, ~1 min): `chunky pixel art game sprite sheet of playground props, big leafy green tree, swing set with two swings, red and yellow slide with ladder, wooden picnic table, round merry-go-round, jungle gym climbing frame, side view, thick black outline, bold flat cel shading, bright saturated colors, each prop separate, plain flat solid magenta background --ar 3:2 --v 7`.
(It ignored "magenta": backgrounds came out pink/green/grey; the cutter only needs a flat edge colour.)
Cut with `scripts/make-sprites.py` (`NOFILL=1 SAT=1.25` keeps see-through gaps in swings/benches), packed with `scripts/pack-sprites.py`, preview with `scripts/preview-sprites.py`.
Raw sheet in design/stage4-sprites/raw/. Sprites: tree (64 px tall), tree2 (50), swing (44), slide (28), picnic (24), bench (20).

Wired as background scenery only (`drawPlayScenery`, two faded parallax layers on the horizon); hitboxes and the hand-drawn obstacles are untouched.
`?art=old` shows the original empty sky.

Findings: trees are clearly the best (read well, close to our palette). Swing and slide read OK. Merry-go-round and jungle gym were dropped (read as a plate / a grey ladder).
Props that sit on the ground bring a shadow blob with them. Scenery sometimes sits right behind an obstacle (a tree behind the block tower), fading helps.

#!/usr/bin/env python3
"""Cut named crops out of Midjourney sheets, fit them to an obstacle's hitbox size, and write chunky sprites.
usage: cut-obstacles.py outdir   (table below: name, sheet path, crop box in full-res px, target w x h in game px)
Steps per sprite: crop -> background mask (edge colour) -> keep the biggest blob -> BOX downscale to w x h (non-uniform on purpose,
the sprite has to fill the hitbox) -> saturation boost -> 16 colours -> 1 px black outline."""
import sys, numpy as np
from PIL import Image, ImageEnhance
from scipy import ndimage as ndi
out = sys.argv[1]
M = 'design/stage4-sprites/raw'
TABLE = [
  ('cube_red',    f'{M}/obstacles2.jpg', (419, 151, 611, 343), 13, 10),
  ('cube_green',  f'{M}/obstacles2.jpg', (684, 204, 935, 416), 13, 16),
  ('cube_yellow', f'{M}/obstacles2.jpg', (1015, 195, 1277, 408), 13, 10),
  ('tower',       f'{M}/obstacles1.jpg', (110, 110, 470, 725), 30, 31),
  ('balls',       f'{M}/obstacles0.jpg', (620, 290, 940, 480), 28, 17),
]
for nm, src, box, tw, th in TABLE:
    a = np.array(Image.open(src).convert('RGB').crop(box)).astype(int)
    bg = np.median(np.concatenate([a[:6].reshape(-1, 3), a[-1:].reshape(-1, 3)]), axis=0) if nm != 'balls' else np.median(a[:4].reshape(-1, 3), axis=0)
    fg = np.abs(a - bg).sum(2) > 70
    fg = ndi.binary_fill_holes(ndi.binary_closing(fg, iterations=2))
    lab, n = ndi.label(fg)
    if n > 1: fg = lab == (np.argmax(np.bincount(lab.ravel())[1:]) + 1)
    ys, xs = np.where(fg); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    sub = fg[y0:y1, x0:x1]; rgb = a[y0:y1, x0:x1].astype(np.uint8)
    al = np.array(Image.fromarray((sub * 255).astype(np.uint8)).resize((tw, th), Image.BOX)) > 127
    c = np.array(ImageEnhance.Contrast(ImageEnhance.Color(Image.fromarray(rgb).resize((tw, th), Image.BOX)).enhance(1.25)).enhance(1.15))
    arr = np.zeros((th + 2, tw + 2, 4), np.uint8); arr[1:-1, 1:-1, :3] = c; arr[1:-1, 1:-1, 3] = al * 255
    q = np.array(Image.fromarray(arr[:, :, :3]).quantize(16, method=Image.MEDIANCUT, dither=Image.NONE).convert('RGB'))
    m = arr[:, :, 3] > 0
    ol = ndi.binary_dilation(m, structure=np.ones((3, 3))) & ~m
    o = np.zeros_like(arr); o[m, :3] = q[m]; o[m, 3] = 255; o[ol] = [0, 0, 0, 255]
    Image.fromarray(o).save(f'{out}/{nm}.png')

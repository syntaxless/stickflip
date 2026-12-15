#!/usr/bin/env python3
"""Turn a screenshot of a PixelLab gallery image (shown at 16x on magenta, top-left at 0,0) back into its real pixels.
usage: decode-pixellab-shot.py shot.jpg out.png width height  (source px size)
Samples the centre of every source pixel; magenta = transparent. (The page blocks reading the image data directly.)"""
import sys, numpy as np
from PIL import Image
src, out, W, H = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
im = np.array(Image.open(src).convert('RGB')).astype(int)
cell = 16 * im.shape[1] / 2880.0  # screenshot px per source px (viewport is 2880 css px wide)
o = np.zeros((H, W, 4), np.uint8)
for j in range(H):
    for i in range(W):
        cx, cy = (i + .5) * cell, (j + .5) * cell
        r = max(1, int(cell * .25))
        p = im[int(cy) - r:int(cy) + r + 1, int(cx) - r:int(cx) + r + 1].reshape(-1, 3)
        c = np.median(p, axis=0)
        if c[0] > 190 and c[2] > 190 and c[1] < 90: continue
        o[j, i] = [*c.astype(np.uint8), 255]
Image.fromarray(o).save(out)

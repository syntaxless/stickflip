#!/usr/bin/env python3
"""Preview a folder of sprite PNGs side by side on sky blue at 5x. usage: preview-sprites.py dir out.png"""
import glob, sys, numpy as np
from PIL import Image
fs = sorted(glob.glob(sys.argv[1] + '/*.png')); ims = [np.array(Image.open(f)) for f in fs if not f.endswith('sheet.png')]
W = sum(i.shape[1] for i in ims) + 10 * (len(ims) + 1); H = max(i.shape[0] for i in ims) + 20
sh = np.full((H, W, 4), (110, 180, 255, 255), np.uint8); x = 10
for r in ims:
    y = H - 10 - r.shape[0]; sub = sh[y:y + r.shape[0], x:x + r.shape[1]]; sub[:] = np.where(r[:, :, 3:] > 0, r, sub); x += r.shape[1] + 10
Image.fromarray(sh).resize((W * 5, H * 5), Image.NEAREST).save(sys.argv[2])

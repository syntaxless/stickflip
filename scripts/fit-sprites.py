#!/usr/bin/env python3
"""Shrink already-cut RGBA sprites (e.g. PixelLab 64px output) to game size.
usage: fit-sprites.py indir outdir name:height_px[xwidth_px] ...   (same outline + palette step as make-sprites.py)"""
import sys, numpy as np
from PIL import Image
from scipy import ndimage as ndi
ind, out, *specs = sys.argv[1:]
for spec in specs:
    nm, th = spec.split(':'); tw_fixed = None
    if 'x' in th: th, tw_fixed = (int(v) for v in th.split('x'))
    else: th = int(th)
    im = Image.open(f'{ind}/{nm}.png').convert('RGBA'); w, h = im.size
    tw = tw_fixed or max(1, round(w * th / h))
    # premultiply-free resize: alpha by BOX, colour by BOX over opaque pixels only
    a = np.array(im).astype(float); al = a[:, :, 3:] / 255
    rgb = Image.fromarray((a[:, :, :3] * al).astype(np.uint8)).resize((tw, th), Image.BOX)
    aa = Image.fromarray((al[:, :, 0] * 255).astype(np.uint8)).resize((tw, th), Image.BOX)
    A = np.array(aa).astype(float) / 255
    C = np.array(rgb).astype(float) / np.maximum(A[:, :, None], 1e-3)
    m = A > 0.5
    arr = np.zeros((th + 2, tw + 2, 4), np.uint8)
    arr[1:-1, 1:-1, :3] = np.clip(C, 0, 255).astype(np.uint8); arr[1:-1, 1:-1, 3] = m * 255
    q = np.array(Image.fromarray(arr[:, :, :3]).quantize(16, method=Image.MEDIANCUT, dither=Image.NONE).convert('RGB'))
    mm = arr[:, :, 3] > 0
    # a PixelLab sprite already has a black outline: only add one where the edge isn't dark
    ol = ndi.binary_dilation(mm, structure=np.ones((3, 3))) & ~mm
    o = np.zeros_like(arr); o[mm, :3] = q[mm]; o[mm, 3] = 255; o[ol] = [0, 0, 0, 255]
    Image.fromarray(o).save(f'{out}/{nm}.png')

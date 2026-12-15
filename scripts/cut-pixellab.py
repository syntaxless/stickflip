#!/usr/bin/env python3
"""Fit decoded PixelLab sprites (design/stage4-sprites/pl-raw, see decode-pixellab-shot.py) to Stage 4 obstacle hitboxes.
usage: cut-pixellab.py outdir
PixelLab art already has a black outline, so the outline pass only fills gaps. Sprites are stretched to the hitbox on purpose."""
import sys, colorsys, numpy as np
from PIL import Image
from scipy import ndimage as ndi
out = sys.argv[1]; RAW = 'design/stage4-sprites/pl-raw'

def load(n): return np.array(Image.open(f'{RAW}/{n}.png').convert('RGBA'))

def clean_strays(a):
    """drop thin dark scribbles that are not part of the object (PixelLab leaves bits of 'scene' lines around some props)"""
    op = a[:, :, 3] > 0; dark = (a[:, :, :3].astype(int).sum(2) < 90) & op
    light = (op & ~dark).astype(float)
    cnt = ndi.uniform_filter(light, 5) * 25
    kill = dark & (cnt < 6)
    a = a.copy(); a[kill, 3] = 0
    lab, n = ndi.label(a[:, :, 3] > 0, structure=np.ones((3, 3)))
    if n > 1:
        a[lab != np.argmax(np.bincount(lab.ravel())[1:]) + 1, 3] = 0
    return a

def fit(a, tw, th, box=None, outline=True):
    if box: a = a[box[1]:box[3], box[0]:box[2]]
    ys, xs = np.where(a[:, :, 3] > 0); a = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    al = a[:, :, 3:] / 255.0
    rgb = Image.fromarray((a[:, :, :3] * al).astype(np.uint8)).resize((tw, th), Image.BOX)
    aa = np.array(Image.fromarray(a[:, :, 3]).resize((tw, th), Image.BOX)).astype(float) / 255
    c = np.array(rgb).astype(float) / np.maximum(aa[:, :, None], 1e-3)
    m = aa > 0.5
    arr = np.zeros((th + 2, tw + 2, 4), np.uint8)
    arr[1:-1, 1:-1, :3] = np.clip(c, 0, 255); arr[1:-1, 1:-1, 3] = m * 255
    q = np.array(Image.fromarray(arr[:, :, :3]).quantize(16, method=Image.MEDIANCUT, dither=Image.NONE).convert('RGB'))
    mm = arr[:, :, 3] > 0
    o = np.zeros_like(arr); o[mm, :3] = q[mm]; o[mm, 3] = 255
    ol = ndi.binary_dilation(mm, structure=np.ones((3, 3))) & ~mm
    o[ol] = [0, 0, 0, 255]
    return o

def hue(a, deg):
    a = a.copy(); px = a[:, :, :3].reshape(-1, 3) / 255.0
    hsv = np.array([colorsys.rgb_to_hsv(*p) for p in px]); hsv[:, 0] = (hsv[:, 0] + deg / 360.0) % 1.0
    a[:, :, :3] = (np.array([colorsys.hsv_to_rgb(*p) for p in hsv]).reshape(a.shape[0], a.shape[1], 3) * 255).astype(np.uint8)
    return a

def save(n, o): Image.fromarray(o).save(f'{out}/{n}.png'); return o

cube = load('cube')
save('cube_red', fit(cube, 13, 10))
save('cube_green', fit(hue(cube, 120), 13, 16))
save('cube_yellow', fit(hue(cube, 45), 13, 10))
# the tower: three of the cube, stacked and stretched, instead of PixelLab's own (a one-block-wide stack that cannot fill 30 x 31)
parts = [fit(cube, 30, 12), fit(hue(cube, 45), 28, 11), fit(hue(cube, 215), 26, 10)]
t = np.zeros((36, 32, 4), np.uint8); bottom = 36
for p in parts:
    h, w = p.shape[:2]; x = (32 - w) // 2; y0 = bottom - h
    sub = t[y0:bottom, x:x + w]; sub[:] = np.where(p[:, :, 3:] > 0, p, sub)
    bottom = y0 + 2  # the next block overlaps the outline row
ys = np.where(t[:, :, 3].any(1))[0]; save('tower', t[ys.min():])
pit = load('ball_pit')  # balls region of the pit (top face), used as a tile along the top of the pit
tile = pit[26:37, 50:74].copy(); tile[:, :, 3] = 255
Image.fromarray(tile).save(f'{out}/balls_raw.png')
b = np.array(Image.open(f'{out}/balls_raw.png').convert('RGBA'))
q = np.array(Image.fromarray(b[:, :, :3]).quantize(16, method=Image.MEDIANCUT, dither=Image.NONE).convert('RGB'))
b[:, :, :3] = q; Image.fromarray(b).save(f'{out}/balls.png'); import os; os.remove(f'{out}/balls_raw.png')
save('slide', fit(clean_strays(load('slide')), 100, 38))
save('monkey_bars', fit(clean_strays(load('monkey_bars')), 127, 37))

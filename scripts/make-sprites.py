#!/usr/bin/env python3
"""Cut AI-generated prop sheets (flat-colour background) into game-ready chunky sprites.
usage: make-sprites.py sheet.png outdir name:height_px[xwidth_px] [name:height_px[xwidth_px] ...]   (names in left-to-right order)
Steps: background mask -> connected components (left to right) -> box-downscale to the target height ->
16-colour palette -> 1px black outline -> PNG per sprite + sheet.png preview."""
import os, sys, numpy as np
from PIL import Image, ImageEnhance
from scipy import ndimage as ndi
src, out, *specs = sys.argv[1:]
a = np.array(Image.open(src).convert('RGB')).astype(int)
bg = np.median(np.concatenate([a[:20].reshape(-1,3), a[-20:].reshape(-1,3)]), axis=0)
d = np.abs(a - bg).sum(2)
fg = d > 70
fg = ndi.binary_opening(fg, iterations=1)
fg = ndi.binary_closing(fg, iterations=2)
import os
if not os.environ.get("NOFILL"): fg = ndi.binary_fill_holes(fg)
lab, n = ndi.label(ndi.binary_dilation(fg, iterations=10)); lab = lab * fg
objs = [(k, s) for k, s in enumerate(ndi.find_objects(lab), 1) if s is not None and (lab[s] == k).sum() > 1500]
objs.sort(key=lambda t: t[1][1].start)
print('found', len(objs), [(s[1].start, s[0].start, s[1].stop, s[0].stop) for _, s in objs])
res = []
for (k, s), spec in zip(objs, specs):
    nm, th = spec.split(':'); tw_fixed = None
    if 'x' in th: th, tw_fixed = (int(v) for v in th.split('x'))
    else: th = int(th)
    sub = lab[s] == k; rgb = a[s].astype(np.uint8); h, w = sub.shape
    tw = tw_fixed or max(1, round(w * th / h))
    al = np.array(Image.fromarray((sub * 255).astype(np.uint8)).resize((tw, th), Image.BOX)) > 127
    c = np.array(ImageEnhance.Contrast(ImageEnhance.Color(Image.fromarray(rgb).resize((tw, th), Image.BOX)).enhance(float(os.environ.get("SAT","1.5")))).enhance(1.2))
    arr = np.zeros((th + 2, tw + 2, 4), np.uint8); arr[1:-1, 1:-1, :3] = c; arr[1:-1, 1:-1, 3] = al * 255
    q = np.array(Image.fromarray(arr[:, :, :3]).quantize(16, method=Image.MEDIANCUT, dither=Image.NONE).convert('RGB'))
    m = arr[:, :, 3] > 0
    ol = ndi.binary_dilation(m, structure=np.ones((3, 3))) & ~m
    o = np.zeros_like(arr); o[m, :3] = q[m]; o[m, 3] = 255; o[ol] = [0, 0, 0, 255]
    Image.fromarray(o).save(f'{out}/{nm}.png'); res.append(o)
W = sum(r.shape[1] for r in res) + 10 * (len(res) + 1); H = max(r.shape[0] for r in res) + 20
sh = np.full((H, W, 4), (120, 190, 255, 255), np.uint8); x = 10
for r in res:
    y = H - 10 - r.shape[0]; sub = sh[y:y + r.shape[0], x:x + r.shape[1]]
    sub[:] = np.where(r[:, :, 3:] > 0, r, sub); x += r.shape[1] + 10
Image.fromarray(sh).resize((W * 6, H * 6), Image.NEAREST).save(f'{out}/sheet.png')

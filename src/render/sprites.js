import { STREET_SPRITES } from './street-sprites.js';

// Which art the sprite-enabled stages use: 'mj' (Midjourney, default), 'pl' (PixelLab) or 'old' (the hand-coded
// drawings). Switch with ?art=old|mj|pl in the address bar (any host; it is only a look, never gameplay).
export function artSet() {
  const q = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('art') : null;
  return q === 'old' || q === 'pl' || q === 'mj' ? q : 'mj';
}

// Draw sprite `name` bottom-centred on (cx, baseY) in game pixels. `fade` (0..1) washes it toward `sky`.
export function blitSprite(g, name, cx, baseY, { fade = 0, sky = [150, 200, 255] } = {}) {
  const sp = STREET_SPRITES[artSet()]?.[name];
  if (!sp) return false;
  const w = sp.rows[0].length;
  const left = cx - (w >> 1);
  const top = baseY - sp.rows.length + 1;
  const cols = {};
  for (const k of Object.keys(sp.pal)) cols[k] = fade ? sp.pal[k].map((v, i) => Math.round(v + (sky[i] - v) * fade)) : sp.pal[k];
  for (let y = 0; y < sp.rows.length; y++) {
    const row = sp.rows[y];
    for (let x = 0; x < w; x++) if (row[x] !== '.') g.pset(left + x, top + y, cols[row[x]]);
  }
  return true;
}

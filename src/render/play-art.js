// Stage 4 playground obstacle art (AI-art pilot, see design/stage4-sprites). 'mj' (Midjourney sprites, default), 'pl' (PixelLab) or
// 'old' (the original hand-drawn art). Switch with ?art=old|mj|pl in the address bar; it is only a look, never gameplay.
export function playArt() {
  const q = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('art') : null;
  return q === 'old' || q === 'pl' ? q : 'mj';
}

// Draw sprite `name` bottom-centred on (cx, baseY) in game pixels. `fade` (0..1) washes it toward `sky`.
export function blitPlay(g, name, cx, baseY, { fade = 0, sky = [110, 180, 255] } = {}, table) {
  const sp = table[playArt()]?.[name];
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

// Keyboard helpers (Mac / desktop play). Pure, so they can be tested without a browser.

// Direction keys: arrows and WASD mean the same thing.
export const DIR_KEYS = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
};

// Moves the highlight on the stage list. The list is one column up to 7 stages and
// two columns (filled row by row) from 8. Locked stages are skipped (clamped to the
// unlocked ones). Returns the new index.
export function moveStageSel(sel, dir, n, unlocked) {
  const max = Math.max(0, Math.min(n, unlocked) - 1);
  const two = n > 7;
  let next = sel;
  if (dir === 'up') next = sel - (two ? 2 : 1);
  else if (dir === 'down') next = sel + (two ? 2 : 1);
  else if (two && dir === 'left') next = sel % 2 ? sel - 1 : sel;
  else if (two && dir === 'right') next = sel % 2 ? sel : sel + 1;
  else if (dir === 'left') next = sel - 1;
  else if (dir === 'right') next = sel + 1;
  return next < 0 || next > max ? Math.min(Math.max(sel, 0), max) : next;
}

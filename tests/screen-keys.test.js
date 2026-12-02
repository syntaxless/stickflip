import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { DIR_KEYS, moveStageSel } from '../src/keys.js';

// Runs main.js's screenKey against fake screens (the keyboard handler for the end-of-run screens).
const src = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
const body = src.match(/function screenKey\(e\) \{[\s\S]*?\n\}\n/)[0];

function press(screen, code) {
  const ctx = {
    screen,
    INITIALS: 3,
    pressed: 0,
    press() { this.pressed++; },
    cycleLetter() {},
    submitInitials() {},
    DIR_KEYS,
    moveStageSel,
    picked: null,
    pickStage(i) { ctx.picked = i; },
  };
  vm.createContext(ctx);
  vm.runInContext(`${body}; globalThis.run = (e) => screenKey(e);`, ctx);
  ctx.run({ code, preventDefault() {} });
  return ctx;
}

test('letter keys on the stage select screen do not throw (Mac keyboard crash)', () => {
  const screen = { type: 'select', stages: [], unlocked: 2, back: false, t: 1 };
  for (const code of ['KeyA', 'Space', 'Enter', 'Backspace', 'ArrowUp', 'ArrowRight']) {
    assert.doesNotThrow(() => press(screen, code), code);
  }
});

test('Escape closes the stage list only when there is a back button', () => {
  assert.equal(press({ type: 'select', back: true, t: 1 }, 'Escape').screen, null);
  assert.notEqual(press({ type: 'select', back: false, t: 1 }, 'Escape').screen, null);
});

test('letters still type on the initials entry screen', () => {
  const screen = { type: 'entry', letters: ['A', 'A', 'A'], pos: 0 };
  const ctx = press(screen, 'KeyZ');
  assert.equal(ctx.screen.letters[0], 'Z');
  assert.equal(ctx.screen.pos, 1);
});

test('stage list: arrows move the highlight, Enter picks it', () => {
  const screen = { type: 'select', stages: new Array(11).fill({}), unlocked: 11, back: false, t: 1, sel: 0 };
  let ctx = press(screen, 'ArrowRight');
  assert.equal(ctx.screen.sel, 1);
  ctx = press(screen, 'KeyS');
  assert.equal(ctx.screen.sel, 3);
  ctx = press(screen, 'Enter');
  assert.equal(ctx.picked, 3);
});

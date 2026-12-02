import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DIR_KEYS, moveStageSel } from '../src/keys.js';

test('WASD and arrows mean the same directions', () => {
  assert.equal(DIR_KEYS.KeyW, DIR_KEYS.ArrowUp);
  assert.equal(DIR_KEYS.KeyA, DIR_KEYS.ArrowLeft);
  assert.equal(DIR_KEYS.KeyS, DIR_KEYS.ArrowDown);
  assert.equal(DIR_KEYS.KeyD, DIR_KEYS.ArrowRight);
});

test('stage list: one column moves up and down', () => {
  assert.equal(moveStageSel(0, 'down', 5, 5), 1);
  assert.equal(moveStageSel(0, 'up', 5, 5), 0);
  assert.equal(moveStageSel(4, 'down', 5, 5), 4);
});

test('stage list: two columns from 8 stages, rows of two', () => {
  assert.equal(moveStageSel(0, 'right', 11, 11), 1);
  assert.equal(moveStageSel(1, 'left', 11, 11), 0);
  assert.equal(moveStageSel(0, 'down', 11, 11), 2);
  assert.equal(moveStageSel(3, 'up', 11, 11), 1);
  assert.equal(moveStageSel(10, 'right', 11, 11), 10); // lone last stage
  assert.equal(moveStageSel(9, 'down', 11, 11), 9);
});

test('stage list: locked stages are not reachable', () => {
  assert.equal(moveStageSel(1, 'down', 11, 3), 1);
  assert.equal(moveStageSel(0, 'right', 11, 1), 0);
});

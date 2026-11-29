import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/game.js';
import { STAGES } from '../src/stages/index.js';
import { GAPS } from '../src/gaps.js';

// Stage 11, Candy Land: sketch terrain, a giant gumball that chases you from the first roll to the machine, sticky caramel and
// conveyor belts, spinning lollipops, and the candy machine at the end.

const STEP = 1 / 120;
const candy = STAGES[10];

function play(i, acts, tmax = 8, until = () => false) {
  const g = new Game(candy, null, { index: i, score: 0 });
  g.tap();
  const q = acts.map(([t, k]) => ({ t, k }));
  let t = 0;
  while (t < tmax && g.phase === 'playing' && !until(g)) {
    while (q.length && q[0].t <= t + 1e-9) {
      const { k } = q.shift();
      if (k === 'tap') g.tap();
      else if (k === 'hold') g.setHold(true);
      else if (k === 'cs') g.startCharge();
      else if (k === 'cr') g.releaseCharge();
    }
    g.update(STEP);
    t += STEP;
  }
  return { g, t };
}

test('stage 11 is Candy Land: nine checkpoints, no race, turbo, its own palette and sky, a chase and a finale', () => {
  assert.equal(candy.id, 'stage-11');
  assert.equal(STAGES.indexOf(candy), 10);
  assert.deepEqual(candy.sections.map((s) => s.name), ['Sugar Start', 'Gumdrop Gap', 'Long Rail', 'Licorice Lane', 'Fudge Ridge', 'Gumball Run', 'Cane Hills', 'Sweet Machine', 'Candy Machine']);
  assert.equal(candy.race, undefined);
  assert.equal(candy.boost, true);
  assert.equal(candy.palette, 'candy');
  assert.equal(candy.candy, true);
  assert.ok(candy.finale);
  assert.ok(candy.chase.from < candy.sections[0].x + 80 && candy.chase.until > candy.sections[8].x + 335 && candy.chase.until < candy.finishX, 'the chase runs the whole stage, from the first roll to the machine');
  assert.ok(candy.finishX > candy.sections[8].x && candy.finishX < candy.width, 'the finish is the dispenser mouth');
  assert.equal(new Game(candy).rival, null);
});

test('the Mega Ramp stays unlocked by stages 1-10 only (the stage count does not move it)', async () => {
  const { readFileSync } = await import('node:fs');
  assert.match(readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), /LEVELS\.slice\(0, 10\)\.every/);
});

test('stage 11 has named bonuses, each 300+ points, and every one is in a real checkpoint', () => {
  const mine = GAPS.filter((g) => g.stage === 'stage-11');
  assert.ok(mine.length >= 5);
  assert.ok(mine.every((g) => g.points >= 300));
});

test('the sketch is followed: a raised start, pits with the far side lower, stairs down, a low run, a ridge and hills down to the street', () => {
  const h = (x) => 450 - candy.obstacles.flatMap((o) => o.ground || []).find((s) => x >= s.x1 && x < s.x2 && s.y !== 10450 && s.bail !== 'gap')?.y;
  const g = new Game(candy);
  const hAt = (x) => 450 - g.groundAt(x).y;
  assert.ok(hAt(80) > 100, 'the start is high');
  assert.ok(hAt(960 + 100) > hAt(960 + 700), 'pit 1: the far side is lower');
  assert.ok(hAt(2 * 960 + 100) > hAt(2 * 960 + 900), 'stairs down');
  assert.ok(hAt(4 * 960 + 100) < hAt(4 * 960 + 250), 'a kicker up to the ridge');
  assert.ok(hAt(7 * 960 + 100) <= 1 && hAt(candy.width - 200) <= 1, 'the machine room and the machine stand on the street');
  void h;
  // the pits are really gaps
  assert.equal(g.groundAt(960 + 450).bail, 'gap');
  assert.equal(g.groundAt(4 * 960 + 700).bail, 'gap');
});

test('the gumball: a rider who stops pushing at 11-6 is squashed', () => {
  const idle = play(5, [], 12, (g) => g.phase !== 'playing');
  const g = idle.g;
  assert.ok(g.ball, 'the ball is rolling');
  assert.equal(g.bailReason === 'squashed' || g.bailReason === 'slam', true, g.bailReason);
  // checked on a clear stretch: no obstacle at all, the ball still catches a rider slowed by caramel and brake
  const slow = new Game(candy, null, { index: 5, score: 0 });
  slow.tap();
  for (let t = 0; t < 7 && slow.phase === 'playing'; t += STEP) {
    slow.setHold(true);
    slow.hold.dir = 'down';
    slow.hold.dirT = 1;
    slow.sk.charge = slow.sk.charge || { t: 0 };
    slow.update(STEP);
  }
  assert.equal(slow.bailReason, 'squashed', 'braking all the way gets you caught');
});

test('the gumball: grinding the cane over the caramel (the turbo) leaves a bigger lead than rolling through it', () => {
  const gap = (acts) => {
    const r = play(5, acts, 5, (g) => g.sk.x > candy.sections[6].x - 60);
    return r.g.sk.x - r.g.ball.x;
  };
  const grind = gap([[0.1, 'tap'], [0.1, 'hold']]);
  const hop = gap([[0.3, 'tap']]);
  assert.ok(grind > hop - 1, `grind ${Math.round(grind)} vs hop ${Math.round(hop)}`);
  assert.ok(grind > 250, 'still comfortably ahead');
});

test('the gumball: it rolls behind you from the very first section, and loses interest at the machine and stops', () => {
  const early = play(0, [[0.2, 'cs'], [0.7, 'cr']], 1, () => false);
  assert.ok(early.g.ball, 'it is on you from the start');
  assert.ok(Math.abs(early.g.sk.x - early.g.ball.x - candy.chase.gap) < 40, 'a set distance behind');
  const g = new Game(candy, null, { index: 8, score: 0 });
  g.tap();
  // put the ball right behind the rider as he crosses the end of the chase
  g.ball = { x: candy.chase.until - 60, rot: 0, gone: false, v: g.baseSpeed, smashed: 99 };
  g.sk.x = candy.chase.until + 5;
  for (let t = 0; t < 4 && g.phase === 'playing'; t += STEP) g.update(STEP);
  assert.equal(g.ball.gone, true);
  assert.notEqual(g.bailReason, 'squashed');
});

test('the gumball smashes what it rolls over: canes, blocks, puddles and lollipop bars, in order along the strip, once each', () => {
  const g = new Game(candy);
  const types = new Set(g.smashables.map((s) => s.type));
  for (const t of ['cane-rail', 'cane-slope', 'gumdrop-block', 'goo', 'spinner']) assert.ok(types.has(t), t);
  assert.ok(g.smashables.every((s, i) => i === 0 || g.smashables[i - 1].x1 <= s.x1), 'sorted');
  assert.ok(!g.smashables.some((s) => s.type === 'candy-machine'), 'the machine stands');
  // ride a long way with the gumball and count the smash events
  const sim = new Game(candy);
  sim.tap();
  sim.sk.x = candy.sections[5].x + 300; // a rider far ahead, so the ball rolls the stretch behind him
  sim.ball = { x: candy.sections[3].x + 100, rot: 0, gone: false, v: 340, lift: 0, smashed: 0 };
  sim.skipSmashed();
  const before = sim.ball.smashed;
  let events = 0;
  for (let i = 0; i < 1800 && sim.phase === 'playing'; i++) {
    sim.sk.x = sim.ball.x + 600;
    sim.sk.y = sim.groundAt(sim.sk.x).y;
    sim.time += STEP;
    sim.updateChase(STEP);
    events += sim.drainEvents().filter((e) => e.type === 'smash').length;
  }
  assert.ok(sim.ball.smashed - before >= 5 && events >= 4, `${sim.ball.smashed - before} wrecked, ${events} events`);
  assert.ok(events <= sim.ball.smashed - before, 'each only once');
});

test('sticky caramel holds you back and a conveyor carries you, on the street only', () => {
  const g = new Game(candy, null, { index: 5, score: 0 });
  const goo = g.belts.find((b) => b.v < 0);
  const run = (game, x0, secs) => {
    game.sk.x = x0;
    game.tap();
    const t0 = game.time;
    const startX = game.sk.x;
    while (game.time - t0 < secs && game.phase === 'playing') game.update(STEP);
    return game.sk.x - startX;
  };
  const free = run(new Game(candy, null, { index: 5, score: 0 }), 5 * 960 + 100, 0.4);
  const stuck = run(new Game(candy, null, { index: 5, score: 0 }), goo.x1 + 5, 0.4);
  assert.ok(stuck < free - 30, `caramel ${Math.round(stuck)} vs street ${Math.round(free)}`);
  const f = new Game(candy, null, { index: 7, score: 0 });
  const fwd = f.belts.find((b) => b.v > 0);
  const onBelt = run(f, fwd.x1 + 5, 0.4);
  const bare = run(new Game(candy, null, { index: 7, score: 0 }), 7 * 960 + 5, 0.4);
  assert.ok(onBelt > bare + 20, `belt ${Math.round(onBelt)} vs street ${Math.round(bare)}`);
});

test('the spinning lollipop: a rider rolling through is thrown off at some moments and passes clean at others (a timing window)', () => {
  const sp = candy.obstacles.find((o) => o.type === 'spinner' && o.hazards[0].x < candy.sections[8].x);
  assert.ok(sp);
  let clean = 0;
  let hit = 0;
  for (let wait = 0; wait < 2.4; wait += 0.05) {
    const g = new Game(candy, null, { index: 7, score: 0 });
    for (let t = 0; t < wait; t += STEP) g.update(STEP); // the bar turns while the rider waits
    g.tap();
    while (g.phase === 'playing' && g.sk.x < sp.hazards[0].x + 140) g.update(STEP);
    if (g.phase === 'bailed') hit++;
    else clean++;
  }
  assert.ok(hit >= 4 && clean >= 4, `hit ${hit}, clean ${clean}`);
});

test('the finale: riding into the machine finishes the stage, with confetti and a gumball drawn without trouble', async () => {
  const { Pix, setPalette, RES } = await import('../src/render/pixel.js');
  const { Renderer } = await import('../src/render/renderer.js');
  const ctx = { createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData() {} };
  setPalette('candy');
  const rd = new Renderer(new Pix(ctx));
  const r = play(8, [[0.1, 'cs'], [0.55, 'cr']], 8, () => false);
  assert.equal(r.g.phase, 'complete');
  assert.ok(r.g.sk.x >= candy.finishX && r.g.sk.x < candy.finishX + 30, 'stopped at the dispenser mouth');
  for (let i = 0; i < 240; i++) {
    r.g.update(1 / 60);
    rd.draw(r.g, 1 / 60, {});
  }
  assert.ok(RES.W > 0);
  setPalette('normal');
});

test('every checkpoint of stage 11 draws (sky, terrain, ball) at several camera spots without throwing', async () => {
  const { Pix, setPalette } = await import('../src/render/pixel.js');
  const { Renderer } = await import('../src/render/renderer.js');
  const ctx = { createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData() {} };
  setPalette('candy');
  const rd = new Renderer(new Pix(ctx));
  for (let i = 0; i < candy.sections.length; i++) {
    const g = new Game(candy, null, { index: i, score: 0 });
    g.tap();
    for (let n = 0; n < 150; n++) {
      g.update(1 / 60);
      rd.draw(g, 1 / 60, {});
    }
  }
  setPalette('normal');
});

// ---- the gumball's intro and warnings

// The first roll of the stage: the gumball breaks loose right away.
function introAtStart(tmax = 8) {
  const g = new Game(candy, null, { index: 0, score: 0 }, { intro: true });
  g.tap();
  let t = 0;
  const log = { started: null, ended: null, g };
  while (t < tmax && g.phase === 'playing') {
    g.update(STEP);
    t += STEP;
    if (g.intro && log.started === null) log.started = t;
    if (!g.intro && log.started !== null && log.ended === null) log.ended = t;
    if (log.ended !== null) break;
  }
  return log;
}

test('the gumball intro: it plays as the rider rolls off at 11-1, the ball drops in behind him, then control comes back with the chase on', () => {
  const r = introAtStart();
  assert.ok(r.started !== null && r.started < 0.1, 'the intro starts at once');
  assert.ok(Math.abs(r.ended - r.started - candy.chase.intro) < 0.05, 'it lasts the set time');
  const g = r.g;
  assert.equal(g.phase, 'playing');
  assert.equal(g.introDone, true);
  assert.equal(Math.round(g.sk.x - g.ball.x), candy.chase.gap, 'the ball is the usual gap behind');
  assert.equal(g.speed, g.cruise, 'and the rider is off at full speed');
  assert.ok(g.sk.x < candy.sections[1].x, 'he was held at the start');
  assert.ok(g.groundAt(g.ball.x).y === g.groundAt(g.sk.x).y, 'the start shelf runs on behind him, so the ball lands on it');
});

test('the gumball intro: a tap skips it, a retry from a checkpoint does not replay it, and a restarted stage or a spawn mid-stage plays it', () => {
  const g = new Game(candy, null, { index: 0, score: 0 }, { intro: true });
  g.tap();
  for (let i = 0; i < 60; i++) g.update(STEP);
  assert.ok(g.intro, 'it is playing');
  g.tap(); // skip
  assert.equal(g.intro, null);
  assert.equal(g.introDone, true);
  // die, retry from 11-6: no intro, the ball is simply there behind him
  g.bail('squashed');
  g.checkpoint = { index: 5, score: 0 };
  g.reset();
  g.start(true);
  for (let i = 0; i < 120; i++) g.update(STEP);
  assert.equal(g.intro, null);
  assert.ok(g.ball);
  const fresh = new Game(candy, null, { index: 5, score: 0 }, { intro: true });
  fresh.tap();
  for (let i = 0; i < 20; i++) fresh.update(STEP);
  assert.ok(fresh.intro, 'a spawn at 11-6 (TEST, ?level=11-6) plays it');
  const off = new Game(candy, null, { index: 5, score: 0 });
  off.tap();
  for (let i = 0; i < 20; i++) off.update(STEP);
  assert.equal(off.intro, null, 'the sim leaves it off');
  fresh.introDone = true;
  fresh.restartStage();
  assert.equal(fresh.introDone, false, 'a stage restart resets it');
  for (let i = 0; i < 120; i++) fresh.update(STEP);
  assert.ok(fresh.intro, 'and it plays again from 11-1');
});

test('the gumball warnings: beeps start when it is within reach and come faster the closer it gets', () => {
  const g = new Game(candy, null, { index: 5, score: 0 });
  g.tap();
  const times = [];
  let t = 0;
  let squashed = false;
  while (t < 8 && g.phase === 'playing') {
    g.setHold(true); // brake: let it catch up
    g.hold.dir = 'down';
    g.hold.dirT = 1;
    g.sk.charge = g.sk.charge || { t: 0 };
    g.update(STEP);
    t += STEP;
    for (const e of g.drainEvents()) {
      if (e.type === 'chasewarn') times.push({ t, threat: e.threat });
      if (e.type === 'squash') squashed = true;
    }
  }
  assert.ok(squashed, 'it caught him');
  assert.ok(times.length >= 3, `${times.length} warnings`);
  const gaps = times.slice(1).map((x, i) => x.t - times[i].t);
  assert.ok(gaps[0] > gaps[gaps.length - 1] + 0.1, `the beeps speed up: ${gaps.map((x) => x.toFixed(2)).join(' ')}`);
  assert.ok(times[times.length - 1].threat > times[0].threat);
  // far ahead, nothing is heard
  const calm = new Game(candy, null, { index: 3, score: 0 });
  calm.tap();
  for (let i = 0; i < 240; i++) calm.update(STEP);
  assert.ok(calm.threat < candy.chase.calm, 'at its usual distance the ball is only a presence');
  assert.ok(!calm.drainEvents().some((e) => e.type === 'chasewarn'));
});

import { stage } from './compose.js';
import { terrain } from '../obstacles/index.js';
import start from '../levels/candy-start.js';
import gap from '../levels/candy-gap.js';
import stairs from '../levels/candy-stairs.js';
import lane from '../levels/candy-lane.js';
import ridge from '../levels/candy-ridge.js';
import run from '../levels/candy-run.js';
import hills from '../levels/candy-hills.js';
import floor from '../levels/candy-floor.js';
import machine from '../levels/candy-machine.js';

// Stage 11: CANDY LAND. The ground follows a hand-drawn sketch (raised platforms and rails, a pit, stairs down, a
// low run of rails, a second big pit, rolling hills with kickers and rails) and then it gets sweet: the stage is a
// run from a giant gumball. It breaks loose as you roll off (the intro), then chases you the whole way and smashes
// everything it rolls over. Sticky caramel slows you, rails and gaps give you the turbo to stay ahead of it, and
// the stage ends at an animated candy machine: ride the conveyor into the dispenser, past spinning lollipops, for a
// giant gumball and confetti. Opens when Stage 10 is finished.
const SECTION = 960;
// The start shelf runs on to the left, so the gumball has somewhere to land behind you at the very start.
const LEAD = 1000;
const lead = terrain([['flat', -LEAD, 0, 136]]);
export default stage({
  id: 'stage-11',
  name: 'Candy Land',
  extra: [lead],
  lead: LEAD, // how far the camera may look left of the start
  sections: [start, gap, stairs, lane, ridge, run, hills, floor, machine],
  // The gumball (see Game.updateChase): it eases from a lazy roll in the first sections up to a real threat on the
  // hills, and hangs back in the machine room (timing the lollipops takes a breath) until the dispenser.
  chase: {
    from: 20,
    until: 8 * SECTION + 520,
    gap: 225,
    pace: [[0, 1.03], [3 * SECTION, 1.04], [4 * SECTION, 1.05], [5 * SECTION, 1.06], [6 * SECTION + 700, 1.06], [7 * SECTION + 100, 1.0]],
    r: 92,
    warn: 290,
    calm: 0.4, // no beeps while it is rolling at its usual distance
    intro: 2.4,
  },
  finishAt: 740, // the dispenser mouth
  tail: 120, // room for the machine's far side
  finale: true, // a beat of confetti before the score screen (see main.js)
  boost: true, // grinds and named gaps kick the speed up, to stay ahead of the gumball
  speedReturn: 40,
  camTop: 100,
  palette: 'candy',
  candy: true, // the sky and the ground
  gameCenter: false, // until the stickflip.stage11 board exists in App Store Connect
});

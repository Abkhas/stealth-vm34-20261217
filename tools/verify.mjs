// Sums the campaign data and runs the patience bot over all 448
// levels, so every number on the cover is measured, not claimed.
// Run: node tools/verify.mjs
import { TOTALS } from '../game/campaign-yards.js';
import { SIGNALMAN_KINDS } from '../game/signalmen-and-timers.js';
import { verifyAll } from '../game/bot-verifies-every-level.js';
import { recoveryCurve } from '../game/suspicion-and-cooling.js';

const bot = verifyAll();
console.log(JSON.stringify({
  ...TOTALS,
  signalmanKinds: SIGNALMAN_KINDS.length,
  bot,
  recovery: recoveryCurve(),
}, null, 2));
if (bot.unseen !== bot.levels) {
  console.error('bot failed a level');
  process.exit(1);
}

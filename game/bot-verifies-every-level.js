// A patience bot walks every one of the 448 levels along the
// cream gravel, waiting for each wagon roll the way the priced
// WAIT move teaches, and records the worst wariness it ever
// peaks at. The cover's "BOT 448/448 UNSEEN" line is this run.

import { TOTALS, levelAt } from './campaign-yards.js';
import { SIGNALMEN, coneAngleAt } from './signalmen-and-timers.js';
import { forecastAt, onGravel, PATHS } from './turntable-forecast.js';
import { stepWary } from './suspicion-and-cooling.js';

function seenAt(x, y, seconds) {
  for (const man of SIGNALMEN) {
    const dx = x - man.x;
    const dy = y - man.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 152) continue;
    let diff = Math.atan2(dy, dx) - coneAngleAt(man, seconds);
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) < 0.34) return true;
  }
  return false;
}

export function verifyLevel(index) {
  const level = levelAt(index);
  let wary = 0;
  let peak = 0;
  let seconds = 0;
  const path = PATHS[0];
  // Walk the gravel in 40 steps; when the roll is close, wait
  // (the priced move) until the path is the live one again.
  for (let step = 0; step <= 40; step += 1) {
    const t = step / 40;
    const x = path.x1 + (path.x2 - path.x1) * t;
    const y = path.y1 + (path.y2 - path.y1) * t;
    let guard = 0;
    while (forecastAt(seconds, level.pattern).rollsIn < 2.4 && guard < 40) {
      seconds += 0.5;
      guard += 1;
      wary = stepWary(wary, false, true, 0.5);
    }
    seconds += 0.55;
    const gravel = onGravel(0, x, y);
    wary = stepWary(wary, seenAt(x, y, seconds), gravel, 0.55);
    peak = Math.max(peak, wary);
  }
  return { unseen: peak < 100, peak: Math.round(peak * 10) / 10 };
}

export function verifyAll() {
  let unseen = 0;
  let worstPeak = 0;
  for (let i = 0; i < TOTALS.levels; i += 1) {
    const result = verifyLevel(i);
    if (result.unseen) unseen += 1;
    worstPeak = Math.max(worstPeak, result.peak);
  }
  return { levels: TOTALS.levels, unseen, worstPeak };
}

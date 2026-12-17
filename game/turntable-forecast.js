// The second clock: a loose wagon rolls across the yard on a
// fixed period and the cream gravel path — the only ground the
// signalmen never watch, because it is their own walking path —
// shifts to the next track. The forecast is printed three ways
// on the cover: a red pill in the scene, a dashed navy ghost of
// the next path, and the rail panel with big seconds. All three
// read from this one function, so they cannot disagree.

export const ROLL_PERIOD = 12;
export const CROSS_SECONDS = 2.4;

export function forecastAt(seconds, pattern) {
  const period = pattern ? pattern.rollEvery : ROLL_PERIOD;
  const phase = ((seconds % period) + period) % period;
  const rollsIn = Math.max(0, period - phase);
  const pathIndex = Math.floor(seconds / period) % 2;
  return {
    rollsIn: Math.round(rollsIn * 10) / 10,
    pathIndex,
    nextPathIndex: 1 - pathIndex,
    crossSeconds: CROSS_SECONDS,
    maraTurnsIn: 4.6,
    beppoWakesIn: 0.8,
  };
}

// The two gravel paths as diagonal bands across the playfield.
// Band 0 runs bottom-left to top-right (the cover); band 1 is
// the ghost, offset fully off band 0 so the two never merge.
export const PATHS = [
  { x1: 70, y1: 470, x2: 640, y2: 130, width: 84, name: 'Gantry path' },
  { x1: 40, y1: 565, x2: 610, y2: 225, width: 84, name: 'Lamp path' },
];

export function distanceToPath(path, x, y) {
  const dx = path.x2 - path.x1;
  const dy = path.y2 - path.y1;
  const len2 = dx * dx + dy * dy;
  let t = ((x - path.x1) * dx + (y - path.y1) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const px = path.x1 + t * dx;
  const py = path.y1 + t * dy;
  return Math.hypot(x - px, y - py);
}

export function onGravel(pathIndex, x, y) {
  return distanceToPath(PATHS[pathIndex], x, y) <= PATHS[pathIndex].width / 2;
}

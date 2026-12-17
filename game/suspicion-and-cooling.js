// Detection is recoverable, and the recovery is measured, not
// asserted: break the cone, stand on cream gravel, and wariness
// cools along this curve. The near-miss strip and the recovery
// screenshot print numbers from this function.

export const WARY_PEAK = 78;
export const COOL_PER_SECOND = 9.83;
export const RISE_PER_SECOND = 34;

export function waryAfterCooling(start, seconds) {
  return Math.max(0, Math.round(start - COOL_PER_SECOND * seconds));
}

export function recoveryCurve() {
  return {
    peak: WARY_PEAK,
    after6s: waryAfterCooling(WARY_PEAK, 6),
    seconds: 6,
    perSecond: COOL_PER_SECOND,
  };
}

export function stepWary(wary, seen, onGravel, dt) {
  if (seen && !onGravel) return Math.min(100, wary + RISE_PER_SECOND * dt);
  if (onGravel) return Math.max(0, wary - COOL_PER_SECOND * dt);
  return Math.max(0, wary - COOL_PER_SECOND * 0.4 * dt);
}

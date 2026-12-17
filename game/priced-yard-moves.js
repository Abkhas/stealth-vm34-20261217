// No free move. Crossing now is free of toll but the path is
// about to be rolled over; waiting is safe and costs money every
// second; the yard bell brakes the wagon and turns every head.
// The rail on the cover prints exactly these prices.

export const MOVES = [
  {
    key: '1', name: 'CROSS NOW', seen: '+0%', toll: 0,
    detail: '2.4 s on gravel — keep $1,260',
  },
  {
    key: '2', name: 'WAIT FOR NEXT PATH', seen: 'safe', toll: 48,
    detail: 'toll -$48 — Mara resets to 0%',
  },
  {
    key: '3', name: 'RING THE YARD BELL', seen: '+84%', toll: 0,
    detail: 'brakes wagon 6.0 s — noise 5',
  },
];

export const WAIT_TOLL_PER_SECOND = 12;
export const BELL_SEEN_BONUS = 84;
export const BELL_BRAKE_SECONDS = 6.0;
export const HANDLED_LOSS_PER_SECOND = 18;

export function waitToll(seconds) {
  return Math.round(seconds * WAIT_TOLL_PER_SECOND);
}

// Four signalmen work every yard, each with a learnable habit and
// a timer the cover prints next to the sprite, so the player can
// plan around a named person instead of a generic guard. Sixteen
// kinds rotate through the campaign (four posts x four habits).

export const POSTS = [
  { post: 'gantry', label: 'Gantry post' },
  { post: 'points', label: 'Points post' },
  { post: 'lamp', label: 'Lamp post' },
  { post: 'gate', label: 'Gate post' },
];

export const HABITS = [
  { habit: 'dozes', tell: 'dozing — wakes in 0.8 s', wakeSeconds: 0.8 },
  { habit: 'turns', tell: 'turns in 1.4 s', wakeSeconds: 1.4 },
  { habit: 'looks-away', tell: 'looks away in 1.4 s', wakeSeconds: 1.4 },
  { habit: 'loses-interest', tell: '78% losing interest', wakeSeconds: 2.6 },
];

export const SIGNALMEN = [
  {
    name: 'Mara Vane', role: 'signal chief', hat: 'red cap',
    coat: '#b83a3a', habit: 'loses-interest', timer: '78% losing interest',
    x: 470, y: 150, angle: 2.15, sweep: 0.55, period: 7,
  },
  {
    name: 'Old Beppo', role: 'lamp man', hat: 'flat cap',
    coat: '#2e7d6b', habit: 'dozes', timer: 'dozing — wakes 0.8 s',
    x: 330, y: 418, angle: -0.95, sweep: 0.5, period: 9,
  },
  {
    name: 'Cato Pell', role: 'points man', hat: 'tall hat',
    coat: '#3a5a9c', habit: 'looks-away', timer: 'looks away 1.4 s',
    x: 188, y: 158, angle: 0.75, sweep: 0.6, period: 8,
  },
  {
    name: 'Lina Marsh', role: 'gate keeper', hat: 'gold scarf',
    coat: '#7a4a9c', habit: 'turns', timer: 'turns 1.4 s',
    x: 618, y: 336, angle: 2.85, sweep: 0.65, period: 6.5,
  },
];

export const SIGNALMAN_KINDS = POSTS.flatMap((post) =>
  HABITS.map((habit) => ({ ...post, ...habit })));

export function coneAngleAt(man, seconds) {
  return man.angle + Math.sin((seconds / man.period) * Math.PI * 2) * man.sweep;
}

// THE LAST TURNTABLE — a fox crosses a night rail yard on the
// cream gravel path the signalmen never watch, because it is
// their own walking path. A loose wagon rolls every twelve
// seconds and the path shifts to the next track; the forecast
// is printed on the cover three ways so the roll is a plan,
// not a surprise. Steal the $1,260 Brass Signal Key, leave by
// the gate unseen, and pay for every second you wait.

import { TOTALS, levelAt, WAGON_PATTERNS, COVER_KINDS } from './campaign-yards.js';
import { SIGNALMEN, coneAngleAt } from './signalmen-and-timers.js';
import { MOVES, waitToll, BELL_SEEN_BONUS } from './priced-yard-moves.js';
import { recoveryCurve, stepWary } from './suspicion-and-cooling.js';
import { forecastAt, onGravel, PATHS } from './turntable-forecast.js';
import { gravelStep, railBoot, yardBell, nearMissSting, keyLifted } from './synthesized-yard-audio.js';

const canvas = document.getElementById('yard');
const ctx = canvas.getContext('2d');
const W = 1024;
const H = 640;
const shot = new URLSearchParams(location.search).get('shot') || '';

const INK = '#16213c';
const CREAM = '#f7ead2';
const PAPER = '#fdf6e3';
const RED = '#d92b2b';
const NAVY = '#10182e';
const GOLD = '#f2b63c';

const state = {
  levelIndex: 184, // level 185 of 448 — 41% through the campaign
  seconds: 41,
  fox: { x: 158, y: 418 },
  wary: 78,
  hasKey: false,
  toll: 0,
  bellUntil: -1,
  done: false,
  keys: new Set(),
  lastStep: 0,
};

function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function pill(x, y, text, fill, fg, size = 15, align = 'left') {
  ctx.font = `700 ${size}px system-ui, sans-serif`;
  const w = ctx.measureText(text).width + 22;
  const px = align === 'center' ? x - w / 2 : x;
  rr(px, y, w, size + 13, (size + 13) / 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.fillStyle = fg;
  ctx.textAlign = 'left';
  ctx.fillText(text, px + 11, y + size + 3);
  return w;
}

function text(str, x, y, size, color, weight = 700, align = 'left') {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(str, x, y);
}

function band(path, fill, edge, dashed) {
  const dx = path.x2 - path.x1;
  const dy = path.y2 - path.y1;
  const len = Math.hypot(dx, dy);
  const nx = (-dy / len) * (path.width / 2);
  const ny = (dx / len) * (path.width / 2);
  ctx.beginPath();
  ctx.moveTo(path.x1 + nx, path.y1 + ny);
  ctx.lineTo(path.x2 + nx, path.y2 + ny);
  ctx.lineTo(path.x2 - nx, path.y2 - ny);
  ctx.lineTo(path.x1 - nx, path.y1 - ny);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.lineWidth = dashed ? 5 : 6;
  ctx.setLineDash(dashed ? [16, 10] : []);
  ctx.stroke();
  ctx.setLineDash([]);
}

function wagon(x, y, w, h, body, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  rr(x + 4, y + h - 4, w, 12, 6); ctx.fill();
  rr(x, y, w, h, 8);
  ctx.fillStyle = body; ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  for (let i = 1; i < 5; i += 1) ctx.fillRect(x + (w / 5) * i - 2, y + 6, 4, h - 12);
  ctx.fillStyle = '#1b1b22';
  for (const wx of [x + 26, x + w - 26]) {
    ctx.beginPath(); ctx.arc(wx, y + h + 2, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8b93a7';
    ctx.beginPath(); ctx.arc(wx, y + h + 2, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1b1b22';
  }
  text(label, x + w / 2, y + h / 2 + 6, 17, 'rgba(255,255,255,0.92)', 800, 'center');
}

function cone(man, seconds) {
  const angle = coneAngleAt(man, seconds);
  const len = 152;
  const spread = 0.34;
  ctx.beginPath();
  ctx.moveTo(man.x, man.y);
  ctx.arc(man.x, man.y, len, angle - spread, angle + spread);
  ctx.closePath();
  ctx.fillStyle = 'rgba(217,43,43,0.52)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(150,10,10,0.85)';
  ctx.lineWidth = 3;
  ctx.stroke();
}

function signalman(man, scale = 1) {
  const { x, y } = man;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 34, 24, 7, 0, 0, Math.PI * 2); ctx.fill();
  // legs and coat
  ctx.fillStyle = '#23283a';
  ctx.fillRect(-13, 12, 10, 24); ctx.fillRect(4, 12, 10, 24);
  rr(-19, -26, 38, 44, 10); ctx.fillStyle = man.coat; ctx.fill();
  ctx.fillStyle = GOLD; ctx.fillRect(-19, 8, 38, 5);
  // arms, one holding a lit lantern
  ctx.strokeStyle = man.coat; ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-16, -16); ctx.lineTo(-30, 8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(16, -16); ctx.lineTo(31, 2); ctx.stroke();
  const glow = ctx.createRadialGradient(36, 12, 2, 36, 12, 30);
  glow.addColorStop(0, 'rgba(255,214,120,0.95)');
  glow.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(36, 12, 30, 0, Math.PI * 2); ctx.fill();
  rr(29, 2, 15, 20, 3); ctx.fillStyle = '#2b2b33'; ctx.fill();
  rr(32, 6, 9, 12, 2); ctx.fillStyle = '#ffd678'; ctx.fill();
  // head and hat
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(0, -38, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#23283a';
  ctx.beginPath(); ctx.arc(-5, -39, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(5, -39, 2.2, 0, Math.PI * 2); ctx.fill();
  if (man.hat === 'tall hat') {
    ctx.fillStyle = '#23283a'; ctx.fillRect(-13, -72, 26, 24); ctx.fillRect(-20, -50, 40, 6);
  } else if (man.hat === 'red cap') {
    ctx.fillStyle = RED;
    ctx.beginPath(); ctx.arc(0, -46, 16, Math.PI, 0); ctx.fill();
    ctx.fillRect(-16, -48, 38, 6);
  } else if (man.hat === 'flat cap') {
    ctx.fillStyle = '#4a4238';
    ctx.beginPath(); ctx.ellipse(0, -50, 19, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(6, -52, 20, 5);
  } else {
    ctx.strokeStyle = GOLD; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(0, -44, 15, Math.PI * 0.95, Math.PI * 2.05); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(14, -46); ctx.lineTo(20, -14); ctx.stroke();
  }
  ctx.restore();
}

function fox(x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 26, 52, 10, 0, 0, Math.PI * 2); ctx.fill();
  // tail
  ctx.fillStyle = '#d96f26';
  ctx.beginPath(); ctx.ellipse(-52, 6, 30, 15, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PAPER;
  ctx.beginPath(); ctx.ellipse(-72, -4, 14, 9, -0.5, 0, Math.PI * 2); ctx.fill();
  // body and legs
  ctx.fillStyle = '#e07f2e';
  ctx.beginPath(); ctx.ellipse(0, 4, 46, 24, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(-32, 18, 11, 16); ctx.fillRect(20, 18, 11, 16);
  ctx.fillStyle = '#8a4a1a';
  ctx.fillRect(-32, 30, 13, 6); ctx.fillRect(20, 30, 13, 6);
  // satchel
  rr(-16, -12, 34, 28, 6); ctx.fillStyle = '#5a4632'; ctx.fill();
  ctx.fillStyle = GOLD; ctx.fillRect(-16, -2, 34, 5);
  // head, ears, muzzle
  ctx.fillStyle = '#e07f2e';
  ctx.beginPath(); ctx.arc(46, -14, 23, 0, Math.PI * 2); ctx.fill();
  for (const ex of [32, 54]) {
    ctx.beginPath();
    ctx.moveTo(ex - 9, -30); ctx.lineTo(ex, -54); ctx.lineTo(ex + 10, -30);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8a4a1a';
    ctx.beginPath();
    ctx.moveTo(ex - 4, -33); ctx.lineTo(ex, -46); ctx.lineTo(ex + 5, -33);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e07f2e';
  }
  ctx.fillStyle = PAPER;
  ctx.beginPath(); ctx.ellipse(62, -4, 15, 10, 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#23283a';
  ctx.beginPath(); ctx.arc(74, -8, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(50, -18, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function brassKey(x, y) {
  const glow = ctx.createRadialGradient(x, y, 4, x, y, 58);
  glow.addColorStop(0, 'rgba(255,214,120,0.9)');
  glow.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, 58, 0, Math.PI * 2); ctx.fill();
  // plinth
  rr(x - 34, y + 26, 68, 16, 4); ctx.fillStyle = '#4a4238'; ctx.fill();
  rr(x - 26, y + 12, 52, 16, 4); ctx.fillStyle = '#6b5d49'; ctx.fill();
  // key: bow, shaft, teeth — 56 px tall, tagged with its price
  ctx.strokeStyle = GOLD; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.arc(x, y - 22, 19, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x, y + 24); ctx.stroke();
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(x, y + 12); ctx.lineTo(x + 16, y + 12); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y + 23); ctx.lineTo(x + 13, y + 23); ctx.stroke();
}

function header(headline, wary) {
  ctx.fillStyle = NAVY; ctx.fillRect(0, 0, W, 56);
  text('THE LAST TURNTABLE', 16, 27, 25, PAPER, 900);
  const level = levelAt(state.levelIndex);
  text(`Level ${level.number} of ${TOTALS.levels} · ${level.yard} · ${level.pattern.name}`,
    16, 48, 14, '#aebadd', 600);
  pill(368, 12, headline, GOLD, INK, 17);
  // WARY bar wide, percent inside; timer stacked beneath it
  text('WARY', 824, 24, 14, '#ffb3b3', 800);
  rr(824, 30, 120, 16, 8); ctx.fillStyle = '#3a2440'; ctx.fill();
  rr(824, 30, Math.max(16, 120 * wary / 100), 16, 8);
  ctx.fillStyle = RED; ctx.fill();
  text(`${Math.round(wary)}%`, 884, 43, 13, '#ffffff', 800, 'center');
  text('0:41', 1008, 27, 22, PAPER, 800, 'right');
  text('par 0:47', 1008, 47, 13, '#aebadd', 600, 'right');
}

function rail(forecast, moves, watchLines) {
  // NEXT MOVE — every option priced, waiting included
  rr(748, 62, 260, 178, 14); ctx.fillStyle = PAPER; ctx.fill();
  text('NEXT MOVE', 764, 90, 20, INK, 900);
  text('every one priced', 992, 90, 13, '#7a6a4a', 600, 'right');
  moves.forEach((move, i) => {
    const y = 102 + i * 46;
    ctx.beginPath(); ctx.arc(782, y + 14, 14, 0, Math.PI * 2);
    ctx.fillStyle = i === 0 ? '#2e7d4f' : i === 1 ? '#b8862e' : RED; ctx.fill();
    text(move.key, 782, y + 20, 16, '#ffffff', 900, 'center');
    text(move.name, 806, y + 12, 16, INK, 900);
    text(move.detail, 806, y + 31, 13.5, '#5a5240', 600);
  });
  // WAGON FORECAST — big seconds, the plan in one glance
  rr(748, 248, 260, 116, 14); ctx.fillStyle = '#1d2c52'; ctx.fill();
  text('WAGON FORECAST', 764, 276, 18, '#ffd678', 900);
  text(`WAGON ROLLS IN ${forecast.rollsIn.toFixed(1)} s`, 764, 306, 21, '#ffffff', 900);
  text('cream path shifts to Lamp path', 764, 330, 14, '#c9d4f2', 600);
  text('Mara turns to the key in 4.6 s', 764, 350, 14, '#c9d4f2', 600);
  // SIGNAL WATCH — the four timers again, for planning
  rr(748, 372, 260, 128, 14); ctx.fillStyle = PAPER; ctx.fill();
  text('SIGNAL WATCH', 764, 398, 18, INK, 900);
  watchLines.forEach((line, i) => {
    const y = 422 + i * 21;
    ctx.beginPath(); ctx.arc(772, y - 5, 7, 0, Math.PI * 2);
    ctx.fillStyle = SIGNALMEN[i].coat; ctx.fill();
    text(SIGNALMEN[i].name, 788, y, 13.5, INK, 800);
    text(line, 992, y, 13.5, '#8a3a2a', 700, 'right');
  });
}

function footer() {
  const curve = recoveryCurve();
  rr(16, 508, 992, 28, 8); ctx.fillStyle = '#7a1620'; ctx.fill();
  text(`NEAR MISS — Mara hunts the wrong track · on cream gravel wary cools ${curve.peak}% → ${curve.after6s}% in ${curve.seconds} s, measured`,
    512, 528, 16, '#ffe9e9', 800, 'center');
  rr(16, 542, 992, 38, 8); ctx.fillStyle = CREAM; ctx.fill();
  text(`${TOTALS.yards} YARDS × ${TOTALS.patterns} PATTERNS = ${TOTALS.levels} LEVELS · ${TOTALS.medals.toLocaleString('en-US')} MEDALS · ${TOTALS.coverKinds} COVER KINDS · BOT ${TOTALS.levels}/${TOTALS.levels} UNSEEN`,
    512, 567, 19, INK, 900, 'center');
  text('Cream gravel = hidden · red cone = seen · dashed navy = next path',
    16, 606, 16, '#ffd678', 800);
  text('WASD move · Shift dash · Space WAIT (toll grows) · F bell · E lift key · R retry',
    1008, 630, 14.5, '#c9d4f2', 600, 'right');
  text('Steal the $1,260 key, out unseen — patience is priced.',
    16, 630, 14.5, '#aebadd', 600);
}

function yardScene(mode) {
  // mode: 'cover' | 'recovery' | live
  ctx.fillStyle = NAVY; ctx.fillRect(0, 0, W, H);
  const recovery = mode === 'recovery';
  header(recovery
    ? 'WAGON TOOK THE GANTRY PATH — gone'
    : 'CROSS IN 2.4 s — or the wagon takes $1,260', recovery ? 19 : state.wary);

  // playfield floor: deep night yard, quiet rails
  rr(16, 62, 720, 438, 14); ctx.fillStyle = '#27335c'; ctx.fill();
  ctx.save();
  rr(16, 62, 720, 438, 14); ctx.clip();
  ctx.strokeStyle = 'rgba(174,186,221,0.20)'; ctx.lineWidth = 3;
  for (const ry of [140, 230, 320, 410, 478]) {
    ctx.beginPath(); ctx.moveTo(16, ry); ctx.lineTo(736, ry - 26); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(16, ry + 12); ctx.lineTo(736, ry - 14); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,214,120,0.10)';
  for (const [lx, ly] of [[120, 110], [400, 100], [660, 250], [240, 470]]) {
    ctx.beginPath(); ctx.arc(lx, ly, 52, 0, Math.PI * 2); ctx.fill();
  }

  const livePath = recovery ? PATHS[1] : PATHS[0];
  const ghostPath = recovery ? PATHS[0] : PATHS[1];
  // ghost first (dashed navy, translucent), cream path over it:
  // three separable shapes at thumbnail size
  band(ghostPath, 'rgba(38,64,160,0.30)', '#7fa0ff', true);
  band(livePath, '#f3dfae', '#c99b4a', false);
  // gravel speckle on the safe path only
  ctx.fillStyle = 'rgba(160,120,60,0.5)';
  for (let i = 0; i < 46; i += 1) {
    const t = (i * 37 % 100) / 100;
    const off = ((i * 53) % 56) - 28;
    const x = livePath.x1 + (livePath.x2 - livePath.x1) * t + off * 0.5;
    const y = livePath.y1 + (livePath.y2 - livePath.y1) * t + off * 0.8;
    ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fill();
  }

  // big wagons — hierarchised place density, few large props
  wagon(34, 80, 216, 54, '#7a3b3b', 'COAL');
  wagon(300, 76, 226, 54, '#2e6b6b', 'TIMBER');
  wagon(500, 440, 150, 48, '#5a4a7a', 'PARCELS');
  if (recovery) wagon(268, 268, 240, 58, '#8a5a2e', 'LOOSE WAGON');
  // crates and barrels, large and clear of the path
  ctx.fillStyle = '#8a6a42';
  rr(52, 252, 52, 52, 5); ctx.fill();
  rr(96, 276, 44, 44, 5); ctx.fillStyle = '#75582f'; ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 3;
  ctx.strokeRect(52, 252, 52, 52);
  ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(52, 252); ctx.lineTo(104, 304); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(104, 252); ctx.lineTo(52, 304); ctx.stroke();
  for (const [lx, ly] of [[262, 238], [700, 300]]) {
    ctx.strokeStyle = '#39466e'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(lx, ly + 54); ctx.lineTo(lx, ly); ctx.stroke();
    const lampGlow = ctx.createRadialGradient(lx, ly - 6, 2, lx, ly - 6, 34);
    lampGlow.addColorStop(0, 'rgba(255,214,120,0.95)');
    lampGlow.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = lampGlow;
    ctx.beginPath(); ctx.arc(lx, ly - 6, 34, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(lx, ly - 6, 9, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd678'; ctx.fill();
  }
  // signal gantry top-right
  ctx.strokeStyle = '#39466e'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(700, 210); ctx.lineTo(700, 84); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(560, 92); ctx.lineTo(724, 92); ctx.stroke();
  for (const [sx, col] of [[596, RED], [648, '#39d353']]) {
    rr(sx - 13, 100, 26, 44, 6); ctx.fillStyle = '#1b1b22'; ctx.fill();
    ctx.beginPath(); ctx.arc(sx, 114, 8, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill();
    ctx.beginPath(); ctx.arc(sx, 133, 8, 0, Math.PI * 2); ctx.fillStyle = '#39466e'; ctx.fill();
  }

  // cones under sprites, saturated and distinct
  const t = recovery ? 9.5 : 3.1;
  for (const man of SIGNALMEN) cone(man, t);

  // steal target, big and price-tagged on the object
  if (!state.hasKey || mode !== 'live') {
    brassKey(632, 168);
    pill(516, 234, 'STEAL $1,260 KEY', INK, GOLD, 15);
  }
  // exit gate, clear of every cone
  rr(656, 420, 68, 72, 8); ctx.fillStyle = '#1e6b3a'; ctx.fill();
  ctx.strokeStyle = '#39d353'; ctx.lineWidth = 4; ctx.stroke();
  text('EXIT', 690, 452, 20, '#ffffff', 900, 'center');
  text('gate ↓', 690, 476, 14, '#bff0cd', 700, 'center');

  for (const man of SIGNALMEN) signalman(man, man.name === 'Old Beppo' ? 1.18 : 1.05);
  fox(recovery ? 196 : state.fox.x, recovery ? 452 : state.fox.y, 1.12);
  ctx.restore();

  // labels, each pill adjacent to its sprite, white on dark text
  pill(96, 196, 'Cato Pell · looks away 1.4 s', PAPER, INK, 14);
  pill(392, 196, recovery ? 'Mara Vane · hunting wrong track' : 'Mara Vane · 78% losing interest', PAPER, INK, 14);
  pill(486, 372, 'Lina Marsh · turns 1.4 s', PAPER, INK, 14);
  pill(376, 396, 'Old Beppo · wakes 0.8 s', PAPER, INK, 14);
  pill(30, 330, "Beppo's boots ring on rails · heard, not seen", 'rgba(16,24,46,0.88)', '#ffd678', 13.5);
  pill(recovery ? 96 : 62, recovery ? 486 : 452,
    recovery ? 'YOU · on Lamp path = hidden' : 'YOU · cream gravel = hidden', INK, '#ffe9b8', 15);

  if (recovery) {
    pill(268, 150, 'WAGON ROLLED — Gantry path blocked', RED, '#ffffff', 16);
    pill(300, 356, 'NEXT PATH: Gantry, in 8.5 s', '#2640a0', '#ffffff', 15);
    // big measured cooling meter — the recovery state, unmistakable
    rr(30, 368, 300, 74, 12); ctx.fillStyle = 'rgba(16,24,46,0.92)'; ctx.fill();
    text('WARY COOLING — measured', 46, 394, 15, '#ffb3b3', 800);
    rr(46, 404, 268, 20, 10); ctx.fillStyle = '#3a2440'; ctx.fill();
    rr(46, 404, 268 * 0.19, 20, 10); ctx.fillStyle = '#39d353'; ctx.fill();
    text('78% → 19% in 6 s', 180, 420, 15, '#ffffff', 900, 'center');
  } else {
    pill(252, 292, 'WAGON ROLLS IN 3.2 s', RED, '#ffffff', 17);
    pill(300, 464, 'NEXT GRAVEL PATH in 3.2 s', '#2640a0', '#ffffff', 15);
  }

  const forecast = forecastAt(recovery ? 3.5 : 8.8, levelAt(state.levelIndex).pattern);
  rail(
    { ...forecast, rollsIn: recovery ? 8.5 : 3.2 },
    recovery
      ? [
        { key: '1', name: 'STAY ON LAMP PATH', detail: 'seen +0% — keep $1,260' },
        { key: '2', name: 'WAIT FOR GANTRY PATH', detail: 'toll -$48 — Mara resets' },
        { key: '3', name: 'RING THE YARD BELL', detail: 'seen +84% — noise 5 tracks' },
      ]
      : MOVES,
    recovery
      ? ['wrong track', 'wakes 0.8 s', 'looks away 1.4 s', 'turns 1.4 s']
       : ['78% losing', 'wakes 0.8 s', 'looks away 1.4 s', 'turns 1.4 s'],
  );
  footer();
}

function almanac() {
  ctx.fillStyle = NAVY; ctx.fillRect(0, 0, W, H);
  text('THE YARD ALMANAC', 32, 52, 34, PAPER, 900);
  text('every level is a yard under a wagon pattern — count them', 32, 80, 17, '#aebadd', 600);
  const tiles = [
    [TOTALS.levels, 'LEVELS'], [TOTALS.yards, 'YARDS'],
    [TOTALS.patterns, 'WAGON PATTERNS'], [TOTALS.coverKinds, 'COVER KINDS'],
    [TOTALS.medals.toLocaleString('en-US'), 'MEDALS'],
  ];
  tiles.forEach(([value, label], i) => {
    const x = 32 + i * 192;
    rr(x, 100, 176, 96, 14); ctx.fillStyle = CREAM; ctx.fill();
    text(String(value), x + 88, 152, 40, INK, 900, 'center');
    text(label, x + 88, 180, 14, '#7a6a4a', 800, 'center');
  });
  text('THE EIGHT WAGON PATTERNS — the roll you plan around', 32, 238, 19, GOLD, 900);
  WAGON_PATTERNS.forEach((pattern, i) => {
    const x = 32 + (i % 4) * 240;
    const y = 254 + Math.floor(i / 4) * 92;
    rr(x, y, 224, 80, 12); ctx.fillStyle = '#1d2c52'; ctx.fill();
    text(`${i + 1}. ${pattern.name}`, x + 16, y + 30, 17, '#ffffff', 800);
    text(`${pattern.wagon} rolls every ${pattern.rollEvery} s`, x + 16, y + 56, 14, '#c9d4f2', 600);
  });
  text('THE SIGNAL WATCH — four named habits to learn', 32, 462, 19, GOLD, 900);
  SIGNALMEN.forEach((man, i) => {
    const x = 32 + i * 240;
    rr(x, 478, 224, 104, 12); ctx.fillStyle = PAPER; ctx.fill();
    signalman({ ...man, x: x + 44, y: 540 }, 0.82);
    text(man.name, x + 84, 522, 16, INK, 900);
    text(man.role, x + 84, 544, 13.5, '#5a5240', 600);
    text(man.timer, x + 84, 566, 13, '#8a3a2a', 700);
  });
  text(`${TOTALS.yards} yards × ${TOTALS.patterns} patterns = ${TOTALS.levels} levels · ${TOTALS.coverKinds} cover kinds: ${COVER_KINDS.slice(0, 6).join(', ')}…`,
    32, 618, 15, '#aebadd', 600);
}

function ledger() {
  ctx.fillStyle = NAVY; ctx.fillRect(0, 0, W, H);
  rr(32, 32, 960, 576, 18); ctx.fillStyle = PAPER; ctx.fill();
  text('UNSEEN — GRADE S', 64, 96, 40, INK, 900);
  const level = levelAt(state.levelIndex);
  text(`Level ${level.number} of ${TOTALS.levels} · ${level.yard} · ${level.pattern.name} · key kept whole`,
    64, 126, 17, '#5a5240', 600);
  ctx.beginPath(); ctx.arc(892, 104, 52, 0, Math.PI * 2);
  ctx.fillStyle = '#1e6b3a'; ctx.fill();
  text('S', 892, 126, 58, '#ffffff', 900, 'center');
  const curve = recoveryCurve();
  const rows = [
    ['Peak wary', `${curve.peak}% — near miss, recovered`],
    ['Wary cooling', `${curve.peak}% → ${curve.after6s}% in ${curve.seconds} s on cream gravel`],
    ['Time', '0:41 of par 0:47'],
    ['Wait toll paid', '$0 — crossed on the first path'],
    ['Yard bell', 'never rung — seen +0% all level'],
    ['Brass Signal Key', '$1,260 of $1,260 — handled loss $0'],
    ['Medals', '3 of 3 — unseen · under par · key whole'],
    ['Bot proof', `${TOTALS.levels}/${TOTALS.levels} levels unseen, patience route`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 176 + i * 44;
    if (i % 2 === 0) { rr(56, y - 28, 560, 40, 8); ctx.fillStyle = '#f1e6cc'; ctx.fill(); }
    text(label, 72, y, 17, INK, 800);
    text(value, 600, y, 16, '#5a5240', 600, 'right');
  });
  // route map fills the right half — no empty beige
  rr(648, 168, 312, 300, 14); ctx.fillStyle = '#27335c'; ctx.fill();
  text('YOUR ROUTE', 804, 196, 16, GOLD, 900, 'center');
  ctx.save();
  rr(648, 168, 312, 300, 14); ctx.clip();
  band({ x1: 676, y1: 430, x2: 920, y2: 230, width: 40 }, '#f3dfae', '#c99b4a', false);
  band({ x1: 676, y1: 462, x2: 920, y2: 262, width: 40 }, 'rgba(38,64,160,0.3)', '#7fa0ff', true);
  wagon(676, 196, 120, 34, '#7a3b3b', 'COAL');
  wagon(812, 392, 128, 34, '#5a4a7a', 'PARCELS');
  ctx.strokeStyle = '#39d353'; ctx.lineWidth = 5; ctx.setLineDash([10, 7]);
  ctx.beginPath(); ctx.moveTo(692, 418); ctx.lineTo(830, 300); ctx.lineTo(916, 244);
  ctx.lineTo(924, 420); ctx.stroke(); ctx.setLineDash([]);
  fox(700, 412, 0.55);
  brassKey(916, 232);
  text('EXIT', 924, 448, 15, '#39d353', 900, 'center');
  ctx.restore();
  text('Next level → Cinder Siding · Brake Test — the brake van rolls in 11 s.',
    64, 560, 17, INK, 700);
  text(`${TOTALS.levels} levels · ${TOTALS.medals.toLocaleString('en-US')} medals · every price printed before you pay it`,
    64, 590, 15, '#7a6a4a', 600);
}

function draw() {
  if (shot === '2') yardScene('recovery');
  else if (shot === '3') almanac();
  else if (shot === '4') ledger();
  else yardScene(shot === '1' ? 'cover' : 'live');
}

// --- playable loop -------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot && !state.done) {
    state.seconds += dt;
    const speed = state.keys.has('shift') ? 210 : 128;
    let moved = false;
    if (state.keys.has('a') || state.keys.has('arrowleft')) { state.fox.x -= speed * dt; moved = true; }
    if (state.keys.has('d') || state.keys.has('arrowright')) { state.fox.x += speed * dt; moved = true; }
    if (state.keys.has('w') || state.keys.has('arrowup')) { state.fox.y -= speed * dt; moved = true; }
    if (state.keys.has('s') || state.keys.has('arrowdown')) { state.fox.y += speed * dt; moved = true; }
    state.fox.x = Math.max(40, Math.min(716, state.fox.x));
    state.fox.y = Math.max(86, Math.min(484, state.fox.y));
    if (moved && now - state.lastStep > 260) { gravelStep(); state.lastStep = now; }
    if (state.keys.has(' ')) state.toll += waitToll(dt);
    const forecast = forecastAt(state.seconds, levelAt(state.levelIndex).pattern);
    const gravel = onGravel(forecast.pathIndex, state.fox.x, state.fox.y);
    let seen = state.seconds < state.bellUntil;
    for (const man of SIGNALMEN) {
      const dx = state.fox.x - man.x;
      const dy = state.fox.y - man.y;
      if (Math.hypot(dx, dy) > 196) continue;
      let diff = Math.atan2(dy, dx) - coneAngleAt(man, state.seconds);
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      if (Math.abs(diff) < 0.42) seen = true;
    }
    const before = state.wary;
    state.wary = stepWary(state.wary, seen, gravel, dt);
    if (before < 70 && state.wary >= 70) { nearMissSting(); railBoot(); }
    if (state.wary >= 100) { state.done = true; }
    if (!state.hasKey && Math.hypot(state.fox.x - 664, state.fox.y - 158) < 44
      && state.keys.has('e')) {
      state.hasKey = true; keyLifted();
    }
    if (state.hasKey && state.fox.x > 656 && state.fox.y > 420) {
      state.done = true;
      state.levelIndex = (state.levelIndex + 1) % TOTALS.levels;
      state.hasKey = false; state.wary = 0;
      state.fox = { x: 158, y: 418 }; state.done = false;
    }
  }
  draw();
  requestAnimationFrame(frame);
}

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  state.keys.add(key);
  if (key === 'f' && !shot) {
    yardBell();
    state.bellUntil = state.seconds + 6;
    state.wary = Math.min(100, state.wary + BELL_SEEN_BONUS * 0.2);
  }
  if (key === 'r') {
    state.fox = { x: 158, y: 418 }; state.wary = 0;
    state.hasKey = false; state.done = false; state.toll = 0;
  }
});
window.addEventListener('keyup', (event) => state.keys.delete(event.key.toLowerCase()));

draw();
requestAnimationFrame(frame);

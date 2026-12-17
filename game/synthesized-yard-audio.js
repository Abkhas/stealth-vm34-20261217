// Footsteps locate the guard before the cone does: gravel
// crunches under the fox, a lamp man's boots ring on the rails,
// and the yard bell is one struck note every head turns toward.
// All synthesized, no audio files to ship.

let ctx = null;

function audio() {
  if (!ctx && typeof window !== 'undefined' && window.AudioContext) {
    ctx = new window.AudioContext();
  }
  return ctx;
}

function tone(freq, seconds, type, gainValue) {
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(gainValue, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + seconds);
  osc.connect(gain).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + seconds);
}

export function gravelStep() { tone(180 + Math.random() * 60, 0.07, 'triangle', 0.05); }
export function railBoot() { tone(1240, 0.12, 'sine', 0.04); }
export function yardBell() { tone(880, 1.4, 'sine', 0.16); tone(1320, 1.0, 'sine', 0.07); }
export function nearMissSting() { tone(392, 0.25, 'sawtooth', 0.05); }
export function keyLifted() { tone(1568, 0.3, 'sine', 0.1); }

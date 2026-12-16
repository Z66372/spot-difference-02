// Tiny WebAudio synth: glasshouse chimes, no audio files.
// Everything is created on the first user gesture; muted state persists
// for the session only.

let ctx = null;
let master = null;
let muted = false;
let ambienceTimer = null;

export function isMuted() { return muted; }

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  startAmbience();
  return ctx;
}

function tone(freq, at, dur, type, gain, slideTo) {
  if (!ctx) return;
  const t = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g); g.connect(master);
  osc.start(t); osc.stop(t + dur + 0.05);
}

const PENTA = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

export function sfxFind(combo) {
  if (!ensureAudio()) return;
  const base = PENTA[Math.min(combo, PENTA.length - 1)];
  tone(base, 0, 0.5, 'sine', 0.32);
  tone(base * 2, 0, 0.34, 'sine', 0.12);
  tone(base * 1.5, 0.07, 0.42, 'triangle', 0.16);
}

export function sfxWrong() {
  if (!ensureAudio()) return;
  tone(196, 0, 0.28, 'triangle', 0.26, 147);
  tone(98, 0, 0.3, 'sine', 0.2, 82);
}

export function sfxHint() {
  if (!ensureAudio()) return;
  tone(1567.98, 0, 0.4, 'sine', 0.16);
  tone(2093.0, 0.1, 0.5, 'sine', 0.14);
  tone(2637.02, 0.2, 0.55, 'sine', 0.1);
}

export function sfxClick() {
  if (!ensureAudio()) return;
  tone(880, 0, 0.12, 'triangle', 0.14, 1174.66);
}

export function sfxWin() {
  if (!ensureAudio()) return;
  [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => {
    tone(f, i * 0.13, 0.85, 'triangle', 0.24);
    tone(f * 2, i * 0.13, 0.5, 'sine', 0.08);
  });
  tone(1567.98, 0.72, 1.1, 'sine', 0.18);
}

export function sfxLose() {
  if (!ensureAudio()) return;
  [392, 329.63, 261.63].forEach((f, i) => tone(f, i * 0.22, 0.6, 'triangle', 0.2));
}

export function sfxTick() {
  if (!ensureAudio()) return;
  tone(1174.66, 0, 0.07, 'square', 0.05);
}

// Soft birdsong and a warm pad, scheduled sparsely so it never nags.
function chirp() {
  if (!ctx || muted) return;
  const base = 2200 + Math.random() * 1400;
  const n = 2 + Math.floor(Math.random() * 3);
  for (let i = 0; i < n; i++) {
    tone(base * (1 + Math.random() * 0.18), i * 0.14, 0.11, 'sine', 0.035,
      base * (0.82 + Math.random() * 0.2));
  }
}

function startAmbience() {
  if (ambienceTimer || !ctx) return;
  // gentle pad chord, very low
  const padGain = ctx.createGain();
  padGain.gain.value = 0.028;
  padGain.connect(master);
  for (const f of [261.63, 329.63, 392.0]) {
    const osc = ctx.createOscillator();
    osc.type = 'sine'; osc.frequency.value = f;
    osc.connect(padGain); osc.start();
  }
  const loop = () => {
    chirp();
    ambienceTimer = setTimeout(loop, 2600 + Math.random() * 4200);
  };
  ambienceTimer = setTimeout(loop, 900);
}

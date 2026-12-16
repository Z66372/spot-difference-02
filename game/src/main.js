// The Clockwork Conservatory — a spot-the-difference tour of six glasshouses.
// Two near-identical panels, a brass counter of what remains, a ticking
// clock, hints, combos and a magnifying lens. Mouse and keyboard both play.

import { SCENES, PANEL_W, PANEL_H, paintPanel } from './art.js';
import {
  ensureAudio, isMuted, setMuted,
  sfxFind, sfxWrong, sfxHint, sfxClick, sfxWin, sfxLose, sfxTick,
} from './audio.js';

const W = 1280;
const H = 720;
const LEFT = { x: 36, y: 126 };
const RIGHT = { x: 684, y: 126 };
const WRONG_PENALTY = 5;
const HINT_COST = 150;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');

const store = {
  read() {
    try { return JSON.parse(localStorage.getItem('clockwork-conservatory') || '{}'); }
    catch { return {}; }
  },
  write(v) {
    try { localStorage.setItem('clockwork-conservatory', JSON.stringify(v)); } catch { /* private mode */ }
  },
};

const G = {
  screen: 'cover', // cover | map | play
  level: 0,
  leftPanel: null,
  rightPanel: null,
  found: new Set(),
  timeLeft: 0,
  timeTotal: 0,
  score: 0,
  levelScore: 0,
  combo: 0,
  bestCombo: 0,
  mistakes: 0,
  hints: 3,
  hintsUsed: 0,
  paused: false,
  finished: null, // 'win' | 'lose'
  stars: 0,
  message: '',
  messageUntil: 0,
  hintPulse: null, // {x, y, until}
  wrongMarks: [], // {side, x, y, at}
  particles: [],
  floaters: [],
  shakeUntil: 0,
  lens: false,
  mouse: { x: -99, y: -99 },
  reticle: { side: 'left', x: PANEL_W / 2, y: PANEL_H / 2, active: false },
  progress: store.read(),
  lastTickSecond: -1,
  coverPanels: null,
  thumbs: [],
};

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function say(text, seconds = 2.6) {
  G.message = text;
  G.messageUntil = performance.now() + seconds * 1000;
  announce(text);
}

function scene() { return SCENES[G.level]; }
function remaining() { return scene().diffs.length - G.found.size; }

function startLevel(index) {
  G.level = index;
  const sc = scene();
  G.leftPanel = paintPanel(sc, new Set());
  G.rightPanel = paintPanel(sc, new Set(sc.diffs.map((d) => d.id)));
  G.found = new Set();
  G.timeTotal = sc.time;
  G.timeLeft = sc.time;
  G.levelScore = 0;
  G.combo = 0;
  G.bestCombo = 0;
  G.mistakes = 0;
  G.hints = 3;
  G.hintsUsed = 0;
  G.paused = false;
  G.finished = null;
  G.hintPulse = null;
  G.wrongMarks = [];
  G.particles = [];
  G.floaters = [];
  G.lastTickSecond = -1;
  G.screen = 'play';
  say(`${sc.name} — find ${sc.diffs.length} differences.`, 3.2);
}

function finishLevel(won) {
  G.finished = won ? 'win' : 'lose';
  if (won) {
    const timeBonus = Math.round(G.timeLeft) * 5;
    G.levelScore += timeBonus;
    G.score += G.levelScore;
    const frac = G.timeLeft / G.timeTotal;
    G.stars = (G.mistakes <= 1 && G.hintsUsed <= 1 && frac > 0.22) ? 3
      : (G.mistakes <= 4 && G.hintsUsed <= 2) ? 2 : 1;
    const prev = G.progress[G.level] || {};
    G.progress[G.level] = {
      stars: Math.max(prev.stars || 0, G.stars),
      best: Math.max(prev.best || 0, G.levelScore),
    };
    store.write(G.progress);
    sfxWin();
    burst(W / 2, 300, 90, ['#ffd166', '#ff8fab', '#8ecae6', '#b7e4a8']);
    say(`Glasshouse restored! ${G.stars} star${G.stars > 1 ? 's' : ''}, +${timeBonus} time bonus.`, 5);
  } else {
    sfxLose();
    say('The clock ran out — the remaining differences are ringed in white.', 5);
  }
}

function burst(x, y, n, colors) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 60 + Math.random() * 260;
    G.particles.push({
      x, y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 120,
      life: 0, ttl: 0.9 + Math.random() * 0.9,
      r: 2.5 + Math.random() * 4,
      color: colors[i % colors.length],
    });
  }
}

function floater(x, y, text, color = '#ffe9a8') {
  G.floaters.push({ x, y, text, color, at: performance.now() });
}

// side: 'left' | 'right'; x, y in panel coordinates.
function markAt(side, x, y) {
  if (G.screen !== 'play' || G.paused || G.finished) return 'ignored';
  const sc = scene();
  const hit = sc.diffs.find((d) =>
    !G.found.has(d.id) && Math.hypot(d.x - x, d.y - y) <= d.r + 8);
  const origin = side === 'left' ? LEFT : RIGHT;
  if (hit) {
    G.found.add(hit.id);
    G.combo += 1;
    G.bestCombo = Math.max(G.bestCombo, G.combo);
    const pts = 100 + (G.combo - 1) * 25;
    G.levelScore += pts;
    sfxFind(G.combo);
    burst(origin.x + hit.x, origin.y + hit.y, 26, ['#ffd166', '#fff3b0', '#ff8fab']);
    floater(origin.x + hit.x, origin.y + hit.y - 34,
      G.combo > 1 ? `+${pts}  combo x${G.combo}` : `+${pts}`);
    if (G.hintPulse && G.hintPulse.id === hit.id) G.hintPulse = null;
    if (remaining() === 0) {
      finishLevel(true);
    } else {
      say(`Found: ${hit.label}. ${remaining()} to go.`, 2.4);
    }
    return 'found';
  }
  // Already-found spots are forgiven; anything else costs time.
  const already = sc.diffs.some((d) =>
    G.found.has(d.id) && Math.hypot(d.x - x, d.y - y) <= d.r + 8);
  if (already) return 'already';
  G.mistakes += 1;
  G.combo = 0;
  G.timeLeft = Math.max(0, G.timeLeft - WRONG_PENALTY);
  G.wrongMarks.push({ side, x, y, at: performance.now() });
  G.shakeUntil = performance.now() + 260;
  sfxWrong();
  floater(origin.x + x, origin.y + y - 26, `-${WRONG_PENALTY}s`, '#ff9d9d');
  say(`Not a difference — the clock loses ${WRONG_PENALTY} seconds.`, 2);
  if (G.timeLeft <= 0) finishLevel(false);
  return 'wrong';
}

function useHint() {
  if (G.screen !== 'play' || G.paused || G.finished) return false;
  if (G.hints <= 0) { say('No hints left in this glasshouse.'); return false; }
  const left = scene().diffs.filter((d) => !G.found.has(d.id));
  if (!left.length) return false;
  const pick = left[Math.floor(Math.random() * left.length)];
  G.hints -= 1;
  G.hintsUsed += 1;
  G.levelScore = Math.max(0, G.levelScore - HINT_COST);
  G.hintPulse = { id: pick.id, x: pick.x, y: pick.y, until: performance.now() + 2600 };
  sfxHint();
  say(`A firefly circles something… (-${HINT_COST} pts)`, 2.4);
  return true;
}

// ---------------------------------------------------------------- drawing

function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(str, x, y, font, color, align = 'center') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '"Segoe UI", system-ui, -apple-system, sans-serif';

function backdrop() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#16281f');
  g.addColorStop(0.55, '#1d3a2a');
  g.addColorStop(1, '#12211a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // faint dome ribs
  ctx.strokeStyle = 'rgba(200,230,200,0.07)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.arc(W / 2, 760, 340 + i * 130, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
  }
  // drifting fireflies (deterministic-ish, time based)
  const t = performance.now() / 1000;
  for (let i = 0; i < 26; i++) {
    const fx = (i * 197.3 + Math.sin(t * 0.4 + i * 1.7) * 26) % W;
    const fy = 60 + ((i * 113.7 + Math.cos(t * 0.33 + i * 2.3) * 20) % 600);
    const a = 0.16 + 0.14 * Math.sin(t * 1.6 + i * 2.1);
    ctx.beginPath(); ctx.arc(fx, fy, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255,233,168,${Math.max(0, a)})`;
    ctx.fill();
  }
}

function panelFrame(origin, label) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 8;
  rr(origin.x - 8, origin.y - 8, PANEL_W + 16, PANEL_H + 16, 18);
  ctx.fillStyle = '#2c4a38';
  ctx.fill();
  ctx.restore();
  rr(origin.x - 8, origin.y - 8, PANEL_W + 16, PANEL_H + 16, 18);
  ctx.strokeStyle = '#c9973f';
  ctx.lineWidth = 3;
  ctx.stroke();
  // brass label plate
  rr(origin.x + PANEL_W / 2 - 74, origin.y - 30, 148, 26, 13);
  ctx.fillStyle = '#c9973f';
  ctx.fill();
  text(label, origin.x + PANEL_W / 2, origin.y - 16, `700 15px ${SANS}`, '#2b2110');
}

function drawPanelImage(img, origin) {
  ctx.save();
  rr(origin.x, origin.y, PANEL_W, PANEL_H, 12);
  ctx.clip();
  ctx.drawImage(img, origin.x, origin.y);
  ctx.restore();
}

function foundMarkers(origin, now) {
  for (const d of scene().diffs) {
    if (!G.found.has(d.id)) continue;
    const x = origin.x + d.x;
    const y = origin.y + d.y;
    const pulse = 1 + 0.05 * Math.sin(now / 320 + d.x);
    ctx.beginPath(); ctx.arc(x, y, (d.r - 2) * pulse, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 5; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, (d.r - 2) * pulse, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(90,60,10,0.85)'; ctx.lineWidth = 1.6; ctx.stroke();
    // check badge
    ctx.beginPath(); ctx.arc(x + d.r - 8, y - d.r + 8, 12, 0, Math.PI * 2);
    ctx.fillStyle = '#2e9e6b'; ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + d.r - 14, y - d.r + 8);
    ctx.lineTo(x + d.r - 10, y - d.r + 13);
    ctx.lineTo(x + d.r - 2, y - d.r + 2);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.stroke();
  }
}

function revealMarkers(origin) {
  ctx.setLineDash([8, 7]);
  for (const d of scene().diffs) {
    if (G.found.has(d.id)) continue;
    ctx.beginPath(); ctx.arc(origin.x + d.x, origin.y + d.y, d.r - 2, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.stroke();
  }
  ctx.setLineDash([]);
}

// Buttons are rebuilt every frame; clicks hit-test the latest list.
let buttons = [];
function button(id, x, y, w, h, label, opts = {}) {
  const hover = G.mouse.x >= x && G.mouse.x <= x + w && G.mouse.y >= y && G.mouse.y <= y + h;
  buttons.push({ id, x, y, w, h });
  rr(x, y, w, h, h / 2);
  ctx.fillStyle = opts.primary
    ? (hover ? '#e8b84b' : '#c9973f')
    : opts.dark
      ? (hover ? '#3a5f47' : '#2c4a38')
      : (hover ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.12)');
  ctx.fill();
  ctx.strokeStyle = opts.primary ? '#ffe9a8' : 'rgba(255,233,168,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(label, x + w / 2, y + h / 2 + 1,
    `${opts.primary ? 700 : 600} ${opts.font || 19}px ${SANS}`,
    opts.primary ? '#2b2110' : '#fdf6dd');
  return hover;
}

function chip(x, y, w, label, value, accent = '#ffd166') {
  rr(x, y, w, 52, 14);
  ctx.fillStyle = 'rgba(10,24,17,0.72)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,233,168,0.35)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  text(label, x + w / 2, y + 15, `600 12px ${SANS}`, 'rgba(253,246,221,0.72)');
  text(value, x + w / 2, y + 36, `800 22px ${SANS}`, accent);
}

function drawHud(now) {
  const sc = scene();
  text(sc.name, 40, 34, `700 30px ${SERIF}`, '#fdf6dd', 'left');
  text(sc.sub, 42, 62, `italic 16px ${SERIF}`, 'rgba(253,246,221,0.75)', 'left');
  chip(430, 16, 128, 'FOUND', `${G.found.size} / ${sc.diffs.length}`);
  // the big remaining counter, centre stage
  const rem = remaining();
  rr(574, 8, 132, 68, 18);
  ctx.fillStyle = rem === 0 ? '#2e9e6b' : '#c9973f';
  ctx.fill();
  ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 2.5; ctx.stroke();
  text(rem === 1 ? '1 LEFT' : `${rem} LEFT`, 640, 34, `800 30px ${SANS}`, '#2b2110');
  text('differences', 640, 60, `600 13px ${SANS}`, 'rgba(43,33,16,0.8)');
  chip(722, 16, 128, 'SCORE', `${G.score + G.levelScore}`);
  chip(866, 16, 112, 'COMBO', G.combo > 1 ? `x${G.combo}` : '—',
    G.combo > 1 ? '#ff8fab' : '#ffd166');
  button('hint', 994, 16, 122, 52, `Hint · ${G.hints}`, { font: 19 });
  button('pause', 1128, 16, 52, 52, G.paused ? '▶' : '❚❚', { font: 17 });
  button('sound', 1190, 16, 52, 52, isMuted() ? '✕♪' : '♪', { font: 19 });
  // timer bar
  const frac = Math.max(0, G.timeLeft / G.timeTotal);
  rr(40, 88, 1200, 16, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fill();
  const low = G.timeLeft <= 20 && !G.finished;
  rr(40, 88, Math.max(16, 1200 * frac), 16, 8);
  ctx.fillStyle = low ? (Math.sin(now / 140) > 0 ? '#e85d3d' : '#c93a22')
    : frac > 0.4 ? '#57c47e' : '#e8b84b';
  ctx.fill();
  const secs = Math.ceil(G.timeLeft);
  text(`${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`,
    640, 96, `800 14px ${SANS}`, '#12211a');
}

function drawBottomBar(now) {
  if (now < G.messageUntil && G.message) {
    text(G.message, W / 2, 628, `600 21px ${SANS}`, '#fdf6dd');
  } else {
    text('Click a difference in either picture · wrong clicks cost 5 seconds',
      W / 2, 628, `500 18px ${SANS}`, 'rgba(253,246,221,0.78)');
  }
  button('map', 40, 652, 150, 48, '☰ Glasshouses', { font: 17 });
  button('lens', 206, 652, 168, 48, G.lens ? '⌕ Lens: on' : '⌕ Lens: off', { font: 17 });
  button('restart', 390, 652, 150, 48, '↻ Restart', { font: 17 });
  text('Keys: arrows + Enter mark · H hint · L lens · P pause · M sound',
    1240, 676, `500 16px ${SANS}`, 'rgba(253,246,221,0.65)', 'right');
}

function drawLens() {
  if (!G.lens || G.screen !== 'play' || G.finished) return;
  const { x, y } = G.mouse;
  for (const [origin, img] of [[LEFT, G.leftPanel], [RIGHT, G.rightPanel]]) {
    if (x < origin.x || x > origin.x + PANEL_W || y < origin.y || y > origin.y + PANEL_H) continue;
    const px = x - origin.x;
    const py = y - origin.y;
    const R = 92;
    const zoom = 1.9;
    const src = (R * 2) / zoom;
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.clip();
    ctx.drawImage(img, px - src / 2, py - src / 2, src, src, x - R, y - R, R * 2, R * 2);
    ctx.restore();
    ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2);
    ctx.strokeStyle = '#c9973f'; ctx.lineWidth = 6; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, R + 4, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,233,168,0.7)'; ctx.lineWidth = 2; ctx.stroke();
    line2(x + R * 0.72, y + R * 0.72, x + R * 1.25, y + R * 1.25, '#8a6428', 13);
  }
}

function line2(x1, y1, x2, y2, color, w) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.stroke();
}

function drawPlay(now) {
  const shake = now < G.shakeUntil ? Math.sin(now / 18) * 5 : 0;
  ctx.save();
  ctx.translate(shake, 0);
  panelFrame(LEFT, 'THE ORIGINAL');
  panelFrame(RIGHT, 'THE TWIN');
  drawPanelImage(G.leftPanel, LEFT);
  drawPanelImage(G.rightPanel, RIGHT);
  foundMarkers(LEFT, now);
  foundMarkers(RIGHT, now);
  if (G.finished === 'lose') { revealMarkers(LEFT); revealMarkers(RIGHT); }
  // hint firefly ring on both panels
  if (G.hintPulse && now < G.hintPulse.until) {
    for (const origin of [LEFT, RIGHT]) {
      const r = 30 + 12 * Math.sin(now / 160);
      ctx.beginPath(); ctx.arc(origin.x + G.hintPulse.x, origin.y + G.hintPulse.y, r, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,233,120,0.95)'; ctx.lineWidth = 4;
      ctx.setLineDash([10, 8]); ctx.stroke(); ctx.setLineDash([]);
    }
  }
  // wrong marks fade
  G.wrongMarks = G.wrongMarks.filter((m) => now - m.at < 900);
  for (const m of G.wrongMarks) {
    const origin = m.side === 'left' ? LEFT : RIGHT;
    const a = 1 - (now - m.at) / 900;
    ctx.strokeStyle = `rgba(232,70,50,${a})`;
    ctx.lineWidth = 6; ctx.lineCap = 'round';
    const s = 17;
    line2(origin.x + m.x - s, origin.y + m.y - s, origin.x + m.x + s, origin.y + m.y + s, ctx.strokeStyle, 6);
    line2(origin.x + m.x + s, origin.y + m.y - s, origin.x + m.x - s, origin.y + m.y + s, ctx.strokeStyle, 6);
  }
  // keyboard reticle
  if (G.reticle.active && !G.finished) {
    const origin = G.reticle.side === 'left' ? LEFT : RIGHT;
    const x = origin.x + G.reticle.x;
    const y = origin.y + G.reticle.y;
    ctx.beginPath(); ctx.arc(x, y, 24, 0, Math.PI * 2);
    ctx.strokeStyle = '#8ecae6'; ctx.lineWidth = 3.5; ctx.stroke();
    line2(x - 34, y, x - 14, y, '#8ecae6', 3.5);
    line2(x + 14, y, x + 34, y, '#8ecae6', 3.5);
    line2(x, y - 34, x, y - 14, '#8ecae6', 3.5);
    line2(x, y + 14, x, y + 34, '#8ecae6', 3.5);
  }
  ctx.restore();
  drawHud(now);
  drawBottomBar(now);
  drawLens();
  if (G.paused && !G.finished) overlayPanel('Paused', [
    'The conservatory clock holds its breath.',
  ], [['resume', '▶  Keep looking'], ['map2', '☰  Glasshouses']]);
  if (G.finished) drawFinished();
}

function overlayPanel(title, lines, btns) {
  ctx.fillStyle = 'rgba(8,18,13,0.66)';
  ctx.fillRect(0, 0, W, H);
  const w = 560;
  const h = 300 + lines.length * 34;
  const x = (W - w) / 2;
  const y = (H - h) / 2;
  rr(x, y, w, h, 24);
  ctx.fillStyle = '#fdf6dd';
  ctx.fill();
  ctx.strokeStyle = '#c9973f'; ctx.lineWidth = 4; ctx.stroke();
  text(title, W / 2, y + 62, `700 44px ${SERIF}`, '#2c4a38');
  lines.forEach((ln, i) => {
    text(ln, W / 2, y + 118 + i * 34, `500 21px ${SANS}`, '#4a5a4e');
  });
  const bw = 230;
  const total = btns.length * bw + (btns.length - 1) * 18;
  btns.forEach(([id, label], i) => {
    button(id, W / 2 - total / 2 + i * (bw + 18), y + h - 86, bw, 56, label,
      { primary: i === 0, dark: i > 0, font: 20 });
  });
}

function starRow(cx, y, stars, size = 30) {
  for (let i = 0; i < 3; i++) {
    const x = cx + (i - 1) * (size * 2 + 14);
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + (k / 10) * Math.PI * 2;
      const r = k % 2 ? size * 0.46 : size;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fillStyle = i < stars ? '#e8b84b' : 'rgba(90,90,90,0.25)';
    ctx.fill();
    ctx.strokeStyle = i < stars ? '#a87c2f' : 'rgba(90,90,90,0.4)';
    ctx.lineWidth = 2.5; ctx.stroke();
    ctx.restore();
  }
}

function drawFinished() {
  const won = G.finished === 'win';
  const sc = scene();
  const lines = won
    ? [
        `${sc.name} is whole again.`,
        `Score ${G.levelScore} · best combo x${Math.max(1, G.bestCombo)} · ${G.mistakes} wrong clicks`,
        G.level < SCENES.length - 1 ? 'The next glasshouse awaits.' : 'Every glasshouse restored — tour complete!',
      ]
    : [
        `You found ${G.found.size} of ${sc.diffs.length} in ${sc.name}.`,
        'The white rings show what hid from you.',
      ];
  ctx.fillStyle = 'rgba(8,18,13,0.55)';
  ctx.fillRect(0, 0, W, H);
  const w = 620;
  const h = won ? 430 : 380;
  const x = (W - w) / 2;
  const y = (H - h) / 2;
  rr(x, y, w, h, 24);
  ctx.fillStyle = '#fdf6dd'; ctx.fill();
  ctx.strokeStyle = '#c9973f'; ctx.lineWidth = 4; ctx.stroke();
  text(won ? '✿  Glasshouse Restored  ✿' : 'The Clock Ran Out',
    W / 2, y + 58, `700 40px ${SERIF}`, '#2c4a38');
  if (won) starRow(W / 2, y + 128, G.stars, 32);
  lines.forEach((ln, i) => {
    text(ln, W / 2, y + (won ? 196 : 140) + i * 36, `500 21px ${SANS}`, '#4a5a4e');
  });
  const btns = won && G.level < SCENES.length - 1
    ? [['next', 'Next glasshouse →'], ['replay', '↻ Replay'], ['map2', '☰ Map']]
    : [['replay', won ? '↻ Replay' : '↻ Try again'], ['map2', '☰ Glasshouses']];
  const bw = 196;
  const total = btns.length * bw + (btns.length - 1) * 16;
  btns.forEach(([id, label], i) => {
    button(id, W / 2 - total / 2 + i * (bw + 16), y + h - 88, bw, 56, label,
      { primary: i === 0, dark: i > 0, font: 19 });
  });
}

function ensureCoverArt() {
  if (G.coverPanels) return;
  const sc = SCENES[5];
  G.coverPanels = {
    left: paintPanel(sc, new Set()),
    right: paintPanel(sc, new Set(sc.diffs.map((d) => d.id))),
    scene: sc,
  };
  G.thumbs = SCENES.map((s) => paintPanel(s, new Set()));
}

function drawCover(now) {
  ensureCoverArt();
  const { left, right, scene: sc } = G.coverPanels;
  text('THE CLOCKWORK', W / 2, 74, `700 64px ${SERIF}`, '#fdf6dd');
  text('C O N S E R V A T O R Y', W / 2, 132, `700 40px ${SERIF}`, '#ffd166');
  text('Six glasshouses, each with a twin that is not quite identical.',
    W / 2, 172, `italic 21px ${SERIF}`, 'rgba(253,246,221,0.85)');
  // preview panels, smaller, with two found markers and a counter
  const pw = 500;
  const ph = Math.round(pw * PANEL_H / PANEL_W);
  const py = 196;
  const lx = W / 2 - pw - 24;
  const rx = W / 2 + 24;
  for (const [img, x, label] of [[left, lx, 'THE ORIGINAL'], [right, rx, 'THE TWIN']]) {
    rr(x - 7, py - 7, pw + 14, ph + 14, 16);
    ctx.fillStyle = '#2c4a38'; ctx.fill();
    ctx.strokeStyle = '#c9973f'; ctx.lineWidth = 3; ctx.stroke();
    ctx.save();
    rr(x, py, pw, ph, 10); ctx.clip();
    ctx.drawImage(img, x, py, pw, ph);
    ctx.restore();
    rr(x + pw / 2 - 70, py - 28, 140, 25, 12);
    ctx.fillStyle = '#c9973f'; ctx.fill();
    text(label, x + pw / 2, py - 15, `700 14px ${SANS}`, '#2b2110');
  }
  const scale = pw / PANEL_W;
  const demoFound = [sc.diffs[1], sc.diffs[4]];
  for (const x0 of [lx, rx]) {
    for (const d of demoFound) {
      const x = x0 + d.x * scale;
      const y = py + d.y * scale;
      ctx.beginPath(); ctx.arc(x, y, (d.r - 2) * scale, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 5; ctx.stroke();
      ctx.beginPath(); ctx.arc(x + d.r * scale - 6, y - d.r * scale + 6, 12, 0, Math.PI * 2);
      ctx.fillStyle = '#2e9e6b'; ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + d.r * scale - 12, y - d.r * scale + 6);
      ctx.lineTo(x + d.r * scale - 8, y - d.r * scale + 11);
      ctx.lineTo(x + d.r * scale, y - d.r * scale);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.stroke();
    }
  }
  // counter chip between panels
  rr(W / 2 - 62, py + ph / 2 - 34, 124, 68, 18);
  ctx.fillStyle = '#c9973f'; ctx.fill();
  ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 2.5; ctx.stroke();
  text(`${sc.diffs.length - demoFound.length} LEFT`, W / 2, py + ph / 2 - 8,
    `800 27px ${SANS}`, '#2b2110');
  text('to find', W / 2, py + ph / 2 + 18, `600 14px ${SANS}`, 'rgba(43,33,16,0.8)');
  button('play', W / 2 - 150, 640, 300, 58, '✿  Begin the tour', { primary: true, font: 23 });
  button('map', W / 2 + 170, 640, 210, 58, '☰ Glasshouses', { font: 20 });
  text('Mouse or keyboard · hints, combos and a magnifying lens · wrong clicks cost 5 seconds',
    W / 2 - 110, 628, `500 16px ${SANS}`, 'rgba(253,246,221,0.7)');
  void now;
}

function drawMap() {
  ensureCoverArt();
  text('Choose a Glasshouse', W / 2, 66, `700 46px ${SERIF}`, '#fdf6dd');
  text('Every house hides its differences in plain sight. All six are open.',
    W / 2, 106, `italic 19px ${SERIF}`, 'rgba(253,246,221,0.82)');
  const cardW = 380;
  const cardH = 236;
  const gapX = 28;
  const startX = (W - cardW * 3 - gapX * 2) / 2;
  SCENES.forEach((sc, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = startX + col * (cardW + gapX);
    const y = 138 + row * (cardH + 26);
    const hover = G.mouse.x >= x && G.mouse.x <= x + cardW
      && G.mouse.y >= y && G.mouse.y <= y + cardH;
    buttons.push({ id: `level:${i}`, x, y, w: cardW, h: cardH });
    rr(x, y, cardW, cardH, 20);
    ctx.fillStyle = hover ? '#2c4a38' : 'rgba(28,52,39,0.92)';
    ctx.fill();
    ctx.strokeStyle = hover ? '#ffd166' : 'rgba(201,151,63,0.7)';
    ctx.lineWidth = hover ? 3.5 : 2.5;
    ctx.stroke();
    ctx.save();
    rr(x + 14, y + 12, cardW - 28, 136, 12); ctx.clip();
    ctx.drawImage(G.thumbs[i], x + 14, y + 12, cardW - 28, 136);
    ctx.restore();
    text(`${i + 1}. ${sc.name}`, x + cardW / 2, y + 174, `700 23px ${SERIF}`, '#fdf6dd');
    text(`${sc.diffs.length} differences · ${Math.floor(sc.time / 60)}:${String(sc.time % 60).padStart(2, '0')} on the clock`,
      x + cardW / 2, y + 204, `500 16px ${SANS}`, 'rgba(253,246,221,0.78)');
    const prog = G.progress[i];
    rr(x + cardW - 150, y + 20, 136, 30, 15);
    ctx.fillStyle = 'rgba(10,24,17,0.78)'; ctx.fill();
    if (prog && prog.stars) starRow(x + cardW - 82, y + 35, prog.stars, 12);
    else text('not yet restored', x + cardW - 82, y + 36, `italic 14px ${SERIF}`, 'rgba(253,246,221,0.85)');
  });
  button('cover', 40, 652, 170, 48, '← Title', { font: 18 });
  text('Press 1–6 to enter a glasshouse', W / 2, 676,
    `500 16px ${SANS}`, 'rgba(253,246,221,0.65)');
  text(`Tour score ${G.score}`, 1240, 676, `700 18px ${SANS}`, '#ffd166', 'right');
}

function drawParticles(dt) {
  G.particles = G.particles.filter((p) => p.life < p.ttl);
  for (const p of G.particles) {
    p.life += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 340 * dt;
    p.vx *= 0.985;
    const a = Math.max(0, 1 - p.life / p.ttl);
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.globalAlpha = a;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  const now = performance.now();
  G.floaters = G.floaters.filter((f) => now - f.at < 1300);
  for (const f of G.floaters) {
    const t = (now - f.at) / 1300;
    ctx.globalAlpha = 1 - t;
    text(f.text, f.x, f.y - t * 46, `800 23px ${SANS}`, f.color);
    ctx.globalAlpha = 1;
  }
}

// ---------------------------------------------------------------- loop

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  buttons = [];
  if (G.screen === 'play' && !G.paused && !G.finished && !shotMode) {
    G.timeLeft -= dt;
    const secs = Math.ceil(G.timeLeft);
    if (secs !== G.lastTickSecond) {
      G.lastTickSecond = secs;
      if (secs <= 10 && secs > 0) sfxTick();
    }
    if (G.timeLeft <= 0) {
      G.timeLeft = 0;
      finishLevel(false);
    }
  }
  backdrop();
  if (G.screen === 'cover') drawCover(now);
  else if (G.screen === 'map') drawMap();
  else drawPlay(now);
  drawParticles(dt);
  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------- input

function toLogical(evt) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (evt.clientX - rect.left) / rect.width * W,
    y: (evt.clientY - rect.top) / rect.height * H,
  };
}

function handleButton(id) {
  ensureAudio();
  if (id === 'play') { sfxClick(); startLevel(0); }
  else if (id === 'map' || id === 'map2') { sfxClick(); G.screen = 'map'; G.paused = false; }
  else if (id === 'cover') { sfxClick(); G.screen = 'cover'; }
  else if (id.startsWith('level:')) { sfxClick(); startLevel(Number(id.slice(6))); }
  else if (id === 'hint') useHint();
  else if (id === 'pause') { G.paused = !G.paused; sfxClick(); }
  else if (id === 'resume') { G.paused = false; sfxClick(); }
  else if (id === 'sound') { setMuted(!isMuted()); if (!isMuted()) sfxClick(); }
  else if (id === 'lens') { G.lens = !G.lens; sfxClick(); }
  else if (id === 'restart' || id === 'replay') { sfxClick(); startLevel(G.level); }
  else if (id === 'next') { sfxClick(); startLevel(Math.min(SCENES.length - 1, G.level + 1)); }
}

canvas.addEventListener('pointermove', (evt) => {
  G.mouse = toLogical(evt);
});

canvas.addEventListener('pointerdown', (evt) => {
  ensureAudio();
  const p = toLogical(evt);
  G.mouse = p;
  const btn = [...buttons].reverse().find((b) =>
    p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (btn) { handleButton(btn.id); return; }
  if (G.screen !== 'play') return;
  for (const [side, origin] of [['left', LEFT], ['right', RIGHT]]) {
    if (p.x >= origin.x && p.x <= origin.x + PANEL_W
      && p.y >= origin.y && p.y <= origin.y + PANEL_H) {
      G.reticle.side = side;
      G.reticle.x = p.x - origin.x;
      G.reticle.y = p.y - origin.y;
      markAt(side, p.x - origin.x, p.y - origin.y);
      return;
    }
  }
});

window.addEventListener('keydown', (evt) => {
  const key = evt.key;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(key)) evt.preventDefault();
  ensureAudio();
  if (key === 'm' || key === 'M') { setMuted(!isMuted()); return; }
  if (G.screen === 'cover') {
    if (key === 'Enter' || key === ' ') startLevel(0);
    return;
  }
  if (G.screen === 'map') {
    const n = Number(key);
    if (n >= 1 && n <= SCENES.length) startLevel(n - 1);
    if (key === 'Escape') G.screen = 'cover';
    return;
  }
  // play screen
  if (key === 'h' || key === 'H') { useHint(); return; }
  if (key === 'l' || key === 'L') { G.lens = !G.lens; return; }
  if (key === 'p' || key === 'P' || key === 'Escape') {
    if (!G.finished) G.paused = !G.paused;
    return;
  }
  if (G.finished) {
    if (key === 'Enter') {
      if (G.finished === 'win' && G.level < SCENES.length - 1) startLevel(G.level + 1);
      else startLevel(G.level);
    }
    return;
  }
  const step = evt.shiftKey ? 42 : 16;
  const r = G.reticle;
  if (key.startsWith('Arrow') || 'wasdWASD'.includes(key)) {
    r.active = true;
    if (key === 'ArrowLeft' || key === 'a' || key === 'A') r.x -= step;
    if (key === 'ArrowRight' || key === 'd' || key === 'D') r.x += step;
    if (key === 'ArrowUp' || key === 'w' || key === 'W') r.y -= step;
    if (key === 'ArrowDown' || key === 's' || key === 'S') r.y += step;
    if (r.x < 0) {
      if (r.side === 'right') { r.side = 'left'; r.x += PANEL_W; }
      else r.x = 0;
    }
    if (r.x > PANEL_W) {
      if (r.side === 'left') { r.side = 'right'; r.x -= PANEL_W; }
      else r.x = PANEL_W;
    }
    r.y = Math.max(0, Math.min(PANEL_H, r.y));
    return;
  }
  if (key === 'Enter' || key === ' ') {
    r.active = true;
    markAt(r.side, r.x, r.y);
  }
});

// ---------------------------------------------------------------- shots
// Deterministic poses for screenshots: ?shot=cover|play|map|win
// Optional: &level=2 (1-based), &found=3.
function setupShot() {
  if (!shotMode) return;
  const level = Math.max(0, Math.min(SCENES.length - 1,
    (Number(params.get('level')) || 3) - 1));
  if (shotMode === 'cover') {
    G.screen = 'cover';
  } else if (shotMode === 'map') {
    G.progress = { 0: { stars: 3 }, 1: { stars: 2 } };
    G.score = 2450;
    G.screen = 'map';
  } else if (shotMode === 'play' || shotMode === 'win') {
    startLevel(level);
    const want = shotMode === 'win' ? scene().diffs.length
      : Math.min(scene().diffs.length - 2, Number(params.get('found')) || 3);
    for (let i = 0; i < want; i++) G.found.add(scene().diffs[i].id);
    G.combo = 3;
    G.bestCombo = 4;
    G.levelScore = want * 125;
    G.timeLeft = Math.round(G.timeTotal * 0.58);
    G.message = '';
    G.messageUntil = 0;
    if (shotMode === 'win') {
      G.mistakes = 1;
      G.hintsUsed = 1;
      finishLevel(true);
      G.particles = [];
    }
  }
}

setupShot();
announce('The Clockwork Conservatory. Press Enter or click Begin the tour.');
requestAnimationFrame(frame);

// Small handle for automated play-testing; harmless in normal play.
window.__conservatory = {
  get state() {
    return {
      screen: G.screen,
      level: G.level,
      found: G.found.size,
      total: scene().diffs.length,
      remaining: remaining(),
      timeLeft: G.timeLeft,
      score: G.score + G.levelScore,
      combo: G.combo,
      mistakes: G.mistakes,
      hints: G.hints,
      paused: G.paused,
      finished: G.finished,
      stars: G.stars,
      lens: G.lens,
      muted: isMuted(),
    };
  },
  diffs: () => scene().diffs.map((d) => ({ ...d, found: G.found.has(d.id) })),
  startLevel,
  markAt,
  useHint,
  panelOrigin: (side) => (side === 'left' ? { ...LEFT } : { ...RIGHT }),
  scenes: SCENES.map((s) => ({ name: s.name, diffs: s.diffs.length, time: s.time })),
};

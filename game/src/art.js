// The Clockwork Conservatory — procedural scene art.
// Every panel is painted by code: a left panel with no changes and a right
// panel where a set of named differences is switched on. A seeded generator
// makes the foliage identical in both panels, so only the listed
// differences ever move.

export const PANEL_W = 560;
export const PANEL_H = 460;

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TAU = Math.PI * 2;

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function circ(c, x, y, r, fill) {
  c.beginPath(); c.arc(x, y, r, 0, TAU);
  if (fill) { c.fillStyle = fill; c.fill(); }
}

function ell(c, x, y, rx, ry, rot, fill) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU);
  if (fill) { c.fillStyle = fill; c.fill(); }
}

function line(c, x1, y1, x2, y2, color, w) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
  c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.stroke();
}

function skyGrad(c, top, mid, low) {
  const g = c.createLinearGradient(0, 0, 0, PANEL_H);
  g.addColorStop(0, top); g.addColorStop(0.55, mid); g.addColorStop(1, low);
  c.fillStyle = g; c.fillRect(0, 0, PANEL_W, PANEL_H);
}

// The glasshouse shell: arched panes, mullions and a tiled floor.
function glasshouse(c, pal, opts = {}) {
  skyGrad(c, pal.sky[0], pal.sky[1], pal.sky[2]);
  // distant tree silhouettes outside the glass
  c.fillStyle = pal.outside;
  for (let i = 0; i < 9; i++) {
    const x = 18 + i * 66;
    ell(c, x, 150 + (i % 3) * 26, 52, 92, 0, pal.outside);
    c.fillRect(x - 5, 210, 10, 130);
  }
  // arched window frames
  c.strokeStyle = pal.frame; c.lineWidth = 7;
  for (let i = 0; i < 4; i++) {
    const x = 26 + i * 138;
    c.beginPath();
    c.moveTo(x, 356); c.lineTo(x, 150);
    c.arc(x + 59, 150, 59, Math.PI, 0);
    c.lineTo(x + 118, 356);
    c.stroke();
    line(c, x + 59, 92, x + 59, 356, pal.frame, 4);
    line(c, x + 2, 214, x + 116, 214, pal.frame, 3);
    line(c, x + 2, 292, x + 116, 292, pal.frame, 3);
  }
  // glass sheen
  c.fillStyle = 'rgba(255,255,255,0.10)';
  c.beginPath();
  c.moveTo(60, 460); c.lineTo(210, 0); c.lineTo(300, 0); c.lineTo(170, 460);
  c.closePath(); c.fill();
  c.beginPath();
  c.moveTo(360, 460); c.lineTo(490, 0); c.lineTo(540, 0); c.lineTo(430, 460);
  c.closePath(); c.fill();
  if (opts.rosePane) {
    c.fillStyle = 'rgba(255,110,150,0.45)';
    c.fillRect(88, 216, 54, 74);
  }
  // floor
  const fg = c.createLinearGradient(0, 356, 0, PANEL_H);
  fg.addColorStop(0, pal.floor[0]); fg.addColorStop(1, pal.floor[1]);
  c.fillStyle = fg; c.fillRect(0, 356, PANEL_W, PANEL_H - 356);
  c.strokeStyle = 'rgba(0,0,0,0.18)'; c.lineWidth = 2;
  for (let i = 0; i <= 8; i++) line(c, i * 70, 356, i * 70 - 26, PANEL_H, 'rgba(0,0,0,0.16)', 2);
  line(c, 0, 388, PANEL_W, 388, 'rgba(0,0,0,0.16)', 2);
  line(c, 0, 424, PANEL_W, 424, 'rgba(0,0,0,0.16)', 2);
  c.fillStyle = pal.frame; c.fillRect(0, 350, PANEL_W, 8);
}

function leaf(c, x, y, len, ang, color, curl = 0.35) {
  c.save(); c.translate(x, y); c.rotate(ang);
  c.beginPath();
  c.moveTo(0, 0);
  c.quadraticCurveTo(len * 0.5, -len * curl, len, 0);
  c.quadraticCurveTo(len * 0.5, len * curl * 0.55, 0, 0);
  c.fillStyle = color; c.fill();
  line(c, 2, 0, len * 0.92, 0, 'rgba(0,0,0,0.22)', 1.6);
  c.restore();
}

function fern(c, x, y, s, colors, rng, fronds = 9) {
  for (let i = 0; i < fronds; i++) {
    const ang = -Math.PI / 2 + (i / (fronds - 1) - 0.5) * 2.1 + (rng() - 0.5) * 0.15;
    const len = s * (0.75 + rng() * 0.45);
    const col = colors[i % colors.length];
    // stem
    const ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len + len * 0.22;
    c.beginPath(); c.moveTo(x, y);
    c.quadraticCurveTo(x + Math.cos(ang) * len * 0.6, y + Math.sin(ang) * len * 0.6, ex, ey);
    c.strokeStyle = col; c.lineWidth = 3; c.stroke();
    for (let k = 2; k < 9; k++) {
      const t = k / 9;
      const px = x + Math.cos(ang) * len * t;
      const py = y + Math.sin(ang) * len * t + len * 0.22 * t * t;
      const ll = s * 0.24 * (1 - t * 0.65);
      leaf(c, px, py, ll, ang - 0.85, col, 0.3);
      leaf(c, px, py, ll, ang + 0.85, col, 0.3);
    }
  }
}

function palm(c, x, y, s, colors, rng, trunk = '#7a5a3a') {
  c.beginPath();
  c.moveTo(x - 9, y);
  c.quadraticCurveTo(x - 16, y - s * 0.55, x + 6, y - s);
  c.lineTo(x + 20, y - s);
  c.quadraticCurveTo(x + 4, y - s * 0.5, x + 12, y);
  c.closePath(); c.fillStyle = trunk; c.fill();
  c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 2;
  for (let i = 1; i < 7; i++) {
    const ty = y - (s / 7) * i;
    line(c, x - 8 + i * 1.6, ty, x + 13, ty - 4, 'rgba(0,0,0,0.22)', 2);
  }
  const tx = x + 13, ty = y - s;
  for (let i = 0; i < 9; i++) {
    const ang = Math.PI * (0.05 + i * 0.115) + (rng() - 0.5) * 0.1;
    const len = s * (0.62 + rng() * 0.25);
    const ex = tx - Math.cos(ang) * len, ey = ty - Math.sin(ang) * len * 0.62 + len * 0.34;
    c.beginPath(); c.moveTo(tx, ty);
    c.quadraticCurveTo(tx - Math.cos(ang) * len * 0.55, ty - Math.sin(ang) * len * 0.75, ex, ey);
    c.strokeStyle = colors[i % colors.length]; c.lineWidth = 5; c.lineCap = 'round'; c.stroke();
    for (let k = 3; k < 10; k++) {
      const t = k / 10;
      const px = tx - Math.cos(ang) * len * t;
      const py = ty - Math.sin(ang) * len * 0.62 * t + len * 0.34 * t * t;
      leaf(c, px, py, s * 0.13 * (1 - t * 0.5), Math.atan2(ey - ty, ex - tx) + 0.8, colors[(i + 1) % colors.length], 0.25);
    }
  }
  return { tx, ty };
}

function pot(c, x, y, w, h, body, stripe) {
  c.beginPath();
  c.moveTo(x - w / 2, y); c.lineTo(x + w / 2, y);
  c.lineTo(x + w / 2 - 9, y + h); c.lineTo(x - w / 2 + 9, y + h);
  c.closePath(); c.fillStyle = body; c.fill();
  rr(c, x - w / 2 - 5, y - 12, w + 10, 16, 5); c.fillStyle = body; c.fill();
  c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(x - w / 2 - 5, y + 1, w + 10, 4);
  if (stripe) {
    c.fillStyle = stripe;
    c.beginPath();
    c.moveTo(x - w / 2 + 4, y + h * 0.42); c.lineTo(x + w / 2 - 4, y + h * 0.42);
    c.lineTo(x + w / 2 - 7, y + h * 0.62); c.lineTo(x - w / 2 + 7, y + h * 0.62);
    c.closePath(); c.fill();
  }
  ell(c, x, y - 10, w / 2 - 2, 6, 0, '#4a3520');
}

function flower(c, x, y, r, petal, center, petals = 6) {
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * TAU;
    ell(c, x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72, r * 0.62, r * 0.4, a, petal);
  }
  circ(c, x, y, r * 0.42, center);
  circ(c, x - r * 0.12, y - r * 0.12, r * 0.14, 'rgba(255,255,255,0.55)');
}

function orchidStem(c, x, y, h, bloom, rng, blooms = 5) {
  c.beginPath(); c.moveTo(x, y);
  c.quadraticCurveTo(x + 6, y - h * 0.6, x + 26, y - h);
  c.strokeStyle = '#3f7a4a'; c.lineWidth = 3.5; c.stroke();
  leaf(c, x, y - 4, 44, -2.75, '#2e6b3e');
  leaf(c, x + 4, y - 2, 50, -0.35, '#35804a');
  for (let i = 0; i < blooms; i++) {
    const t = i / Math.max(1, blooms - 1);
    const bx = x + 8 + t * 24 + (i % 2 ? 9 : -7);
    const by = y - h * (0.52 + t * 0.48);
    const r = 13 - t * 3.5;
    ell(c, bx - r * 0.7, by, r * 0.75, r * 0.5, -0.5, bloom);
    ell(c, bx + r * 0.7, by, r * 0.75, r * 0.5, 0.5, bloom);
    ell(c, bx, by - r * 0.65, r * 0.55, r * 0.75, 0, bloom);
    ell(c, bx, by + r * 0.55, r * 0.5, r * 0.45, 0, '#fff3f8');
    circ(c, bx, by, r * 0.3, '#8e2a5c');
    circ(c, bx, by + 1, r * 0.15, '#ffd166');
  }
}

function lantern(c, x, y, s, glow, lit = true) {
  line(c, x, y - s * 2.1, x, y - s * 0.85, 'rgba(40,30,20,0.75)', 2.5);
  if (lit) {
    const g = c.createRadialGradient(x, y, 2, x, y, s * 2.4);
    g.addColorStop(0, glow + 'cc'); g.addColorStop(1, glow + '00');
    c.fillStyle = g; circ(c, x, y, s * 2.4, g);
  }
  c.beginPath();
  c.moveTo(x - s * 0.55, y - s * 0.8); c.lineTo(x + s * 0.55, y - s * 0.8);
  c.lineTo(x + s * 0.42, y + s * 0.85); c.lineTo(x - s * 0.42, y + s * 0.85);
  c.closePath();
  c.fillStyle = lit ? glow : '#5a6270'; c.fill();
  c.strokeStyle = '#3a2c1c'; c.lineWidth = 3; c.stroke();
  line(c, x, y - s * 0.8, x, y + s * 0.85, 'rgba(58,44,28,0.8)', 2.5);
  rr(c, x - s * 0.68, y - s * 1.02, s * 1.36, s * 0.26, 4);
  c.fillStyle = '#3a2c1c'; c.fill();
  circ(c, x, y + s * 1.02, s * 0.16, '#c9973f');
  if (lit) ell(c, x, y + s * 0.1, s * 0.17, s * 0.34, 0, '#fff7d6');
}

function butterfly(c, x, y, s, wing, spot) {
  ell(c, x - s * 0.55, y - s * 0.3, s * 0.62, s * 0.42, -0.65, wing);
  ell(c, x + s * 0.55, y - s * 0.3, s * 0.62, s * 0.42, 0.65, wing);
  ell(c, x - s * 0.48, y + s * 0.38, s * 0.5, s * 0.36, 0.6, wing);
  ell(c, x + s * 0.48, y + s * 0.38, s * 0.5, s * 0.36, -0.6, wing);
  circ(c, x - s * 0.62, y - s * 0.38, s * 0.16, spot);
  circ(c, x + s * 0.62, y - s * 0.38, s * 0.16, spot);
  ell(c, x, y, s * 0.14, s * 0.62, 0, '#2b2135');
  circ(c, x, y - s * 0.66, s * 0.2, '#2b2135');
  c.beginPath(); c.moveTo(x, y - s * 0.8);
  c.quadraticCurveTo(x - s * 0.5, y - s * 1.25, x - s * 0.72, y - s * 1.1);
  c.moveTo(x, y - s * 0.8);
  c.quadraticCurveTo(x + s * 0.5, y - s * 1.25, x + s * 0.72, y - s * 1.1);
  c.strokeStyle = '#2b2135'; c.lineWidth = 2; c.stroke();
}

function bird(c, x, y, s, body, belly, flip = 1) {
  c.save(); c.translate(x, y); c.scale(flip, 1);
  // tail
  c.beginPath();
  c.moveTo(-s * 0.7, s * 0.1); c.lineTo(-s * 1.55, s * 0.75); c.lineTo(-s * 1.3, s * 0.95);
  c.lineTo(-s * 0.55, s * 0.45); c.closePath();
  c.fillStyle = body; c.fill();
  ell(c, 0, 0, s * 0.95, s * 0.72, -0.25, body);
  ell(c, s * 0.22, s * 0.28, s * 0.62, s * 0.44, -0.25, belly);
  ell(c, -s * 0.12, -s * 0.12, s * 0.66, s * 0.36, -0.5, 'rgba(0,0,0,0.18)');
  circ(c, s * 0.78, -s * 0.55, s * 0.5, body);
  c.beginPath();
  c.moveTo(s * 1.2, -s * 0.62); c.lineTo(s * 1.72, -s * 0.42); c.lineTo(s * 1.18, -s * 0.3);
  c.closePath(); c.fillStyle = '#e8a13a'; c.fill();
  circ(c, s * 0.9, -s * 0.66, s * 0.13, '#1c1626');
  circ(c, s * 0.94, -s * 0.7, s * 0.045, '#fff');
  // crest
  c.beginPath();
  c.moveTo(s * 0.55, -s * 0.98); c.quadraticCurveTo(s * 0.3, -s * 1.5, s * 0.02, -s * 1.42);
  c.quadraticCurveTo(s * 0.42, -s * 1.2, s * 0.72, -s * 1.02);
  c.closePath(); c.fillStyle = belly; c.fill();
  line(c, -s * 0.1, s * 0.68, -s * 0.1, s * 1.02, '#8a6a3a', 2.5);
  line(c, s * 0.3, s * 0.66, s * 0.3, s * 1.02, '#8a6a3a', 2.5);
  c.restore();
}

function gear(c, x, y, r, teeth, color, hole, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot);
  c.fillStyle = color;
  for (let i = 0; i < teeth; i++) {
    c.save(); c.rotate((i / teeth) * TAU);
    rr(c, -r * 0.16, -r * 1.22, r * 0.32, r * 0.42, 3); c.fill();
    c.restore();
  }
  circ(c, 0, 0, r, color);
  circ(c, 0, 0, r * 0.72, 'rgba(0,0,0,0.14)');
  circ(c, 0, 0, r * 0.34, hole);
  circ(c, 0, 0, r * 0.15, color);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.4;
    circ(c, Math.cos(a) * r * 0.53, Math.sin(a) * r * 0.53, r * 0.11, hole);
  }
  c.restore();
}

function clockFace(c, x, y, r, hourAng, minAng, face = '#f7ecd2') {
  circ(c, x, y, r + 6, '#8a6428');
  circ(c, x, y, r, face);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    line(c, x + Math.cos(a) * r * 0.82, y + Math.sin(a) * r * 0.82,
      x + Math.cos(a) * r * 0.94, y + Math.sin(a) * r * 0.94, '#5a4426', i % 3 === 0 ? 4 : 2);
  }
  line(c, x, y, x + Math.cos(hourAng) * r * 0.52, y + Math.sin(hourAng) * r * 0.52, '#33270f', 6);
  line(c, x, y, x + Math.cos(minAng) * r * 0.78, y + Math.sin(minAng) * r * 0.78, '#33270f', 4);
  circ(c, x, y, 5, '#8a6428');
}

function stringLights(c, y, sag, bulbs, offIndex = -1) {
  c.beginPath(); c.moveTo(-6, y);
  c.quadraticCurveTo(PANEL_W / 2, y + sag * 2, PANEL_W + 6, y - 6);
  c.strokeStyle = 'rgba(30,24,18,0.8)'; c.lineWidth = 2.5; c.stroke();
  const cols = ['#ffd166', '#ff8fab', '#8ecae6', '#b7e4a8', '#ffb703'];
  for (let i = 0; i < bulbs; i++) {
    const t = (i + 0.5) / bulbs;
    const x = -6 + (PANEL_W + 12) * t;
    const yy = (1 - t) * (1 - t) * y + 2 * (1 - t) * t * (y + sag * 2) + t * t * (y - 6);
    line(c, x, yy, x, yy + 10, 'rgba(30,24,18,0.8)', 2);
    if (i === offIndex) {
      circ(c, x, yy + 17, 7, '#6b7280');
    } else {
      const g = c.createRadialGradient(x, yy + 17, 1, x, yy + 17, 20);
      g.addColorStop(0, cols[i % cols.length] + 'dd');
      g.addColorStop(1, cols[i % cols.length] + '00');
      circ(c, x, yy + 17, 20, g);
      circ(c, x, yy + 17, 7, cols[i % cols.length]);
      circ(c, x - 2, yy + 14, 2.2, '#fff');
    }
  }
}

function bench(c, x, y, w, wood, cushion) {
  rr(c, x - w / 2, y - 46, w, 13, 6); c.fillStyle = wood; c.fill();
  rr(c, x - w / 2, y - 26, w, 11, 5); c.fillStyle = wood; c.fill();
  if (cushion) { rr(c, x - w / 2 + 8, y - 14, w - 16, 15, 7); c.fillStyle = cushion; c.fill(); }
  rr(c, x - w / 2 - 4, y, w + 8, 12, 5); c.fillStyle = wood; c.fill();
  c.fillStyle = '#3c2d1e';
  c.fillRect(x - w / 2 + 8, y + 12, 9, 34);
  c.fillRect(x + w / 2 - 17, y + 12, 9, 34);
  line(c, x - w / 2 + 4, y - 46, x - w / 2 + 4, y + 2, '#3c2d1e', 7);
  line(c, x + w / 2 - 4, y - 46, x + w / 2 - 4, y + 2, '#3c2d1e', 7);
}

function sign(c, x, y, text, board = '#5d4226', ink = '#ffe9bd') {
  line(c, x - 26, y + 16, x - 26, y + 58, '#4a3520', 6);
  line(c, x + 26, y + 16, x + 26, y + 58, '#4a3520', 6);
  rr(c, x - 62, y - 20, 124, 40, 8); c.fillStyle = board; c.fill();
  c.strokeStyle = 'rgba(255,233,189,0.65)'; c.lineWidth = 2;
  rr(c, x - 56, y - 14, 112, 28, 6); c.stroke();
  c.fillStyle = ink;
  c.font = '700 17px Georgia, serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(text, x, y + 1);
}

function wateringCan(c, x, y, body) {
  rr(c, x - 30, y - 26, 60, 44, 9); c.fillStyle = body; c.fill();
  c.beginPath();
  c.moveTo(x + 26, y - 8); c.lineTo(x + 62, y - 34); c.lineTo(x + 70, y - 24);
  c.lineTo(x + 30, y + 8); c.closePath(); c.fillStyle = body; c.fill();
  ell(c, x + 67, y - 30, 10, 7, -0.7, body);
  c.beginPath(); c.arc(x - 32, y - 4, 17, Math.PI * 0.4, Math.PI * 1.55);
  c.strokeStyle = body; c.lineWidth = 7; c.stroke();
  c.beginPath(); c.arc(x, y - 26, 20, Math.PI, 0);
  c.strokeStyle = body; c.lineWidth = 6; c.stroke();
  ell(c, x, y - 26, 15, 4.5, 0, 'rgba(0,0,0,0.3)');
  c.fillStyle = 'rgba(255,255,255,0.35)';
  rr(c, x - 22, y - 18, 10, 30, 5); c.fill();
}

function mushroom(c, x, y, s, cap) {
  rr(c, x - s * 0.22, y - s * 0.55, s * 0.44, s * 0.55, s * 0.18);
  c.fillStyle = '#f3e5cf'; c.fill();
  c.beginPath(); c.arc(x, y - s * 0.5, s * 0.72, Math.PI, 0); c.closePath();
  c.fillStyle = cap; c.fill();
  circ(c, x - s * 0.34, y - s * 0.86, s * 0.13, 'rgba(255,255,255,0.85)');
  circ(c, x + s * 0.2, y - s * 1.02, s * 0.16, 'rgba(255,255,255,0.85)');
  circ(c, x + s * 0.48, y - s * 0.72, s * 0.1, 'rgba(255,255,255,0.85)');
}

function hangingBasket(c, x, y, colors, rng, blooms) {
  line(c, x - 30, y - 64, x, y - 6, 'rgba(40,30,20,0.7)', 2.5);
  line(c, x + 30, y - 64, x, y - 6, 'rgba(40,30,20,0.7)', 2.5);
  line(c, x, y - 92, x, y - 64, 'rgba(40,30,20,0.7)', 2.5);
  for (let i = 0; i < 12; i++) {
    const a = -Math.PI / 2 + (i / 11 - 0.5) * 2.4;
    leaf(c, x, y - 8, 46 + rng() * 22, a, colors[i % colors.length], 0.4);
  }
  c.beginPath(); c.arc(x, y - 6, 40, 0, Math.PI); c.closePath();
  c.fillStyle = '#8a5a34'; c.fill();
  c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 2;
  for (let i = -2; i <= 2; i++) line(c, x + i * 15, y - 6, x + i * 11, y + 30, 'rgba(0,0,0,0.3)', 2);
  for (let i = 0; i < blooms.length; i++) {
    flower(c, x + blooms[i][0], y + blooms[i][1], 10, blooms[i][2], '#ffd166', 5);
  }
}

function vine(c, x, y, len, colors, rng) {
  c.beginPath(); c.moveTo(x, y);
  c.quadraticCurveTo(x + 16, y + len * 0.5, x - 6, y + len);
  c.strokeStyle = colors[0]; c.lineWidth = 3; c.stroke();
  for (let i = 1; i < 8; i++) {
    const t = i / 8;
    leaf(c, x + Math.sin(t * 5) * 10, y + len * t, 26 - t * 8,
      i % 2 ? 0.5 : Math.PI - 0.5, colors[i % colors.length], 0.35);
  }
}

// ---------------------------------------------------------------- scenes
// diffs: { id, x, y, r, label } in panel coordinates. draw(c, D) paints the
// panel; D is the set of difference ids switched on for the right panel.

const sceneFernGrotto = {
  name: 'The Fern Grotto',
  sub: 'Dawn under the old glass',
  time: 150,
  seed: 1103,
  diffs: [
    { id: 'butterfly', x: 148, y: 118, r: 34, label: 'the blue butterfly has flown away' },
    { id: 'lantern', x: 452, y: 104, r: 34, label: 'the lantern burns violet' },
    { id: 'bird', x: 388, y: 196, r: 34, label: 'the robin left its branch' },
    { id: 'pane', x: 114, y: 252, r: 36, label: 'one pane is rose glass' },
    { id: 'flower', x: 322, y: 372, r: 32, label: 'the pink bloom turned white' },
    { id: 'stripe', x: 474, y: 398, r: 34, label: 'the tall pot lost its stripe' },
    { id: 'shroom', x: 84, y: 414, r: 32, label: 'a third toadstool sprouted' },
    { id: 'can', x: 202, y: 412, r: 38, label: 'the watering can is copper now' },
  ],
  draw(c, D) {
    const rng = mulberry(this.seed);
    glasshouse(c, {
      sky: ['#bfe8d8', '#e8f6d8', '#fdf3cf'],
      outside: 'rgba(64,120,92,0.35)',
      frame: '#2e5d4b',
      floor: ['#cbb28a', '#a98a5f'],
    }, { rosePane: D.has('pane') });
    // sun disc behind glass
    circ(c, 470, 84, 34, 'rgba(255,214,120,0.85)');
    circ(c, 470, 84, 48, 'rgba(255,214,120,0.25)');
    stringLights(c, 40, 26, 9);
    vine(c, 24, 0, 150, ['#2e7d52', '#3f9e66'], rng);
    vine(c, 538, 0, 120, ['#2e7d52', '#57b877'], rng);
    // branch with robin
    c.beginPath(); c.moveTo(560, 168);
    c.quadraticCurveTo(470, 196, 356, 214);
    c.strokeStyle = '#6b4a2c'; c.lineWidth = 11; c.lineCap = 'round'; c.stroke();
    leaf(c, 500, 182, 54, -0.5, '#3f9e66');
    leaf(c, 452, 196, 48, 2.9, '#2e7d52');
    leaf(c, 530, 172, 44, -1.1, '#57b877');
    if (!D.has('bird')) bird(c, 388, 196, 21, '#7a5c48', '#e07840', -1);
    if (!D.has('butterfly')) butterfly(c, 148, 118, 21, '#4a7dd6', '#ffe9a8');
    butterfly(c, 258, 82, 14, '#e88bb0', '#fff');
    lantern(c, 452, 104, 21, D.has('lantern') ? '#b388ff' : '#ffb703');
    lantern(c, 66, 150, 15, '#ffd166');
    // ferns and pots along the floor
    fern(c, 96, 420, 118, ['#2e7d52', '#3f9e66', '#57b877'], rng);
    fern(c, 300, 428, 96, ['#276b47', '#3f9e66', '#6fc98a'], rng);
    fern(c, 512, 424, 104, ['#2e7d52', '#4caf74', '#57b877'], rng);
    pot(c, 96, 420, 74, 40, '#b56545', '#e8c39a');
    pot(c, 474, 386, 62, 66, '#7a8b5a', D.has('stripe') ? null : '#f2d492');
    fern(c, 474, 384, 74, ['#3f9e66', '#57b877', '#2e7d52'], rng, 7);
    // flower bed centre
    ell(c, 322, 428, 96, 26, 0, '#5d4226');
    for (let i = 0; i < 14; i++) {
      const fx = 246 + rng() * 152, fy = 398 + rng() * 34;
      leaf(c, fx, fy + 12, 26, -1.2 - rng(), '#3f9e66');
    }
    flower(c, 268, 404, 13, '#e88bb0', '#ffd166');
    flower(c, 322, 372, 16, D.has('flower') ? '#ffffff' : '#ff6b9d', '#ffd166');
    line(c, 322, 386, 322, 424, '#2e7d52', 4);
    flower(c, 372, 408, 12, '#b388ff', '#fff3b0');
    flower(c, 298, 420, 10, '#ffd166', '#e07840');
    flower(c, 350, 424, 10, '#ff8fab', '#fff');
    // toadstools
    mushroom(c, 52, 438, 26, '#d64550');
    mushroom(c, 116, 442, 19, '#e07840');
    if (D.has('shroom')) mushroom(c, 84, 414, 21, '#b388ff');
    wateringCan(c, 202, 412, D.has('can') ? '#b87333' : '#3e7d8c');
    sign(c, 180, 322, 'FERNS');
  },
};

const sceneOrchidArcade = {
  name: 'The Orchid Arcade',
  sub: 'Plum shade and porcelain',
  time: 150,
  seed: 2207,
  diffs: [
    { id: 'bloom', x: 132, y: 238, r: 36, label: 'the orchids bloomed white' },
    { id: 'basket', x: 428, y: 118, r: 40, label: 'a hanging basket is gone' },
    { id: 'bulb', x: 316, y: 66, r: 30, label: 'one festoon bulb went out' },
    { id: 'sign', x: 282, y: 330, r: 40, label: 'the sign lost a letter' },
    { id: 'cat', x: 478, y: 380, r: 36, label: 'the porcelain cat opened its eyes' },
    { id: 'bow', x: 216, y: 392, r: 32, label: 'the ribbon bow changed colour' },
    { id: 'wing', x: 356, y: 206, r: 32, label: 'the butterfly wears teal wings' },
    { id: 'vase', x: 72, y: 402, r: 34, label: 'the vase lost its gold band' },
  ],
  draw(c, D) {
    const rng = mulberry(this.seed);
    glasshouse(c, {
      sky: ['#e6d7f2', '#f7e3ee', '#fff1dc'],
      outside: 'rgba(110,80,140,0.30)',
      frame: '#5b4370',
      floor: ['#d9c2a8', '#b08d63'],
    });
    stringLights(c, 34, 30, 11, D.has('bulb') ? 6 : -1);
    vine(c, 16, 0, 190, ['#6a4a8c', '#8e6bb5'], rng);
    vine(c, 546, 0, 160, ['#6a4a8c', '#7d5aa0'], rng);
    if (!D.has('basket')) {
      hangingBasket(c, 428, 118, ['#3f7a4a', '#57a05e', '#2e6b3e'], rng,
        [[-30, -22, '#ff8fab'], [4, -34, '#e88bb0'], [32, -18, '#ffd166'], [-6, -8, '#ff6b9d']]);
    }
    hangingBasket(c, 92, 96, ['#3f7a4a', '#6fbf73', '#2e6b3e'], rng,
      [[-26, -20, '#b388ff'], [10, -32, '#ff8fab'], [30, -12, '#fff']]);
    // orchid table left
    rr(c, 44, 330, 190, 14, 6); c.fillStyle = '#6b4a2c'; c.fill();
    c.fillRect(58, 344, 10, 76); c.fillRect(208, 344, 10, 76);
    pot(c, 100, 330, 54, 34, '#e8e0f0', '#b388ff');
    orchidStem(c, 96, 322, 118, D.has('bloom') ? '#ffffff' : '#e88bb0', rng);
    pot(c, 176, 330, 48, 30, '#d64550', '#ffd166');
    orchidStem(c, 172, 324, 92, '#b388ff', rng, 4);
    // orchids right
    pot(c, 452, 424, 66, 40, '#5b8c7a', '#f2d492');
    orchidStem(c, 448, 416, 128, '#ff8fab', rng);
    fern(c, 356, 430, 84, ['#3f7a4a', '#57a05e', '#6fbf73'], rng, 8);
    pot(c, 356, 430, 60, 32, '#8a5a34', '#e8c39a');
    butterfly(c, 356, 206, 19, D.has('wing') ? '#2aa8a0' : '#e07840', '#fff3b0');
    butterfly(c, 238, 140, 13, '#b388ff', '#fff');
    // vase with ribbon
    c.beginPath();
    c.moveTo(52, 376); c.quadraticCurveTo(40, 420, 58, 446);
    c.lineTo(88, 446); c.quadraticCurveTo(106, 420, 94, 376);
    c.closePath(); c.fillStyle = '#7fb3d9'; c.fill();
    ell(c, 73, 376, 21, 6, 0, '#5b8ab5');
    if (!D.has('vase')) { c.fillStyle = '#ffd166'; c.fillRect(46, 398, 54, 9); }
    flower(c, 58, 348, 13, '#ff6b9d', '#ffd166');
    flower(c, 88, 340, 12, '#e88bb0', '#fff3b0');
    line(c, 66, 360, 70, 378, '#3f7a4a', 3.5);
    line(c, 84, 352, 78, 378, '#3f7a4a', 3.5);
    // gift box with bow
    rr(c, 182, 398, 68, 48, 6); c.fillStyle = '#8e6bb5'; c.fill();
    rr(c, 176, 386, 80, 18, 6); c.fillStyle = '#7d5aa0'; c.fill();
    c.fillStyle = D.has('bow') ? '#2aa8a0' : '#ff6b9d';
    c.fillRect(209, 386, 14, 60);
    ell(c, 198, 380, 17, 10, -0.6, D.has('bow') ? '#2aa8a0' : '#ff6b9d');
    ell(c, 234, 380, 17, 10, 0.6, D.has('bow') ? '#2aa8a0' : '#ff6b9d');
    circ(c, 216, 384, 8, D.has('bow') ? '#1f7a74' : '#d64550');
    sign(c, 282, 330, D.has('sign') ? 'ORCHD' : 'ORCHID');
    // porcelain cat on a plinth
    rr(c, 442, 414, 74, 34, 6); c.fillStyle = '#cbb28a'; c.fill();
    rr(c, 442, 414, 74, 34, 6); c.fillStyle = '#c9b8a3'; c.fill();
    ell(c, 478, 392, 26, 24, 0, '#f4efe8');
    circ(c, 478, 362, 19, '#f4efe8');
    c.beginPath();
    c.moveTo(463, 350); c.lineTo(460, 332); c.lineTo(474, 344); c.closePath();
    c.moveTo(493, 350); c.lineTo(496, 332); c.lineTo(482, 344); c.closePath();
    c.fillStyle = '#f4efe8'; c.fill();
    c.beginPath();
    c.moveTo(466, 348); c.lineTo(464, 338); c.lineTo(472, 345); c.closePath();
    c.moveTo(490, 348); c.lineTo(492, 338); c.lineTo(484, 345); c.closePath();
    c.fillStyle = '#ffb3c6'; c.fill();
    if (D.has('cat')) {
      circ(c, 471, 362, 3.4, '#2b2135'); circ(c, 485, 362, 3.4, '#2b2135');
    } else {
      c.beginPath(); c.arc(471, 360, 4.5, 0.15 * Math.PI, 0.85 * Math.PI);
      c.arc(485, 360, 4.5, 0.15 * Math.PI, 0.85 * Math.PI);
      c.strokeStyle = '#2b2135'; c.lineWidth = 2.4; c.stroke();
    }
    ell(c, 478, 369, 3.4, 2.4, 0, '#e88bb0');
    c.beginPath(); c.arc(504, 404, 15, -0.4, 1.9);
    c.strokeStyle = '#f4efe8'; c.lineWidth = 9; c.stroke();
    circ(c, 478, 384, 6, '#ffd166');
  },
};

function koi(c, x, y, s, ang, body, patch) {
  c.save(); c.translate(x, y); c.rotate(ang);
  c.beginPath();
  c.moveTo(-s, 0); c.quadraticCurveTo(-s * 0.2, -s * 0.42, s * 0.75, -s * 0.18);
  c.quadraticCurveTo(s * 1.05, 0, s * 0.75, s * 0.18);
  c.quadraticCurveTo(-s * 0.2, s * 0.42, -s, 0);
  c.closePath(); c.fillStyle = body; c.fill();
  ell(c, s * 0.15, -s * 0.05, s * 0.34, s * 0.2, 0.3, patch);
  ell(c, -s * 0.45, s * 0.08, s * 0.22, s * 0.14, -0.2, patch);
  c.beginPath();
  c.moveTo(-s * 0.95, 0); c.lineTo(-s * 1.5, -s * 0.42);
  c.quadraticCurveTo(-s * 1.25, 0, -s * 1.5, s * 0.42);
  c.closePath(); c.fillStyle = patch; c.globalAlpha = 0.75; c.fill(); c.globalAlpha = 1;
  ell(c, s * 0.1, -s * 0.38, s * 0.3, s * 0.13, -0.6, patch);
  circ(c, s * 0.72, -s * 0.1, s * 0.07, '#1c2a33');
  c.restore();
}

const sceneKoiAtrium = {
  name: 'The Koi Atrium',
  sub: 'Still water, bright fish',
  time: 165,
  seed: 3311,
  diffs: [
    { id: 'koi', x: 190, y: 392, r: 40, label: 'the orange koi turned gold' },
    { id: 'lily', x: 402, y: 368, r: 34, label: 'the lotus flower closed away' },
    { id: 'frog', x: 96, y: 352, r: 32, label: 'the frog hopped off' },
    { id: 'lantern', x: 488, y: 300, r: 36, label: 'the stone lantern went dark' },
    { id: 'dragonfly', x: 318, y: 150, r: 34, label: 'the dragonfly vanished' },
    { id: 'bamboo', x: 66, y: 150, r: 36, label: 'a bamboo stalk lost its leaves' },
    { id: 'ripple', x: 452, y: 420, r: 36, label: 'extra ripples spread out' },
    { id: 'heron', x: 420, y: 190, r: 38, label: 'the heron tucked its crest' },
  ],
  draw(c, D) {
    const rng = mulberry(this.seed);
    glasshouse(c, {
      sky: ['#a8d8ea', '#d8f0e8', '#fdf6d8'],
      outside: 'rgba(52,110,120,0.32)',
      frame: '#2c5f6b',
      floor: ['#b8c4ae', '#8fa382'],
    });
    stringLights(c, 36, 24, 9);
    // bamboo cluster left
    for (let i = 0; i < 5; i++) {
      const bx = 34 + i * 26;
      const top = 66 + (i % 3) * 30;
      c.fillStyle = i % 2 ? '#5a9e6f' : '#6fbf73';
      rr(c, bx - 7, top, 14, 356 - top, 7); c.fill();
      c.fillStyle = 'rgba(0,0,0,0.22)';
      for (let y = top + 44; y < 350; y += 52) c.fillRect(bx - 7, y, 14, 4);
      if (!(D.has('bamboo') && i === 2)) {
        for (let k = 0; k < 5; k++) {
          leaf(c, bx, top + 16 + k * 30, 42, k % 2 ? -0.5 : Math.PI + 0.5, '#3f8c57', 0.3);
        }
      }
    }
    // heron statue on rocks right
    ell(c, 420, 330, 74, 30, 0, '#8d99a6');
    ell(c, 384, 344, 46, 22, 0, '#7c8a99');
    ell(c, 462, 346, 42, 20, 0, '#9aa7b4');
    line(c, 424, 322, 424, 268, '#5a6b7a', 6);
    line(c, 440, 322, 436, 272, '#5a6b7a', 6);
    ell(c, 428, 246, 46, 30, -0.35, '#dfe9f2');
    ell(c, 414, 238, 34, 20, -0.5, '#b9cbdd');
    c.beginPath();
    c.moveTo(462, 232); c.quadraticCurveTo(492, 206, 486, 176);
    c.strokeStyle = '#dfe9f2'; c.lineWidth = 15; c.lineCap = 'round'; c.stroke();
    ell(c, 484, 170, 17, 12, -0.4, '#dfe9f2');
    c.beginPath();
    c.moveTo(497, 166); c.lineTo(540, 178); c.lineTo(496, 178); c.closePath();
    c.fillStyle = '#e8a13a'; c.fill();
    circ(c, 488, 166, 3.4, '#1c2a33');
    if (!D.has('heron')) {
      c.beginPath();
      c.moveTo(472, 160); c.quadraticCurveTo(448, 138, 430, 146);
      c.quadraticCurveTo(452, 152, 466, 168); c.closePath();
      c.fillStyle = '#33475b'; c.fill();
    }
    c.beginPath();
    c.moveTo(388, 232); c.lineTo(348, 262); c.lineTo(396, 266); c.closePath();
    c.fillStyle = '#8fb0c9'; c.fill();
    // dragonfly
    if (!D.has('dragonfly')) {
      ell(c, 300, 138, 30, 8, -0.5, 'rgba(190,230,255,0.75)');
      ell(c, 338, 138, 30, 8, 0.5, 'rgba(190,230,255,0.75)');
      ell(c, 306, 158, 24, 7, -0.9, 'rgba(190,230,255,0.6)');
      ell(c, 332, 158, 24, 7, 0.9, 'rgba(190,230,255,0.6)');
      ell(c, 318, 154, 6, 26, 0, '#2aa8a0');
      circ(c, 318, 126, 8, '#1f7a74');
      circ(c, 314, 123, 3.4, '#123'); circ(c, 322, 123, 3.4, '#123');
    }
    butterfly(c, 222, 108, 14, '#8ecae6', '#fff');
    // stone lantern
    const lit = !D.has('lantern');
    c.fillStyle = '#8d99a6';
    rr(c, 468, 338, 42, 14, 4); c.fill();
    rr(c, 482, 300, 14, 40, 4); c.fill();
    rr(c, 464, 262, 50, 40, 6); c.fill();
    rr(c, 456, 248, 66, 16, 7); c.fill();
    circ(c, 489, 240, 9, '#7c8a99');
    if (lit) {
      const g = c.createRadialGradient(489, 282, 2, 489, 282, 52);
      g.addColorStop(0, 'rgba(255,209,102,0.85)'); g.addColorStop(1, 'rgba(255,209,102,0)');
      circ(c, 489, 282, 52, g);
      rr(c, 476, 270, 26, 24, 4); c.fillStyle = '#ffd166'; c.fill();
    } else {
      rr(c, 476, 270, 26, 24, 4); c.fillStyle = '#4a5560'; c.fill();
    }
    // pond
    const pg = c.createLinearGradient(0, 340, 0, PANEL_H);
    pg.addColorStop(0, '#57b8c9'); pg.addColorStop(1, '#2a7d96');
    c.beginPath(); c.ellipse(280, 408, 268, 62, 0, 0, TAU);
    c.fillStyle = pg; c.fill();
    c.strokeStyle = '#7c8a99'; c.lineWidth = 7; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 2.5;
    for (let i = 0; i < 7; i++) {
      const rx = 70 + rng() * 420, ry = 372 + rng() * 66;
      c.beginPath(); c.ellipse(rx, ry, 16 + rng() * 22, 5 + rng() * 4, 0, 0.2, Math.PI - 0.2); c.stroke();
    }
    if (D.has('ripple')) {
      c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 3;
      for (const r of [14, 26, 38]) {
        c.beginPath(); c.ellipse(452, 420, r, r * 0.36, 0, 0, TAU); c.stroke();
      }
    }
    koi(c, 190, 392, 44, 0.25, D.has('koi') ? '#ffd166' : '#f4f1ea', D.has('koi') ? '#e8a13a' : '#e85d3d');
    koi(c, 330, 428, 38, Math.PI - 0.3, '#f4f1ea', '#33475b');
    koi(c, 118, 430, 30, -0.2, '#ffb703', '#e85d3d');
    // lily pads
    const pad = (x, y, r) => {
      c.beginPath(); c.moveTo(x, y);
      c.arc(x, y, r, 0.5, TAU - 0.5); c.closePath();
      c.fillStyle = '#3f9e66'; c.fill();
      c.strokeStyle = 'rgba(0,0,0,0.2)'; c.lineWidth = 2; c.stroke();
    };
    pad(402, 384, 34); pad(452, 402, 24); pad(262, 368, 22); pad(84, 398, 26);
    if (!D.has('lily')) flower(c, 402, 368, 15, '#ff8fab', '#ffd166', 7);
    flower(c, 262, 360, 10, '#ffffff', '#ffd166', 6);
    // frog on a pad
    if (!D.has('frog')) {
      ell(c, 96, 352, 21, 15, 0, '#57b877');
      circ(c, 86, 338, 8, '#57b877'); circ(c, 106, 338, 8, '#57b877');
      circ(c, 86, 337, 4.6, '#fff'); circ(c, 106, 337, 4.6, '#fff');
      circ(c, 86, 337, 2.4, '#123'); circ(c, 106, 337, 2.4, '#123');
      ell(c, 96, 358, 12, 8, 0, '#d8f0c8');
      c.beginPath(); c.arc(96, 350, 9, 0.25 * Math.PI, 0.75 * Math.PI);
      c.strokeStyle = '#2e6b3e'; c.lineWidth = 2.4; c.stroke();
      ell(c, 74, 362, 11, 6, 0.5, '#3f9e66');
      ell(c, 118, 362, 11, 6, -0.5, '#3f9e66');
    }
    fern(c, 522, 436, 66, ['#2e7d52', '#57b877'], rng, 7);
    sign(c, 196, 300, 'KOI');
  },
};

const sceneBrassAviary = {
  name: 'The Brass Aviary',
  sub: 'Gears, bells and songbirds',
  time: 165,
  seed: 4417,
  diffs: [
    { id: 'gear', x: 108, y: 118, r: 40, label: 'the great gear turned copper' },
    { id: 'clock', x: 448, y: 110, r: 38, label: 'the clock tells a different hour' },
    { id: 'bird', x: 268, y: 238, r: 36, label: 'the middle songbird changed colour' },
    { id: 'key', x: 384, y: 330, r: 32, label: 'the winding key is missing' },
    { id: 'bell', x: 168, y: 300, r: 34, label: 'the bell lost its clapper ball' },
    { id: 'feather', x: 300, y: 428, r: 34, label: 'a feather landed on the tiles' },
    { id: 'cage', x: 478, y: 372, r: 38, label: 'the little cage door swung open' },
    { id: 'plant', x: 72, y: 404, r: 34, label: 'the fern pot sprouted flowers' },
  ],
  draw(c, D) {
    const rng = mulberry(this.seed);
    glasshouse(c, {
      sky: ['#f2d492', '#fbe8c0', '#fff6dd'],
      outside: 'rgba(150,110,60,0.30)',
      frame: '#7a5a28',
      floor: ['#d9b98a', '#b08d5a'],
    });
    // gear train top-left
    gear(c, 108, 118, 52, 12, D.has('gear') ? '#b87333' : '#c9973f', '#fbe8c0', 0.2);
    gear(c, 196, 74, 32, 10, '#a87c2f', '#fbe8c0', 0.7);
    gear(c, 52, 208, 28, 9, '#b8862f', '#fbe8c0', 0.4);
    gear(c, 172, 176, 22, 8, '#c9973f', '#fbe8c0', 1.1);
    clockFace(c, 448, 110, 44,
      D.has('clock') ? -Math.PI / 2 + 2.6 : -Math.PI / 2 + 1.05,
      D.has('clock') ? -Math.PI / 2 + 0.4 : -Math.PI / 2 + 3.6);
    line(c, 448, 52, 448, 30, '#7a5a28', 5);
    stringLights(c, 30, 22, 8);
    // perch with three songbirds
    c.beginPath(); c.moveTo(120, 282);
    c.quadraticCurveTo(280, 258, 440, 282);
    c.strokeStyle = '#6b4a2c'; c.lineWidth = 10; c.lineCap = 'round'; c.stroke();
    leaf(c, 150, 272, 46, -0.7, '#57a05e');
    leaf(c, 410, 272, 46, Math.PI + 0.7, '#3f8c57');
    bird(c, 188, 248, 22, '#4a7dd6', '#dbeafe', 1);
    bird(c, 268, 238, 24, D.has('bird') ? '#e85d3d' : '#57b877', '#fef9c3', 1);
    bird(c, 352, 248, 22, '#e8a13a', '#fff7d6', -1);
    // hanging bell
    line(c, 168, 292, 168, 262, '#7a5a28', 4);
    c.beginPath();
    c.moveTo(140, 330); c.quadraticCurveTo(142, 292, 168, 288);
    c.quadraticCurveTo(194, 292, 196, 330);
    c.quadraticCurveTo(168, 340, 140, 330); c.closePath();
    const bg = c.createLinearGradient(140, 0, 196, 0);
    bg.addColorStop(0, '#a87c2f'); bg.addColorStop(0.5, '#e8c46a'); bg.addColorStop(1, '#a87c2f');
    c.fillStyle = bg; c.fill();
    circ(c, 168, 288, 7, '#8a6428');
    if (!D.has('bell')) circ(c, 168, 338, 8, '#7a5a28');
    // winding key on a hook
    line(c, 384, 296, 384, 312, '#7a5a28', 4);
    if (!D.has('key')) {
      circ(c, 384, 326, 13, 'rgba(0,0,0,0)');
      c.beginPath(); c.arc(384, 326, 13, 0, TAU);
      c.strokeStyle = '#c9973f'; c.lineWidth = 6; c.stroke();
      line(c, 384, 339, 384, 366, '#c9973f', 7);
      line(c, 384, 356, 400, 356, '#c9973f', 6);
      line(c, 384, 366, 398, 366, '#c9973f', 6);
    }
    // little cage right
    const cx = 478, cy = 372;
    c.beginPath(); c.arc(cx, cy - 18, 52, Math.PI, 0);
    c.lineTo(cx + 52, cy + 62); c.lineTo(cx - 52, cy + 62); c.closePath();
    c.fillStyle = 'rgba(255,246,221,0.55)'; c.fill();
    c.strokeStyle = '#8a6428'; c.lineWidth = 4; c.stroke();
    for (let i = -3; i <= 3; i++) {
      const bx = cx + i * 15;
      const topY = cy - 18 - Math.sqrt(Math.max(0, 52 * 52 - (i * 15) ** 2));
      line(c, bx, topY, bx, cy + 62, 'rgba(138,100,40,0.75)', 3);
    }
    line(c, cx - 52, cy + 16, cx + 52, cy + 16, 'rgba(138,100,40,0.75)', 3);
    bird(c, cx - 6, cy + 30, 17, '#b388ff', '#f3e8ff', 1);
    line(c, cx - 38, cy + 48, cx + 38, cy + 48, '#6b4a2c', 6);
    circ(c, cx, cy - 78, 9, 'rgba(0,0,0,0)');
    c.beginPath(); c.arc(cx, cy - 78, 9, 0, TAU);
    c.strokeStyle = '#8a6428'; c.lineWidth = 4; c.stroke();
    if (D.has('cage')) {
      c.save(); c.translate(cx + 26, cy + 6); c.rotate(-0.85);
      rr(c, 0, 0, 30, 44, 5);
      c.strokeStyle = '#8a6428'; c.lineWidth = 4; c.stroke();
      line(c, 10, 2, 10, 42, 'rgba(138,100,40,0.8)', 3);
      line(c, 20, 2, 20, 42, 'rgba(138,100,40,0.8)', 3);
      c.restore();
    } else {
      rr(c, cx + 8, cy + 6, 30, 44, 5);
      c.strokeStyle = '#8a6428'; c.lineWidth = 4; c.stroke();
      line(c, cx + 18, cy + 8, cx + 18, cy + 48, 'rgba(138,100,40,0.8)', 3);
      line(c, cx + 28, cy + 8, cx + 28, cy + 48, 'rgba(138,100,40,0.8)', 3);
      circ(c, cx + 13, cy + 28, 3.4, '#8a6428');
    }
    // plants and bench
    fern(c, 72, 404, 92, ['#3f8c57', '#57b877', '#2e7d52'], rng);
    pot(c, 72, 404, 66, 42, '#a85f38', '#f2d492');
    if (D.has('plant')) {
      flower(c, 44, 356, 11, '#ff6b9d', '#ffd166');
      flower(c, 84, 340, 12, '#e88bb0', '#fff3b0');
      flower(c, 108, 368, 10, '#ffd166', '#e07840');
    }
    bench(c, 268, 398, 150, '#8a5a34', '#b56545');
    if (D.has('feather')) {
      c.save(); c.translate(300, 428); c.rotate(0.7);
      ell(c, 0, 0, 30, 10, 0, '#4a7dd6');
      ell(c, 6, 0, 20, 6, 0, '#8ecae6');
      line(c, -32, 0, 34, 0, '#dbeafe', 3);
      c.restore();
    }
    lantern(c, 330, 120, 16, '#ffd166');
    sign(c, 150, 392, 'AVIARY');
  },
};

function cactus(c, x, y, h, body, flowerColor) {
  const w = h * 0.24;
  rr(c, x - w / 2, y - h, w, h, w / 2); c.fillStyle = body; c.fill();
  // arms
  rr(c, x - w * 1.25, y - h * 0.72, w * 0.62, h * 0.34, w * 0.31); c.fillStyle = body; c.fill();
  rr(c, x - w * 1.25, y - h * 0.46, w * 0.95, w * 0.55, w * 0.27); c.fillStyle = body; c.fill();
  rr(c, x + w * 0.63, y - h * 0.86, w * 0.62, h * 0.4, w * 0.31); c.fillStyle = body; c.fill();
  rr(c, x + w * 0.3, y - h * 0.55, w * 0.95, w * 0.55, w * 0.27); c.fillStyle = body; c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 2;
  for (let i = -1; i <= 1; i++) {
    c.beginPath(); c.moveTo(x + i * w * 0.28, y - h + 12);
    c.lineTo(x + i * w * 0.28, y - 8); c.stroke();
  }
  c.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 9; i++) {
    circ(c, x + (i % 3 - 1) * w * 0.3, y - h * (0.18 + i * 0.09), 1.8, 'rgba(255,255,255,0.8)');
  }
  if (flowerColor) flower(c, x, y - h - 4, 13, flowerColor, '#ffd166', 7);
}

const sceneMoonCactus = {
  name: 'The Moonlit Cactus Hall',
  sub: 'Night blooms and quiet stars',
  time: 180,
  seed: 5521,
  diffs: [
    { id: 'moon', x: 452, y: 92, r: 40, label: 'the moon waxed full' },
    { id: 'owl', x: 120, y: 176, r: 36, label: 'the owl opened both eyes' },
    { id: 'bloom', x: 268, y: 250, r: 36, label: 'the tall cactus bloomed pink' },
    { id: 'bat', x: 352, y: 120, r: 34, label: 'a bat crossed the glass' },
    { id: 'crystal', x: 84, y: 408, r: 34, label: 'the crystal glows teal' },
    { id: 'lantern', x: 486, y: 330, r: 36, label: 'the lantern flame turned blue' },
    { id: 'star', x: 196, y: 84, r: 30, label: 'the brightest star went out' },
    { id: 'pot', x: 392, y: 420, r: 36, label: 'the round pot gained moons' },
    { id: 'moth', x: 176, y: 320, r: 32, label: 'the pale moth fluttered off' },
  ],
  draw(c, D) {
    const rng = mulberry(this.seed);
    glasshouse(c, {
      sky: ['#1d2447', '#2c3a6e', '#4a5a94'],
      outside: 'rgba(16,20,44,0.55)',
      frame: '#39406e',
      floor: ['#4c5578', '#333a58'],
    });
    // stars
    for (let i = 0; i < 46; i++) {
      const sx = rng() * PANEL_W, sy = rng() * 300;
      circ(c, sx, sy, rng() * 1.8 + 0.7, 'rgba(255,255,240,0.85)');
    }
    if (!D.has('star')) {
      c.save(); c.translate(196, 84);
      c.fillStyle = '#fff7d6';
      c.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        const r = i % 2 ? 5 : 17;
        c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      c.closePath(); c.fill(); c.restore();
      circ(c, 196, 84, 5, '#ffe9a8');
    }
    // moon
    const mg = c.createRadialGradient(452, 92, 4, 452, 92, 74);
    mg.addColorStop(0, 'rgba(255,247,214,0.5)'); mg.addColorStop(1, 'rgba(255,247,214,0)');
    circ(c, 452, 92, 74, mg);
    circ(c, 452, 92, 34, '#fdf3cf');
    circ(c, 440, 80, 7, 'rgba(210,190,140,0.6)');
    circ(c, 464, 104, 5.5, 'rgba(210,190,140,0.6)');
    circ(c, 458, 76, 4, 'rgba(210,190,140,0.5)');
    if (!D.has('moon')) circ(c, 472, 80, 30, '#232c56');
    stringLights(c, 44, 20, 7);
    if (D.has('bat')) {
      c.fillStyle = '#141a33';
      c.beginPath();
      c.moveTo(352, 120);
      c.quadraticCurveTo(322, 98, 302, 116);
      c.quadraticCurveTo(318, 120, 320, 132);
      c.quadraticCurveTo(336, 124, 352, 132);
      c.quadraticCurveTo(368, 124, 384, 132);
      c.quadraticCurveTo(386, 120, 402, 116);
      c.quadraticCurveTo(382, 98, 352, 120);
      c.closePath(); c.fill();
      circ(c, 352, 122, 8, '#141a33');
      c.beginPath();
      c.moveTo(346, 116); c.lineTo(343, 104); c.lineTo(350, 112); c.closePath();
      c.moveTo(358, 116); c.lineTo(361, 104); c.lineTo(354, 112); c.closePath();
      c.fill();
    }
    // owl on a branch
    c.beginPath(); c.moveTo(0, 214);
    c.quadraticCurveTo(110, 196, 216, 222);
    c.strokeStyle = '#3a2c4a'; c.lineWidth = 12; c.lineCap = 'round'; c.stroke();
    leaf(c, 60, 204, 40, -0.6, '#2e4a5e');
    leaf(c, 168, 212, 42, 2.8, '#2e4a5e');
    ell(c, 120, 172, 30, 38, 0, '#8a6a9e');
    ell(c, 120, 186, 20, 26, 0, '#e6d7f2');
    circ(c, 120, 136, 25, '#9a7ab0');
    c.beginPath();
    c.moveTo(100, 120); c.lineTo(94, 100); c.lineTo(112, 112); c.closePath();
    c.moveTo(140, 120); c.lineTo(146, 100); c.lineTo(128, 112); c.closePath();
    c.fillStyle = '#8a6a9e'; c.fill();
    circ(c, 110, 136, 11, '#f7ecd2'); circ(c, 130, 136, 11, '#f7ecd2');
    if (D.has('owl')) {
      circ(c, 110, 136, 5.5, '#1c1626'); circ(c, 130, 136, 5.5, '#1c1626');
      circ(c, 112, 134, 1.8, '#fff'); circ(c, 132, 134, 1.8, '#fff');
    } else {
      circ(c, 110, 136, 5.5, '#1c1626'); circ(c, 112, 134, 1.8, '#fff');
      line(c, 122, 136, 138, 136, '#1c1626', 3.4);
    }
    c.beginPath();
    c.moveTo(114, 146); c.lineTo(126, 146); c.lineTo(120, 154); c.closePath();
    c.fillStyle = '#e8a13a'; c.fill();
    ell(c, 92, 176, 12, 28, 0.35, '#7a5a8e');
    ell(c, 148, 176, 12, 28, -0.35, '#7a5a8e');
    line(c, 108, 208, 108, 218, '#e8a13a', 4);
    line(c, 132, 208, 132, 218, '#e8a13a', 4);
    // cacti
    pot(c, 268, 424, 78, 40, '#7a4a5e', '#e8b4c8');
    cactus(c, 268, 424, 168, '#3f8c6a', D.has('bloom') ? '#ff6b9d' : '#ffffff');
    pot(c, 130, 432, 58, 34, '#5e6b9e', '#c8d2f2');
    cactus(c, 130, 432, 96, '#35805e', '#ffd166');
    pot(c, 392, 420, 84, 46, '#8a5a6e', null);
    if (D.has('pot')) {
      for (const mx of [364, 392, 420]) {
        circ(c, mx, 442, 9, '#ffe9a8');
        circ(c, mx + 5, 438, 8, '#8a5a6e');
      }
    }
    cactus(c, 392, 420, 118, '#2e7d5b', '#ff8fab');
    fern(c, 522, 436, 62, ['#2e5e4a', '#3f8c6a'], rng, 7);
    // crystal cluster
    const crys = D.has('crystal') ? '#2ee6c8' : '#b388ff';
    const shard = (x, y, h, w, lean) => {
      c.beginPath();
      c.moveTo(x - w, y); c.lineTo(x + lean, y - h); c.lineTo(x + w, y);
      c.closePath(); c.fillStyle = crys; c.globalAlpha = 0.88; c.fill(); c.globalAlpha = 1;
      line(c, x + lean, y - h, x, y, 'rgba(255,255,255,0.65)', 2.5);
    };
    const cg = c.createRadialGradient(84, 408, 2, 84, 408, 56);
    cg.addColorStop(0, crys + '66'); cg.addColorStop(1, crys + '00');
    circ(c, 84, 408, 56, cg);
    shard(66, 446, 52, 15, -8);
    shard(92, 446, 72, 17, 6);
    shard(116, 446, 40, 12, 12);
    ell(c, 90, 448, 46, 10, 0, '#39406e');
    lantern(c, 486, 330, 20, D.has('lantern') ? '#6ab8ff' : '#ffb703');
    lantern(c, 316, 150, 14, '#ffd166');
    if (!D.has('moth')) butterfly(c, 176, 320, 17, '#e8e0f0', '#b388ff');
    mushroom(c, 478, 444, 20, '#6a8cd6');
    mushroom(c, 512, 448, 14, '#8e6bb5');
    sign(c, 300, 330, 'NIGHT', '#2c3358', '#c8d2f2');
  },
};

const scenePalmDome = {
  name: 'The Grand Palm Dome',
  sub: 'Sunset finale under the dome',
  time: 195,
  seed: 6637,
  diffs: [
    { id: 'coconuts', x: 128, y: 172, r: 36, label: 'a coconut dropped from the palm' },
    { id: 'parrot', x: 330, y: 176, r: 36, label: 'the parrot turned scarlet' },
    { id: 'fountain', x: 282, y: 318, r: 40, label: 'the fountain jets leapt higher' },
    { id: 'banner', x: 448, y: 84, r: 38, label: 'the banner stripes swapped' },
    { id: 'peacock', x: 96, y: 372, r: 42, label: 'the peacock fanned its tail' },
    { id: 'cushion', x: 452, y: 402, r: 36, label: 'the bench cushion is teal now' },
    { id: 'globe', x: 210, y: 96, r: 32, label: 'the hanging globe went dark' },
    { id: 'tortoise', x: 368, y: 436, r: 36, label: 'the tortoise wandered off' },
    { id: 'sun', x: 512, y: 196, r: 36, label: 'the sun sank lower' },
  ],
  draw(c, D) {
    const rng = mulberry(this.seed);
    glasshouse(c, {
      sky: ['#ffb37a', '#ffd9a0', '#fff0d0'],
      outside: 'rgba(160,90,60,0.32)',
      frame: '#7a4a34',
      floor: ['#e0c096', '#b8905e'],
    });
    // sun
    const sunY = D.has('sun') ? 226 : 196;
    const sg = c.createRadialGradient(512, sunY, 4, 512, sunY, 86);
    sg.addColorStop(0, 'rgba(255,170,80,0.65)'); sg.addColorStop(1, 'rgba(255,170,80,0)');
    circ(c, 512, sunY, 86, sg);
    circ(c, 512, sunY, 30, '#ffcf87');
    // dome ribs
    c.strokeStyle = 'rgba(122,74,52,0.55)'; c.lineWidth = 5;
    for (let i = 0; i < 5; i++) {
      c.beginPath();
      c.arc(280, 360, 120 + i * 62, Math.PI * 1.08, Math.PI * 1.92);
      c.stroke();
    }
    stringLights(c, 38, 26, 10);
    // banner
    line(c, 392, 52, 504, 52, '#7a4a34', 5);
    const stripeA = D.has('banner') ? '#2aa8a0' : '#d64550';
    const stripeB = D.has('banner') ? '#d64550' : '#2aa8a0';
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.moveTo(398 + i * 27, 52); c.lineTo(423 + i * 27, 52);
      c.lineTo(410 + i * 27, 116); c.closePath();
      c.fillStyle = i % 2 ? stripeB : stripeA; c.fill();
      circ(c, 410 + i * 27, 72, 5, '#ffe9a8');
    }
    // hanging globe
    line(c, 210, 0, 210, 72, 'rgba(60,40,24,0.8)', 3);
    if (!D.has('globe')) {
      const gg = c.createRadialGradient(210, 96, 2, 210, 96, 58);
      gg.addColorStop(0, 'rgba(255,220,150,0.8)'); gg.addColorStop(1, 'rgba(255,220,150,0)');
      circ(c, 210, 96, 58, gg);
      circ(c, 210, 96, 24, '#ffe9bd');
    } else {
      circ(c, 210, 96, 24, '#8d99a6');
    }
    c.beginPath(); c.arc(210, 96, 24, 0, TAU);
    c.strokeStyle = '#7a4a34'; c.lineWidth = 3.5; c.stroke();
    line(c, 186, 96, 234, 96, 'rgba(122,74,52,0.6)', 2.5);
    // palms
    const p1 = palm(c, 118, 448, 300, ['#2e8c57', '#3fae6a', '#57c47e'], rng);
    palm(c, 492, 448, 238, ['#2e8c57', '#57c47e', '#3fae6a'], rng);
    // coconuts under first palm crown
    circ(c, p1.tx - 16, p1.ty + 16, 11, '#7a5a34');
    circ(c, p1.tx + 8, p1.ty + 22, 11, '#8a6a3e');
    if (!D.has('coconuts')) circ(c, p1.tx - 4, p1.ty + 34, 11, '#6b4a2c');
    else circ(c, 168, 442, 11, '#6b4a2c');
    // parrot on a ring perch
    line(c, 330, 84, 330, 128, 'rgba(60,40,24,0.8)', 3.5);
    c.beginPath(); c.arc(330, 162, 34, 0, TAU);
    c.strokeStyle = '#c9973f'; c.lineWidth = 6; c.stroke();
    bird(c, 330, 176, 25, D.has('parrot') ? '#e0342c' : '#2e9e6b', D.has('parrot') ? '#ffd166' : '#ffe9a8', 1);
    // fountain centre
    ell(c, 282, 424, 108, 30, 0, '#9aa7b4');
    ell(c, 282, 416, 98, 25, 0, '#57b8c9');
    ell(c, 282, 412, 84, 19, 0, '#7fd0de');
    rr(c, 270, 352, 24, 58, 8); c.fillStyle = '#8d99a6'; c.fill();
    ell(c, 282, 352, 52, 15, 0, '#9aa7b4');
    ell(c, 282, 348, 44, 12, 0, '#7fd0de');
    circ(c, 282, 332, 13, '#c9973f');
    const jet = D.has('fountain') ? 96 : 58;
    c.strokeStyle = 'rgba(190,235,250,0.9)'; c.lineWidth = 4; c.lineCap = 'round';
    for (const dx of [-38, -18, 0, 18, 38]) {
      c.beginPath(); c.moveTo(282, 330);
      c.quadraticCurveTo(282 + dx * 0.7, 330 - jet, 282 + dx * 1.9, 402);
      c.stroke();
    }
    c.fillStyle = 'rgba(220,245,255,0.95)';
    for (let i = 0; i < 16; i++) {
      circ(c, 282 + (rng() - 0.5) * 130, 396 + rng() * 22, 2.6, 'rgba(220,245,255,0.95)');
    }
    // peacock left
    if (D.has('peacock')) {
      for (let i = 0; i < 9; i++) {
        const a = -Math.PI / 2 + (i / 8 - 0.5) * 2.2;
        const ex = 96 + Math.cos(a) * 78, ey = 392 + Math.sin(a) * 78;
        line(c, 96, 392, ex, ey, '#2e8c57', 5);
        ell(c, ex, ey, 13, 17, a + Math.PI / 2, '#2aa8a0');
        ell(c, ex, ey, 7, 10, a + Math.PI / 2, '#2743a6');
        circ(c, ex, ey, 3.6, '#ffd166');
      }
    } else {
      c.beginPath();
      c.moveTo(82, 396); c.quadraticCurveTo(30, 420, 18, 446);
      c.lineTo(66, 446); c.quadraticCurveTo(84, 424, 96, 404);
      c.closePath(); c.fillStyle = '#2e8c57'; c.fill();
      ell(c, 44, 430, 10, 13, 0.7, '#2aa8a0');
      ell(c, 44, 430, 5.5, 8, 0.7, '#2743a6');
    }
    ell(c, 100, 398, 30, 24, -0.3, '#2743a6');
    ell(c, 112, 392, 20, 16, -0.3, '#2aa8a0');
    c.beginPath(); c.moveTo(122, 384);
    c.quadraticCurveTo(136, 356, 132, 338);
    c.strokeStyle = '#2743a6'; c.lineWidth = 13; c.lineCap = 'round'; c.stroke();
    circ(c, 132, 334, 12, '#2743a6');
    c.beginPath();
    c.moveTo(142, 332); c.lineTo(160, 338); c.lineTo(142, 342); c.closePath();
    c.fillStyle = '#5a6270'; c.fill();
    circ(c, 136, 331, 2.8, '#fff');
    for (const dx of [-7, 0, 7]) {
      line(c, 132, 324, 132 + dx, 308, '#2743a6', 2.5);
      circ(c, 132 + dx, 306, 4, '#2aa8a0');
    }
    line(c, 96, 420, 96, 444, '#5a6270', 4);
    line(c, 114, 418, 114, 444, '#5a6270', 4);
    // bench right
    bench(c, 452, 402, 132, '#8a5a34', D.has('cushion') ? '#2aa8a0' : '#d64550');
    // tortoise
    if (!D.has('tortoise')) {
      ell(c, 368, 438, 34, 20, 0, '#6b8c4a');
      c.beginPath(); c.arc(368, 440, 32, Math.PI, 0); c.closePath();
      c.fillStyle = '#7fae57'; c.fill();
      c.strokeStyle = 'rgba(40,60,24,0.55)'; c.lineWidth = 2.5;
      for (const dx of [-18, 0, 18]) {
        c.beginPath(); c.arc(368 + dx, 428, 11, 0, TAU); c.stroke();
      }
      circ(c, 404, 434, 10, '#8fbf6a');
      circ(c, 407, 431, 2.4, '#1c2a16');
      ell(c, 344, 452, 10, 6, 0, '#6b8c4a');
      ell(c, 390, 452, 10, 6, 0, '#6b8c4a');
    }
    fern(c, 210, 444, 66, ['#2e8c57', '#57c47e'], rng, 8);
    pot(c, 210, 444, 54, 30, '#a85f38', '#f2d492');
    butterfly(c, 404, 238, 15, '#ff8fab', '#fff');
    sign(c, 282, 262, 'PALMS');
  },
};

export const SCENES = [
  sceneFernGrotto,
  sceneOrchidArcade,
  sceneKoiAtrium,
  sceneBrassAviary,
  sceneMoonCactus,
  scenePalmDome,
];

export function paintPanel(scene, diffSet) {
  const cv = document.createElement('canvas');
  cv.width = PANEL_W; cv.height = PANEL_H;
  const c = cv.getContext('2d');
  scene.draw(c, diffSet);
  return cv;
}

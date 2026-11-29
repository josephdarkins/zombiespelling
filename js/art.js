// Cartoon art, all drawn with canvas. Everything is drawn in a 100-unit tile with (0,0) at the feet.
const OUT = '#2b1a10';
const SKIN = ['#9fcb6f', '#8fbf62', '#a7cf7a', '#97c46d'];

function P(ctx) {
  return {
    ell(x, y, rx, ry, fill, stroke = OUT, lw = 3) { ctx.beginPath(); ctx.ellipse(x, y, Math.abs(rx), Math.abs(ry), 0, 0, Math.PI * 2); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); } },
    rr(x, y, w, h, r, fill, stroke = OUT, lw = 3) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); } },
    poly(pts, fill, stroke = OUT, lw = 3) { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); } },
    line(pts, stroke = OUT, lw = 3) { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); },
    text(t, x, y, size, fill, { weight = 800, align = 'center', stroke = null } = {}) { ctx.font = `${weight} ${size}px Fredoka, 'Baloo 2', system-ui, sans-serif`; ctx.textAlign = align; ctx.textBaseline = 'middle'; if (stroke) { ctx.lineWidth = size / 5; ctx.strokeStyle = stroke; ctx.strokeText(t, x, y); } ctx.fillStyle = fill; ctx.fillText(t, x, y); },
  };
}

// ---------- Zombie teachers ----------
// z: zombie state (or a fake one for icons), t: time in seconds
export function drawZombie(ctx, z, px, py, size, t, theme) {
  const p = P(ctx);
  const boss = z.boss;
  const sc = size / 100 * (boss ? 1.75 : 1);
  const walkSpeed = z.eating ? 0 : (z.type === 'coach' ? 2.4 : 1.2);
  const ph = t * 5 * walkSpeed + (z.seed || 0) * 10;
  const bob = Math.abs(Math.sin(ph)) * 3;
  const lunge = z.eating ? Math.sin(t * 12) * 5 : 0;
  ctx.save();
  ctx.translate(px, py); ctx.scale(sc, sc);
  // shadow
  p.ell(0, 0, 26, 6, 'rgba(0,0,0,.22)', null);
  const skin = z.type === 'burps' ? '#a3c96f' : SKIN[Math.floor((z.seed || 0) * 4)];
  const slowed = z.slowT > 0;
  const cloth = {
    snooze: '#6ea8e8', bogey: '#8e5bb5', coach: '#e8352b', dinner: '#f2f2f2', larry: '#ffd21f',
    supply: '#7d8b9c', recorder: '#f39ac2', burps: '#ffffff', boss: (theme && theme.boss.color) || '#555',
  }[z.type] || '#888';

  // legs
  const legA = z.eating ? 0 : Math.sin(ph) * 9, legB = -legA;
  const trousers = { snooze: '#6ea8e8', coach: '#c7241c', dinner: '#3c4a63', larry: '#2c3550', burps: '#3b3b48', boss: '#2e2e3a' }[z.type] || '#454f63';
  for (const [dx, sw] of [[-8, legA], [8, legB]]) {
    p.rr(dx - 6 + sw * 0.3, -30, 12, 26, 4, trousers);
    p.ell(dx - 5 + sw * 0.6, -3, 11, 6, z.type === 'coach' ? '#ffffff' : '#2b2b2b');
  }
  ctx.translate(lunge * -1, -bob);
  // body
  if (z.type === 'burps') {
    p.ell(0, -48, 32, 28, '#ffffff');
    p.ell(-10, -44, 8, 6, '#a0632d', null); p.ell(8, -56, 5, 4, '#a0632d', null);   // gravy stains
    p.line([[-4, -74], [-6, -24]], '#c0392b', 7);                                       // tie
    [-64, -52, -40].forEach(y => p.ell(-18, y, 2.5, 2.5, '#ddd', '#999', 1));
  } else if (z.type === 'recorder') {
    p.poly([[-20, -72], [20, -72], [28, -26], [-28, -26]], cloth);
    [[-12, -60], [8, -48], [-6, -36], [14, -64]].forEach(([x, y]) => p.ell(x, y, 5, 5, '#fff7a8', '#e86aa6', 1.5));
  } else {
    p.rr(-20, -74, 40, 48, 10, cloth);
    if (z.type === 'snooze') for (let y = -70; y < -28; y += 10) p.line([[-18, y], [18, y]], '#ffffff', 4);
    if (z.type === 'dinner') { p.rr(-14, -62, 28, 34, 6, '#ffffff'); p.ell(0, -50, 5, 5, '#e8e8e8', '#bbb', 1); }
    if (z.type === 'larry') { p.line([[-18, -52], [18, -52]], '#c8c8c8', 5); p.line([[-18, -40], [18, -40]], '#c8c8c8', 5); }
    if (z.type === 'bogey') { p.line([[0, -72], [0, -28]], '#6a3c8c', 2); [-62, -50, -38].forEach(y => p.ell(-3, y, 2.5, 2.5, '#ffd36b', null)); }
    if (z.type === 'supply') { p.line([[-6, -74], [2, -50]], '#e8352b', 2); p.rr(-2, -52, 10, 13, 2, '#ffffff', OUT, 1.5); }
    if (z.type === 'coach') { p.line([[-16, -72], [0, -50], [16, -72]], '#ffffff', 3); }
    if (boss) { p.line([[-4, -74], [-6, -30]], '#ffd21f', 6); }
  }
  // back arm
  const arm = z.eating ? Math.sin(t * 12) * 6 : Math.sin(ph * 0.5) * 4;
  p.line([[-6, -64], [-36, -60 + arm]], cloth === '#ffffff' ? '#e9e9e9' : shade(cloth), 10);
  p.ell(-40, -60 + arm, 7, 6, skin);
  // head
  const hx = -4, hy = -94;
  p.ell(hx, hy, 23, 22, skin);
  p.ell(hx + 9, hy + 8, 6, 4, shade(skin), null);
  p.ell(hx - 12, hy - 10, 4, 3, shade(skin), null);
  // eyes: one big, one small, looking left
  const sleepy = z.type === 'snooze';
  p.ell(hx - 10, hy - 4, 8, sleepy ? 4 : 8, '#ffffff', OUT, 2);
  p.ell(hx + 5, hy - 5, 5.5, sleepy ? 3 : 5.5, '#ffffff', OUT, 2);
  if (!sleepy) { p.ell(hx - 13, hy - 3, 3.5, 3.5, '#111', null); p.ell(hx + 3, hy - 4, 2.5, 2.5, '#111', null); }
  else { p.line([[hx - 17, hy - 4], [hx - 3, hy - 4]], OUT, 2); p.line([[hx + 1, hy - 5], [hx + 10, hy - 5]], OUT, 2); }
  // mouth
  if (z.type === 'recorder') {
    p.rr(hx - 34, hy + 6, 26, 5, 2, '#f7f2e2', OUT, 1.5);
  } else {
    const open = z.eating ? 4 + Math.abs(Math.sin(t * 12)) * 6 : 4 + Math.sin(ph) * 1.5;
    p.ell(hx - 7, hy + 10, 9, open, '#4a1010', OUT, 2);
    p.rr(hx - 12, hy + 10 - open, 4, 4, 1, '#fffbe0', null); p.rr(hx - 5, hy + 10 - open, 4, 4, 1, '#fffbe0', null);
    p.line([[hx - 5, hy + 10 + open], [hx - 6, hy + 18 + Math.sin(t * 3) * 3]], 'rgba(170,230,255,.9)', 2.5); // drool
  }
  // accessories
  const acc = {
    snooze() { p.poly([[hx - 20, hy - 14], [hx + 18, hy - 18], [hx + 26, hy - 44]], '#6ea8e8'); p.ell(hx + 27, hy - 45, 5, 5, '#ffffff');
      const zz = (t * 0.8 + (z.seed || 0)) % 1; p.text('z', hx + 20 + zz * 10, hy - 30 - zz * 25, 12 + zz * 8, `rgba(255,255,255,${1 - zz})`, { stroke: 'rgba(40,40,80,' + (1 - zz) * 0.6 + ')' }); },
    bogey() { p.ell(hx, hy - 24, 14, 10, '#6b4a2b'); p.ell(hx - 9, hy - 2, 6, 6, null, OUT, 1.5); p.ell(hx + 5, hy - 3, 5, 5, null, OUT, 1.5); p.line([[hx - 3, hy - 2], [hx, hy - 3]], OUT, 1.5);
      const drip = 6 + Math.sin(t * 2.5) * 4; p.ell(hx - 22, hy + 4 + drip / 2, 3.5, drip / 2 + 2, '#7cd33f', '#3f7a1d', 1.5); },
    coach() { p.rr(hx - 23, hy - 16, 46, 7, 3, '#ffffff'); p.line([[hx - 10, hy + 18], [hx - 2, hy + 30]], '#555', 1.5); p.ell(hx - 2, hy + 32, 4, 3, '#c9c9c9', OUT, 1.5);
      const d = (t * 1.6 + (z.seed || 0)) % 1; p.ell(hx + 18 + d * 14, hy - 10 - d * 8, 2.5, 3.5, `rgba(130,200,255,${1 - d})`, null);
      for (let k = 0; k < 3; k++) p.line([[16 + k * 7, -40], [20 + k * 7, -50 + Math.sin(t * 4 + k) * 3], [16 + k * 7, -60]], 'rgba(120,160,60,.6)', 2); },
    dinner() { p.ell(hx + 2, hy - 15, 22, 10, 'rgba(255,255,255,.55)', '#999', 1.5);
      if (z.shield > 0) { const r = z.shield / (z.maxShield || 1);
        p.rr(-62, -88, 16, 64, 4, '#9aa7b8'); p.ell(-58, -72, 5, 4, '#7fbf4f', null); p.ell(-56, -58, 6, 5, '#f4e0a1', null); p.ell(-58, -44, 4, 4, '#a0632d', null);
        if (r < 0.5) p.line([[-60, -84], [-50, -64], [-58, -50]], OUT, 1.5); } },
    larry() { p.rr(hx - 22, hy - 22, 44, 10, 3, '#ffffff'); p.rr(hx - 26, hy - 16, 10, 4, 2, '#ffffff');
      if (!z.jumped) { p.line([[-30, -10], [-34, -130]], '#dddddd', 5); p.ell(-34, -140, 18, 18, '#ffffff', '#e8352b', 5); p.text('STOP', -34, -140, 10, '#111'); } },
    supply() { p.ell(hx + 2, hy - 18, 20, 9, '#c58b3c');
      p.rr(-62, -78, 26, 20, 2, '#f3ecd2'); p.line([[-58, -72], [-42, -66], [-52, -62]], '#5b8bd6', 1.5); p.text('?', hx + 22, hy - 30 + Math.sin(t * 3) * 3, 18, '#ffd21f', { stroke: OUT }); },
    recorder() { for (let k = 0; k < 4; k++) p.ell(hx - 16 + k * 10, hy - 20, 8, 8, '#d9772a');
      const n = (t * 0.9 + (z.seed || 0)) % 1; p.text('♪', hx - 36 - n * 14, hy - 10 - n * 30, 16, `rgba(40,20,80,${1 - n})`); },
    burps() { p.ell(hx, hy - 20, 16, 6, '#3b3b3b', null);
      if ((z.burpFx || 0) > 0) { p.ell(hx - 40, hy + 8, 18 + (1 - z.burpFx) * 30, 12 + (1 - z.burpFx) * 18, `rgba(170,210,90,${z.burpFx * 0.6})`, null); p.text('BUUURP!', hx - 40, hy - 20, 16, '#ffffff', { stroke: OUT }); } },
    boss() { drawBossHat(p, ctx, theme ? theme.boss.hat : 'tophat', hx, hy, t); },
  }[z.type];
  if (acc) acc();
  // front arm
  p.line([[4, -62], [-30, -54 - arm]], cloth === '#ffffff' ? '#e9e9e9' : cloth, 10);
  p.ell(-34, -54 - arm, 7, 6, skin);
  // status effects
  if (slowed) { p.ell(hx, hy - 6, 24, 10, 'rgba(255,214,80,.55)', null); p.ell(hx - 14, hy + 12, 3, 5, '#ffd650', null); }
  if (z.stickT > 0) { p.rr(-20, -16, 40, 8, 3, '#f1c79a', '#b07a4a', 1.5); }
  if ((z.flash || 0) > 0) { ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = `rgba(255,255,255,${z.flash * 0.7})`; ctx.fillRect(-70, -150, 140, 160); ctx.globalCompositeOperation = 'source-over'; }
  ctx.restore();
}

function drawBossHat(p, ctx, hat, hx, hy, t) {
  if (hat === 'hardhat') { p.ell(hx, hy - 18, 26, 14, '#f2b705'); p.rr(hx - 30, hy - 14, 60, 6, 3, '#f2b705'); p.rr(hx - 4, hy - 34, 8, 16, 3, '#ffd84d', OUT, 2); }
  else if (hat === 'cake') { p.rr(hx - 22, hy - 44, 44, 26, 4, '#ffe0f0'); p.rr(hx - 22, hy - 44, 44, 8, 4, '#ff6fb5'); [-12, 0, 12].forEach(x => { p.rr(hx + x - 2, hy - 58, 4, 14, 1, '#7ec8ff', OUT, 1.5); p.ell(hx + x, hy - 62 + Math.sin(t * 9 + x) * 1, 3, 4, '#ffb300', null); }); }
  else if (hat === 'medic') { p.rr(hx - 18, hy - 40, 36, 22, 4, '#ffffff'); p.rr(hx - 3, hy - 37, 6, 16, 1, '#e8352b', null); p.rr(hx - 8, hy - 32, 16, 6, 1, '#e8352b', null); p.ell(hx + 22, hy + 30, 6, 6, '#bbb'); }
  else if (hat === 'skull') { p.poly([[hx - 26, hy - 14], [hx + 20, hy - 22], [hx + 30, hy - 40], [hx - 10, hy - 48], [hx - 44, hy - 30]], '#f1e7cf'); p.ell(hx - 4, hy - 34, 5, 5, '#3a2a1a', null);
    for (let k = 0; k < 5; k++) p.poly([[hx - 40 + k * 7, hy - 22], [hx - 36 + k * 7, hy - 14], [hx - 33 + k * 7, hy - 22]], '#fffbe9', OUT, 1.5); }
  else if (hat === 'tophat') { p.rr(hx - 28, hy - 22, 56, 7, 3, '#1c1530'); p.rr(hx - 18, hy - 58, 36, 38, 3, '#1c1530'); p.rr(hx - 18, hy - 30, 36, 6, 1, '#c0392b', null);
    p.ell(hx - 30, hy + 30, 3, 20, '#111'); p.ell(hx - 30, hy + 10, 4, 4, '#ffffff', null); }
  else if (hat === 'pirate') { p.poly([[hx - 34, hy - 16], [hx + 30, hy - 16], [hx + 16, hy - 44], [hx, hy - 34], [hx - 18, hy - 44]], '#1f1f2b'); p.text('☠', hx, hy - 28, 12, '#ffffff'); p.ell(hx - 10, hy - 4, 9, 9, '#111', null); p.line([[hx - 20, hy - 12], [hx + 18, hy - 2]], '#111', 2); }
  else if (hat === 'snow') { for (let k = 0; k < 7; k++) p.ell(hx - 24 + k * 8, hy - 18 - Math.sin(k) * 4, 9, 9, '#f4f9ff', '#a9c0d6', 2); p.text('❄', hx + 26, hy - 30 + Math.sin(t * 2) * 3, 14, '#bfe3ff'); }
}

function shade(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, (n >> 16) - 30), g = Math.max(0, ((n >> 8) & 255) - 30), b = Math.max(0, (n & 255) - 30);
  return `rgb(${r},${g},${b})`;
}

// ---------- Weapons ----------
export function drawWeapon(ctx, w, px, py, size, t) {
  const p = P(ctx);
  const sc = size / 100;
  ctx.save(); ctx.translate(px, py); ctx.scale(sc, sc);
  const recoil = w.fireFx ? w.fireFx * 6 : 0;
  const squash = 1 + Math.sin(t * 3 + (w.id || 0)) * 0.02;
  p.ell(0, 0, 30, 7, 'rgba(0,0,0,.22)', null);
  if (w.stunT > 0) ctx.globalAlpha = 0.6 + Math.sin(t * 20) * 0.2;
  ctx.scale(1, squash);
  const f = DRAW_W[w.type] || DRAW_W.blaster;
  f(p, ctx, w, t, recoil);
  ctx.globalAlpha = 1;
  if (w.stunT > 0) p.text('@#!', 0, -88, 14, '#ffffff', { stroke: OUT });
  // level pips
  if (w.level > 1) for (let i = 0; i < w.level - 1; i++) drawStar(ctx, -12 + i * 16, -6, 7, '#ffd21f');
  ctx.restore();
}

export function drawStar(ctx, x, y, r, fill = '#ffd21f') {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke();
}

const eyes = (p, x, y, s = 1, angry = true) => {
  p.ell(x - 7 * s, y, 6 * s, 7 * s, '#fff', OUT, 2); p.ell(x + 7 * s, y, 6 * s, 7 * s, '#fff', OUT, 2);
  p.ell(x - 5 * s, y + 1, 3 * s, 3.5 * s, '#111', null); p.ell(x + 9 * s, y + 1, 3 * s, 3.5 * s, '#111', null);
  if (angry) { p.line([[x - 13 * s, y - 9 * s], [x - 2 * s, y - 6 * s]], OUT, 3); p.line([[x + 13 * s, y - 9 * s], [x + 2 * s, y - 6 * s]], OUT, 3); }
};

const DRAW_W = {
  blaster(p, ctx, w, t, rc) { // a big cartoon nose on a stand
    p.rr(-14, -30, 28, 30, 6, '#7a5a3a');
    p.ell(-rc, -58, 26, 26, '#f6b08a');
    p.ell(12 - rc, -48, 14, 16, '#f6b08a');
    p.ell(14 - rc, -42, 6, 5, '#7a3a2a', null);
    p.ell(16 - rc, -36, 4, 5 + Math.sin(t * 3) * 1.5, '#7cd33f', '#3f7a1d', 1.5);
    eyes(p, -8 - rc, -68, 0.9);
  },
  chicken(p, ctx, w, t, rc) {
    p.rr(-18, -26, 36, 26, 6, '#5c6b80');
    ctx.save(); ctx.translate(-rc, -50); ctx.rotate(-0.15);
    p.rr(-26, -16, 52, 30, 10, '#8a9bb3'); p.rr(22, -12, 8, 22, 3, '#5c6b80');
    ctx.restore();
    p.ell(26 - rc, -70, 10, 10, '#ffd21f'); p.poly([[34 - rc, -72], [44 - rc, -69], [34 - rc, -66]], '#ff8c1a', OUT, 2);
    p.ell(24 - rc, -82, 4, 6, '#e8352b', null); p.ell(29 - rc, -73, 2, 2, '#111', null);
    eyes(p, -10 - rc, -54, 0.8);
  },
  custard(p, ctx, w, t, rc) {
    p.rr(-26, -22, 52, 18, 5, '#9b6a3c');
    p.ell(-18, -4, 8, 8, '#555'); p.ell(18, -4, 8, 8, '#555');
    const arm = (w.fireFx || 0) * 1.2;
    ctx.save(); ctx.translate(-6, -22); ctx.rotate(-0.4 - arm);
    p.rr(-4, -46, 8, 50, 3, '#c48b52'); p.ell(0, -50, 16, 8, '#ffe066'); p.ell(0, -54, 12, 5, '#fff4b0', null);
    ctx.restore();
    eyes(p, 8, -34, 0.7);
  },
  wall(p, ctx, w, t) { // pile of smelly socks
    const r = w.hp / w.maxHp;
    const socks = [['#ffffff', '#e8352b'], ['#ffd21f', '#2f7fe0'], ['#7ad0ff', '#ffffff'], ['#ff9ad1', '#8e5bb5'], ['#ffffff', '#22b36b']];
    const n = r > 0.66 ? 5 : r > 0.33 ? 4 : 3;
    for (let i = 0; i < n; i++) {
      const [a, b] = socks[i], y = -10 - i * 15, x = (i % 2 ? 6 : -6);
      ctx.save(); ctx.translate(x, y); ctx.rotate(i % 2 ? 0.2 : -0.15);
      p.rr(-26, -9, 46, 18, 8, a); p.ell(22, 2, 11, 9, a); p.line([[-14, -8], [-14, 8]], b, 4); p.line([[-4, -8], [-4, 8]], b, 4);
      ctx.restore();
    }
    for (let k = 0; k < 3; k++) p.line([[-16 + k * 14, -82], [-12 + k * 14, -92 + Math.sin(t * 4 + k) * 3], [-16 + k * 14, -102]], 'rgba(120,170,60,.7)', 2.5);
    const fx = Math.sin(t * 5) * 18, fy = Math.cos(t * 7) * 8; p.ell(fx, -96 + fy, 3, 2, '#222', null);
    if (r < 0.4) p.text('pong!', 0, -40, 12, '#ffffff', { stroke: OUT });
  },
  fart(p, ctx, w, t, rc) { // baked bean can cannon
    p.rr(-20, -22, 40, 22, 4, '#6b6b6b');
    ctx.save(); ctx.translate(-rc, -52); ctx.rotate(-0.12);
    p.rr(-24, -24, 48, 46, 6, '#f0a030'); p.rr(-24, -10, 48, 18, 2, '#3b7dd8', OUT, 2);
    p.text('BEANS', 0, -1, 11, '#ffffff');
    p.rr(22, -10, 14, 18, 4, '#9aa0a6');
    ctx.restore();
    if ((w.fireFx || 0) > 0.3) p.ell(48, -52, 12 * w.fireFx, 10 * w.fireFx, 'rgba(150,210,80,.7)', null);
    eyes(p, -6 - rc, -84, 0.75);
  },
  mine(p, ctx, w, t) { // whoopee cushion
    const armed = w.armT <= 0;
    const puff = armed ? 1 + Math.sin(t * 6) * 0.05 : 0.6;
    p.ell(0, -10 * puff, 28 * puff, 13 * puff, '#ff6fa8');
    p.rr(22 * puff, -16, 14, 10, 3, '#ff6fa8');
    p.ell(-6, -14 * puff, 8, 3, 'rgba(255,255,255,.6)', null);
    if (!armed) { ctx.beginPath(); ctx.arc(0, -42, 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - w.armT / 10)); ctx.lineWidth = 5; ctx.strokeStyle = '#ffd21f'; ctx.stroke(); p.text('...', 0, -42, 10, '#fff'); }
    else if (Math.sin(t * 8) > 0) p.ell(0, -32, 5, 5, '#ff3030', OUT, 2);
  },
  bomb(p, ctx, w, t) {
    const s = 1 + (1 - Math.max(0, w.fuseT) / 0.8) * 0.4;
    ctx.scale(s, s);
    p.ell(0, -30, 24, 24, '#5fae3e'); p.ell(-8, -40, 7, 5, 'rgba(255,255,255,.5)', null);
    p.rr(-6, -60, 12, 8, 2, '#777'); p.line([[0, -60], [6, -72]], '#7a5a3a', 3);
    p.ell(7, -74, 5 + Math.random() * 3, 5, '#ffb300', null);
    p.text('☠', 0, -28, 18, '#2b1a10');
  },
  calendar(p, ctx, w, t, rc) {
    p.rr(-24, -78, 48, 66, 6, '#ffffff'); p.rr(-24, -78, 48, 16, 6, '#e8352b');
    p.text('DEC', 0 - rc, -70, 10, '#fff'); p.text(String(1 + (Math.floor(t * 2 + (w.id || 0)) % 31)), -rc, -40, 22, '#222');
    p.ell(-12, -80, 3, 6, '#999'); p.ell(12, -80, 3, 6, '#999');
    p.rr(-10, -12, 20, 12, 3, '#7a5a3a');
  },
  popper(p, ctx, w, t, rc) {
    p.rr(-12, -22, 24, 22, 4, '#7a5a3a');
    ctx.save(); ctx.translate(-rc, -48); ctx.rotate(-0.6);
    p.poly([[-10, 24], [10, 24], [18, -24], [-18, -24]], '#ffd21f'); p.line([[-14, 0], [14, 0]], '#e8352b', 5); p.line([[-16, -12], [16, -12]], '#2f7fe0', 5);
    ctx.restore();
    for (let k = 0; k < 4; k++) p.rr(18 + k * 6, -84 + Math.sin(t * 4 + k) * 5, 4, 6, 1, ['#ff6fb5', '#2f7fe0', '#22b36b', '#ffd21f'][k], null);
    eyes(p, -2, -44, 0.6);
  },
  plaster(p, ctx, w, t, rc) {
    p.rr(-26, -56, 52, 50, 8, '#ffffff'); p.rr(-6, -48, 12, 34, 2, '#e8352b', null); p.rr(-17, -37, 34, 12, 2, '#e8352b', null);
    p.rr(-30 - rc, -66, 26, 9, 4, '#f1c79a', '#b07a4a', 2); eyes(p, 4, -70, 0.6);
  },
  fossil(p, ctx, w, t) {
    p.rr(-26, -22, 52, 18, 5, '#8b5a2b'); p.ell(-18, -4, 8, 8, '#555'); p.ell(18, -4, 8, 8, '#555');
    const arm = (w.fireFx || 0) * 1.2;
    ctx.save(); ctx.translate(-6, -22); ctx.rotate(-0.4 - arm);
    p.rr(-4, -46, 8, 50, 3, '#a4774a'); p.rr(-16, -58, 32, 9, 4, '#f6efdd'); p.ell(-16, -56, 6, 6, '#f6efdd'); p.ell(16, -56, 6, 6, '#f6efdd');
    ctx.restore();
    p.poly([[8, -26], [34, -30], [38, -44], [14, -46]], '#f1e7cf'); p.ell(26, -38, 3, 3, '#3a2a1a', null);
  },
  variety(p, ctx, w, t) {
    p.rr(-26, -48, 52, 46, 6, '#8e4fb8'); p.text('?', 0, -25, 28, '#ffd21f', { stroke: OUT });
    const spring = 8 + Math.abs(Math.sin(t * 3)) * 10;
    p.line([[0, -48], [0, -48 - spring]], '#c0c0c0', 4); p.ell(0, -58 - spring, 12, 12, '#ffd21f'); eyes(p, 0, -60 - spring, 0.5, false);
  },
  treasure(p, ctx, w, t) {
    const chew = w.chewT > 0;
    const open = chew ? Math.abs(Math.sin(t * 8)) * 0.3 : 0.6 + Math.sin(t * 2) * 0.1;
    p.rr(-30, -40, 60, 38, 6, '#9b6a3c'); p.rr(-30, -26, 60, 6, 1, '#ffd21f', null);
    ctx.save(); ctx.translate(-30, -40); ctx.rotate(-open);
    p.rr(0, -22, 60, 22, 8, '#b07a45'); ctx.restore();
    for (let k = 0; k < 5; k++) p.poly([[-26 + k * 12, -40], [-20 + k * 12, -30], [-14 + k * 12, -40]], '#ffffff', OUT, 1.5);
    if (chew) p.text('NOM NOM', 0, -78, 11, '#ffffff', { stroke: OUT }); else eyes(p, 0, -62, 0.6);
  },
  sprout(p, ctx, w, t, rc) {
    p.rr(-14, -26, 28, 26, 6, '#6b4a2b');
    p.ell(-rc, -56, 26, 24, '#6dbb3f'); p.line([[-18 - rc, -60], [18 - rc, -52]], '#4c8f2a', 3); p.line([[-14 - rc, -44], [10 - rc, -70]], '#4c8f2a', 3);
    p.rr(18 - rc, -62, 16, 12, 4, '#4c8f2a'); eyes(p, -6 - rc, -60, 0.8);
  },
};

// ---------- Shots ----------
export function drawShot(ctx, sh, px, py, size, t) {
  const p = P(ctx); const sc = size / 100;
  ctx.save(); ctx.translate(px, py); ctx.scale(sc, sc);
  const spin = t * 12;
  switch (sh.look) {
    case 'chicken': ctx.rotate(spin); p.ell(0, 0, 11, 7, '#ffd21f', OUT, 2); p.poly([[10, -2], [17, 0], [10, 2]], '#ff8c1a', OUT, 1.5); p.ell(-4, -6, 3, 4, '#e8352b', null); break;
    case 'custard': case 'custardShot': ctx.rotate(spin * 0.3); p.ell(0, 0, 13, 7, '#ffe066', OUT, 2); p.ell(0, -2, 9, 3, '#fff4b0', null); break;
    case 'giantPie': ctx.rotate(spin * 0.3); p.ell(0, 0, 20, 10, '#d9a05b', OUT, 2); p.ell(0, -3, 14, 5, '#ffe066', null); break;
    case 'calendar': ctx.rotate(spin); p.rr(-9, -11, 18, 22, 2, '#ffffff', OUT, 2); p.rr(-9, -11, 18, 6, 2, '#e8352b', null); break;
    case 'popper': p.rr(-5, -3, 10, 6, 1, ['#ff6fb5', '#2f7fe0', '#22b36b', '#ffd21f'][Math.floor(t * 10 + sh.x * 3) % 4], OUT, 1); p.rr(-12, 2, 6, 4, 1, '#ffd21f', null); break;
    case 'plaster': ctx.rotate(spin * 0.5); p.rr(-12, -4, 24, 8, 3, '#f1c79a', '#b07a4a', 1.5); break;
    case 'fossil': ctx.rotate(spin * 0.6); p.rr(-14, -4, 28, 8, 3, '#f6efdd', OUT, 2); p.ell(-14, -3, 5, 5, '#f6efdd'); p.ell(14, 3, 5, 5, '#f6efdd'); break;
    case 'sprout': p.ell(0, 0, 9, 9, '#6dbb3f', OUT, 2); p.line([[-5, -2], [5, 3]], '#4c8f2a', 2); break;
    default: p.ell(0, 0, 9, 8, '#7cd33f', '#3f7a1d', 2); p.ell(-3, -3, 3, 2, 'rgba(255,255,255,.6)', null);
  }
  ctx.restore();
}

// ---------- Caretaker's mop (lawnmower) ----------
export function drawMower(ctx, px, py, size, t, running) {
  const p = P(ctx); const sc = size / 100;
  ctx.save(); ctx.translate(px, py); ctx.scale(sc * 0.75, sc * 0.75);
  p.ell(0, 0, 30, 6, 'rgba(0,0,0,.2)', null);
  p.rr(-24, -26, 48, 22, 6, '#e8352b'); p.ell(-14, -2, 8, 8, '#333'); p.ell(14, -2, 8, 8, '#333');
  p.line([[-18, -26], [-30, -70]], '#7a5a3a', 5);
  for (let k = 0; k < 6; k++) p.line([[-34 + k * 2, -66], [-40 + k * 3, -40 + (running ? Math.sin(t * 30 + k) * 4 : 0)]], '#e9e3c9', 3);
  p.text('MOP', 0, -15, 11, '#fff');
  if (running) p.text('MR MOP!', 0, -88, 16, '#ffd21f', { stroke: OUT });
  ctx.restore();
}

// ---------- Background ----------
export function drawBackground(ctx, L, theme, t = 0) {
  const p = P(ctx);
  const { W, H, ox, oy, tile, rows, cols } = L;
  // sky / surround
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, theme.sky[0]); g.addColorStop(1, theme.sky[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // ground under the board
  ctx.fillStyle = theme.path; ctx.fillRect(0, oy - tile * 0.25, W, rows * tile + tile * 0.5);
  // lawn checker
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    ctx.fillStyle = theme.ground[(r + c) % 2];
    ctx.fillRect(ox + c * tile, oy + r * tile, tile + 0.5, tile + 0.5);
  }
  ctx.strokeStyle = 'rgba(0,0,0,.08)'; ctx.lineWidth = 2;
  for (let r = 1; r < rows; r++) { ctx.beginPath(); ctx.moveTo(ox, oy + r * tile); ctx.lineTo(ox + cols * tile, oy + r * tile); ctx.stroke(); }
  drawProps(p, ctx, L, theme);
  // the school on the left: Pownall Green
  const sx = 0, sw = ox - tile * 0.05;
  const by = oy - tile * 0.3, bh = rows * tile + tile * 0.6;
  ctx.fillStyle = '#b5523b'; ctx.fillRect(sx, by, sw, bh);
  ctx.fillStyle = 'rgba(0,0,0,.12)';
  for (let y = by; y < by + bh; y += tile * 0.18) for (let x = sx + ((y / (tile * 0.18)) % 2 ? 0 : tile * 0.15); x < sw; x += tile * 0.3) ctx.fillRect(x, y, tile * 0.28, tile * 0.16);
  ctx.fillStyle = '#7d3326'; ctx.fillRect(sw - tile * 0.12, by, tile * 0.12, bh);
  for (let r = 0; r < rows; r++) { // a door per lane
    const dy = oy + r * tile + tile * 0.18;
    p.rr(sw - tile * 0.5, dy, tile * 0.38, tile * 0.7, 4, '#2f7fe0', '#1d3f6e', 2);
    p.ell(sw - tile * 0.2, dy + tile * 0.38, 2.5, 2.5, '#ffd21f', null);
  }
  // sign
  ctx.save(); ctx.translate(sw * 0.45, by + 4);
  const sgw = Math.min(sw * 0.9, tile * 1.2);
  p.rr(-sgw / 2, 0, sgw, tile * 0.42, 6, '#1d6b3a', '#0e3b1f', 2);
  p.text('POWNALL', 0, tile * 0.13, Math.max(8, tile * 0.13), '#fff');
  p.text('GREEN', 0, tile * 0.29, Math.max(8, tile * 0.13), '#ffd21f');
  ctx.restore();
}

function drawProps(p, ctx, L, theme) {
  const { W, ox, oy, tile, rows, cols } = L;
  const right = ox + cols * tile;
  const top = oy - tile * 0.25;
  switch (theme.props) {
    case 'playground':
      for (let k = 0; k < 4; k++) { ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 3; ctx.strokeRect(right + 6, oy + tile * (0.3 + k * 0.6), tile * 0.4, tile * 0.5); }
      break;
    case 'party':
      for (let x = ox; x < right; x += tile * 0.5) p.poly([[x, top], [x + tile * 0.5, top], [x + tile * 0.25, top + tile * 0.22]], ['#ff6fb5', '#ffd21f', '#2f7fe0', '#22b36b'][Math.floor((x - ox) / (tile * 0.5)) % 4], null);
      ctx.strokeStyle = '#555'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(ox, top); ctx.lineTo(right, top); ctx.stroke();
      break;
    case 'medic':
      for (let r = 0; r < rows; r++) { const y = oy + r * tile + tile * 0.5; p.rr(right + 6, y - 8, 16, 16, 3, '#ffffff', null); p.rr(right + 12, y - 6, 4, 12, 1, '#e8352b', null); p.rr(right + 8, y - 2, 12, 4, 1, '#e8352b', null); }
      break;
    case 'museum':
      ctx.globalAlpha = 0.35;
      for (let k = 0; k < 6; k++) p.line([[right + 4, oy + tile * (0.5 + k * 0.7)], [right + tile * 0.5, oy + tile * (0.6 + k * 0.7)]], '#f6efdd', 6);
      ctx.globalAlpha = 1;
      break;
    case 'stage':
      ctx.fillStyle = '#8b1d2c'; ctx.fillRect(right, top, W - right, rows * tile + tile * 0.5);
      for (let x = right; x < W; x += 10) { ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(x, top, 4, rows * tile + tile * 0.5); }
      for (let x = ox; x < right; x += tile * 0.7) p.ell(x, top + 3, 6, 4, '#ffe066', null);
      break;
    case 'treasure':
      p.line([[right + tile * 0.3, oy + rows * tile], [right + tile * 0.4, oy + tile]], '#8b5a2b', 8);
      for (let k = 0; k < 5; k++) p.ell(right + tile * 0.4 + Math.cos(k * 1.3) * 22, oy + tile + Math.sin(k * 1.3) * 10, 22, 8, '#2f9e44', null);
      p.text('X', ox + tile * 3.5, oy + tile * 2.5, tile * 0.5, 'rgba(200,40,40,.25)');
      break;
    case 'snow':
      for (let k = 0; k < 30; k++) p.ell((k * 97) % W, (k * 53) % (oy + rows * tile), 2, 2, 'rgba(255,255,255,.8)', null);
      p.ell(right + tile * 0.35, oy + rows * tile - tile * 0.3, tile * 0.25, tile * 0.25, '#ffffff', '#a9c0d6', 2);
      p.ell(right + tile * 0.35, oy + rows * tile - tile * 0.75, tile * 0.18, tile * 0.18, '#ffffff', '#a9c0d6', 2);
      break;
  }
}

// ---------- Small pictures for cards and the zombie guide ----------
export function iconCanvas(kind, type, theme, px = 64) {
  const c = document.createElement('canvas');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width = px * dpr; c.height = px * dpr; c.style.width = px + 'px'; c.style.height = px + 'px';
  const ctx = c.getContext('2d'); ctx.scale(dpr, dpr);
  if (kind === 'weapon') drawWeapon(ctx, { type, id: 1, level: 1, hp: 1, maxHp: 1, armT: 0, fuseT: 0.8, chewT: 0, stunT: 0 }, px / 2, px * 0.92, px * 0.85, 0);
  else {
    const z = { type, seed: 0.3, boss: type === 'boss', shield: 1, maxShield: 1, eating: false };
    drawZombie(ctx, z, px * 0.55, px * 0.97, px * (type === 'boss' ? 0.42 : 0.62), 0.4, theme);
  }
  return c;
}

// Game engine: pure logic, no DOM. Used by the browser game and by tools/simulate.mjs.
import { ROWS, COLS, ZOMBIES, BOSS, UPGRADE, ECON, weaponDefs, themeFor } from './content.js';

export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const EAT_DPS = 100;
const SHOT_SPEED = 5.5;

export function createGame({ week = 1, seed = Date.now() } = {}) {
  return {
    week, theme: themeFor(week), defs: weaponDefs(week),
    rng: mulberry32(seed >>> 0),
    phase: 'spell', wave: 0, waveTime: 0, battleTime: 0,
    stars: ECON.startStars, starsEarned: 0,
    weapons: [], zombies: [], shots: [], mowers: Array(ROWS).fill(true), runningMowers: [],
    spawnQueue: [], waveDuration: 0, hugeAnnounced: false, bossAnnounced: false,
    hearts: ECON.hearts, cd: {}, nextId: 1, kills: 0, hordeBeaten: false, mowersUsed: 0,
    events: [],
  };
}

const emit = (s, e) => { if (s.events.length < 400) s.events.push(e); };

// ---------- Waves ----------
export function waveBudget(n) {
  const base = 5 + 3.1 * n + 0.42 * n * n;
  return Math.round(n > ECON.hordeWave ? base * Math.pow(1.12, n - ECON.hordeWave) : base);
}

function planWave(s, n) {
  const rng = s.rng;
  const D = Math.min(10 + 2.2 * n, 34);
  const types = Object.keys(ZOMBIES).filter(k => ZOMBIES[k].from <= n);
  let budget = waveBudget(n);
  const isBoss = n % ECON.hordeWave === 0;
  if (isBoss) budget = Math.round(budget * 0.7); // the boss takes up some of the wave
  const list = [];
  const rowLoad = Array(ROWS).fill(0);
  const pickRow = () => {
    let best = 0, min = Infinity;
    for (let r = 0; r < ROWS; r++) { const v = rowLoad[r] + rng() * 2.2; if (v < min) { min = v; best = r; } }
    return best;
  };
  // Mostly cheap zombies, with more of the tough ones in later waves
  while (budget > 0) {
    const affordable = types.filter(t => ZOMBIES[t].cost <= budget);
    if (!affordable.length) break;
    const weights = affordable.map(t => (ZOMBIES[t].cost === 1 ? 3 : 1.2 + n * 0.08));
    let x = rng() * weights.reduce((a, b) => a + b, 0), t = affordable[0];
    for (let i = 0; i < affordable.length; i++) { x -= weights[i]; if (x <= 0) { t = affordable[i]; break; } }
    budget -= ZOMBIES[t].cost;
    const row = pickRow(); rowLoad[row] += ZOMBIES[t].cost;
    list.push({ type: t, row });
  }
  // shuffle, then 70% spread out and the rest as the big final rush
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  const cut = Math.floor(list.length * 0.7);
  const q = list.map((z, i) => ({
    ...z,
    at: i < cut ? 3 + (i / Math.max(1, cut)) * (D * 0.72) : D * 0.82 + rng() * D * 0.16,
  }));
  if (isBoss) {
    const row = 1 + Math.floor(rng() * 3);
    q.push({ type: 'boss', row, at: D * 0.3 });
  }
  q.sort((a, b) => a.at - b.at);
  s.spawnQueue = q; s.waveDuration = D; s.hugeAnnounced = false; s.bossAnnounced = false;
}

export function startWave(s) {
  s.wave += 1; s.waveTime = 0; s.phase = 'battle'; s.cd = {};
  planWave(s, s.wave);
  emit(s, { type: 'waveStart', wave: s.wave });
}

function spawnZombie(s, type, row, x = COLS + 0.6) {
  let z;
  if (type === 'boss') {
    const lvl = Math.max(1, s.wave / ECON.hordeWave);
    const hp = Math.round(BOSS.hp * Math.pow(lvl, 1.35));
    z = { type, hp, maxHp: hp, shield: 0, speed: BOSS.speed, boss: true };
  } else {
    const d = ZOMBIES[type];
    const scale = s.wave > ECON.hordeWave ? 1 + (s.wave - ECON.hordeWave) * 0.06 : 1;
    const hp = Math.round(d.hp * scale);
    z = { type, hp, maxHp: hp, shield: d.shield || 0, maxShield: d.shield || 0, speed: d.speed };
  }
  Object.assign(z, {
    id: s.nextId++, row, rowF: row, x, slowT: 0, slowAmt: 0, stickT: 0, eating: false,
    jumped: false, switched: false, burpT: 0, summonT: 0, smashT: 0, born: s.battleTime, seed: s.rng(),
  });
  s.zombies.push(z);
  emit(s, { type: 'spawn', z });
  return z;
}

// ---------- Placement ----------
export function weaponAt(s, row, col) { return s.weapons.find(w => w.row === row && w.col === col); }
export function canPlace(s, type, row, col) {
  const d = s.defs[type];
  if (!d) return 'unknown';
  if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return 'off';
  if (weaponAt(s, row, col)) return 'taken';
  if (s.stars < d.cost) return 'stars';
  if (s.phase === 'battle' && (s.cd[type] || 0) > 0) return 'cooldown';
  if (s.phase !== 'battle' && s.phase !== 'prep') return 'phase';
  return null;
}
export function place(s, type, row, col) {
  const why = canPlace(s, type, row, col);
  if (why) return why;
  const d = s.defs[type];
  s.stars -= d.cost;
  const w = { id: s.nextId++, type, row, col, level: 1, hp: d.hp, maxHp: d.hp, t: 0.4, stunT: 0, chewT: 0,
              armT: d.kind === 'mine' ? d.arm : 0, fuseT: d.kind === 'bomb' ? d.fuse : 0, placedAt: s.battleTime };
  s.weapons.push(w);
  if (s.phase === 'battle') s.cd[type] = d.cd;
  emit(s, { type: 'place', w });
  return null;
}
export function upgradeCost(s, w) { return Math.round(s.defs[w.type].cost * UPGRADE.costFactor * w.level / 5) * 5; }
export function canUpgrade(s, w) {
  const d = s.defs[w.type];
  if (['mine', 'bomb'].includes(d.kind)) return 'oneuse';
  if (w.level >= UPGRADE.max) return 'max';
  if (s.stars < upgradeCost(s, w)) return 'stars';
  return null;
}
export function upgrade(s, w) {
  const why = canUpgrade(s, w); if (why) return why;
  s.stars -= upgradeCost(s, w);
  w.level += 1;
  w.maxHp = Math.round(s.defs[w.type].hp * (1 + UPGRADE.mult * (w.level - 1)));
  w.hp = w.maxHp;
  emit(s, { type: 'upgrade', w });
  return null;
}
export function removeWeapon(s, w) {
  const refund = Math.round(s.defs[w.type].cost * 0.25 / 5) * 5;
  s.stars += refund;
  s.weapons = s.weapons.filter(x => x !== w);
  emit(s, { type: 'remove', w });
  return refund;
}
export function addStars(s, n) { s.stars += n; s.starsEarned += n; }
const power = w => 1 + UPGRADE.mult * (w.level - 1);

// ---------- Damage ----------
function hurt(s, z, dmg, { bypass = false, kind = 'hit' } = {}) {
  if (z.hp <= 0) return;
  if (z.shield > 0 && !bypass) {
    z.shield -= dmg;
    if (z.shield <= 0) { z.shield = 0; emit(s, { type: 'shieldBreak', z }); }
    emit(s, { type: 'hitShield', z });
    return;
  }
  z.hp -= dmg;
  emit(s, { type: 'hit', z, kind });
  if (z.hp <= 0) {
    s.kills++;
    emit(s, { type: 'die', z, kind });
    if (z.boss) emit(s, { type: 'bossDown', z });
  }
}

const inRowAhead = (s, row, x0, x1) => s.zombies.filter(z => z.hp > 0 && z.row === row && z.x >= x0 && z.x <= x1);

// ---------- Main update ----------
export function step(s, dt) {
  if (s.phase !== 'battle') return;
  s.battleTime += dt; s.waveTime += dt;
  for (const k in s.cd) s.cd[k] = Math.max(0, s.cd[k] - dt);

  // spawns
  while (s.spawnQueue.length && s.spawnQueue[0].at <= s.waveTime) {
    const q = s.spawnQueue.shift();
    if (q.type === 'boss' && !s.bossAnnounced) { s.bossAnnounced = true; emit(s, { type: 'boss' }); }
    spawnZombie(s, q.type, q.row);
  }
  if (!s.hugeAnnounced && s.waveTime > s.waveDuration * 0.78) { s.hugeAnnounced = true; emit(s, { type: 'huge' }); }

  updateWeapons(s, dt);
  updateShots(s, dt);
  updateZombies(s, dt);
  updateMowers(s, dt);

  s.zombies = s.zombies.filter(z => z.hp > 0);

  if (s.phase === 'battle' && !s.spawnQueue.length && !s.zombies.length) {
    s.phase = 'cleared';
    emit(s, { type: 'waveCleared', wave: s.wave });
    if (s.wave === ECON.hordeWave && !s.hordeBeaten) { s.hordeBeaten = true; emit(s, { type: 'hordeBeaten' }); }
  }
}

function updateWeapons(s, dt) {
  const maxX = COLS + 0.55;
  for (const w of [...s.weapons]) {
    const d = s.defs[w.type];
    if (w.stunT > 0) { w.stunT -= dt; continue; }
    const p = power(w);
    if (d.kind === 'mine') {
      if (w.armT > 0) { w.armT -= dt; if (w.armT <= 0) emit(s, { type: 'armed', w }); continue; }
      const hit = inRowAhead(s, w.row, w.col - 0.1, w.col + 1.4);
      if (hit.length) {
        inRowAhead(s, w.row, w.col - 0.3, w.col + 1.5).forEach(z => hurt(s, z, d.dmg, { bypass: true, kind: 'mine' }));
        s.weapons = s.weapons.filter(x => x !== w);
        emit(s, { type: 'mineBoom', w });
      }
      continue;
    }
    if (d.kind === 'bomb') {
      w.fuseT -= dt;
      if (w.fuseT <= 0) {
        s.zombies.forEach(z => { if (Math.abs(z.row - w.row) <= 1 && z.x >= w.col - 1 && z.x <= w.col + 2.1) hurt(s, z, d.dmg, { bypass: true, kind: 'bomb' }); });
        s.weapons = s.weapons.filter(x => x !== w);
        emit(s, { type: 'bombBoom', w });
      }
      continue;
    }
    if (d.kind === 'wall') continue;
    if (d.kind === 'chomper') {
      if (w.chewT > 0) { w.chewT -= dt; continue; }
      const target = inRowAhead(s, w.row, w.col + 0.4, w.col + 1.9).filter(z => !z.boss).sort((a, b) => a.x - b.x)[0];
      if (target) { target.hp = 0; s.kills++; emit(s, { type: 'die', z: target, kind: 'chomp' }); emit(s, { type: 'chomp', w }); w.chewT = d.chew / p; }
      continue;
    }
    w.t -= dt;
    if (w.t > 0) continue;
    if (d.kind === 'shooter') {
      const rows = d.spread ? [w.row - 1, w.row, w.row + 1].filter(r => r >= 0 && r < ROWS) : [w.row];
      const any = rows.some(r => inRowAhead(s, r, w.col + 0.3, maxX).length);
      if (!any) { w.t = 0.1; continue; }
      w.t = d.rate;
      const n = d.shots || 1;
      for (const r of rows) for (let i = 0; i < n; i++) {
        let dmg = d.dmg * p, look = w.type, slow = d.slow || 0, slowT = d.slowT || 0;
        if (d.random) {
          const roll = s.rng();
          if (roll < 0.5) { look = 'blaster'; } else if (roll < 0.85) { look = 'custardShot'; dmg = 45 * p; slow = 0.5; slowT = 3; } else { look = 'giantPie'; dmg = 95 * p; }
        }
        s.shots.push({ row: r, x: w.col + 0.75 - i * 0.35, dmg, slow, slowT, stick: d.stick || 0, pierce: !!d.pierce, hits: [], look, lob: false });
      }
      emit(s, { type: 'fire', w });
    } else if (d.kind === 'lobber') {
      const target = inRowAhead(s, w.row, w.col + 0.5, maxX).sort((a, b) => a.x - b.x)[0];
      if (!target) { w.t = 0.1; continue; }
      w.t = d.rate;
      s.shots.push({ row: w.row, lob: true, x0: w.col + 0.6, x: w.col + 0.6, tx: target.x, target: target.id, t: 0, T: 0.85, dmg: d.dmg * p,
                     slow: d.slow || 0, slowT: d.slowT || 0, look: w.type });
      emit(s, { type: 'lob', w });
    } else if (d.kind === 'cloud') {
      const hit = inRowAhead(s, w.row, w.col + 0.5, w.col + 0.5 + d.range);
      if (!hit.length) { w.t = 0.1; continue; }
      w.t = d.rate;
      hit.forEach(z => hurt(s, z, d.dmg * p, { bypass: true, kind: 'fart' }));
      emit(s, { type: 'fart', w });
    }
  }
}

function updateShots(s, dt) {
  for (const sh of s.shots) {
    if (sh.lob) {
      sh.t += dt;
      const tz = s.zombies.find(z => z.id === sh.target && z.hp > 0);
      if (tz) sh.tx = tz.x;
      sh.x = sh.x0 + (sh.tx - sh.x0) * Math.min(1, sh.t / sh.T);
      if (sh.t >= sh.T) {
        sh.done = true;
        if (tz) { hurt(s, tz, sh.dmg, { bypass: true, kind: sh.look }); if (sh.slow) { tz.slowT = sh.slowT; tz.slowAmt = sh.slow; } }
        emit(s, { type: 'splat', row: sh.row, x: sh.x, look: sh.look });
      }
      continue;
    }
    sh.x += SHOT_SPEED * dt;
    if (sh.x > COLS + 1) { sh.done = true; continue; }
    const targets = s.zombies.filter(z => z.hp > 0 && z.row === sh.row && Math.abs(z.x - sh.x) < 0.28 && !sh.hits.includes(z.id));
    for (const z of targets) {
      hurt(s, z, sh.dmg, { kind: sh.look });
      if (sh.slow && !(z.shield > 0)) { z.slowT = sh.slowT; z.slowAmt = sh.slow; }
      if (sh.stick && !z.boss) z.stickT = sh.stick;
      emit(s, { type: 'splat', row: sh.row, x: sh.x, look: sh.look });
      if (!sh.pierce) { sh.done = true; break; }
      sh.hits.push(z.id);
    }
  }
  s.shots = s.shots.filter(x => !x.done);
}

function blockingWeapon(s, z) {
  const front = z.x - 0.32;
  return s.weapons.find(w => w.row === z.row && s.defs[w.type].kind !== 'bomb' && front >= w.col + 0.15 && front <= w.col + 0.95);
}

function updateZombies(s, dt) {
  const recorders = s.zombies.filter(z => z.type === 'recorder' && z.hp > 0);
  for (const z of s.zombies) {
    if (z.hp <= 0) continue;
    z.rowF += (z.row - z.rowF) * Math.min(1, dt * 3);
    if (z.slowT > 0) z.slowT -= dt;
    if (z.stickT > 0) { z.stickT -= dt; continue; }
    let speed = z.speed * (z.slowT > 0 ? 1 - z.slowAmt : 1);
    if (z.type !== 'recorder' && recorders.some(r => Math.abs(r.x - z.x) < 1.6 && Math.abs(r.row - z.row) <= 1)) speed *= 1.4;

    // special moves
    if (z.type === 'supply' && !z.switched && z.x < COLS * 0.6) {
      z.switched = true;
      const opts = [z.row - 1, z.row + 1].filter(r => r >= 0 && r < ROWS);
      z.row = opts[Math.floor(s.rng() * opts.length)];
      emit(s, { type: 'laneSwitch', z });
    }
    if (z.type === 'burps') {
      z.burpT += dt;
      if (z.burpT > 7) {
        const near = s.weapons.filter(w => w.row === z.row && z.x - (w.col + 0.5) > 0 && z.x - (w.col + 0.5) < 2.3);
        if (near.length) { near.forEach(w => { w.stunT = 2.5; }); z.burpT = 0; emit(s, { type: 'burp', z }); }
      }
    }
    if (z.boss) {
      z.summonT += dt;
      if (z.summonT > BOSS.summonEvery && z.x < COLS + 0.2) {
        z.summonT = 0;
        [z.row - 1, z.row + 1].filter(r => r >= 0 && r < ROWS).forEach(r => spawnZombie(s, 'snooze', r, Math.min(z.x + 0.2, COLS + 0.3)));
        emit(s, { type: 'summon', z });
      }
    }

    const w = blockingWeapon(s, z);
    if (w) {
      if (z.type === 'larry' && !z.jumped) {
        z.jumped = true; z.x = w.col - 0.05; z.speed = 0.24;
        emit(s, { type: 'vault', z });
        continue;
      }
      z.eating = true;
      if (z.boss) {
        z.smashT += dt;
        if (z.smashT >= BOSS.smash) { z.smashT = 0; s.weapons = s.weapons.filter(x => x !== w); emit(s, { type: 'smash', w, z }); }
      } else {
        w.hp -= (z.type === 'burps' ? 150 : EAT_DPS) * dt;
        if (w.hp <= 0) { s.weapons = s.weapons.filter(x => x !== w); emit(s, { type: 'eaten', w, z }); }
      }
      continue;
    }
    z.eating = false;
    z.x -= speed * dt;

    if (z.x < 0.1 && s.mowers[z.row]) {
      s.mowers[z.row] = false; s.mowersUsed++;
      s.runningMowers.push({ row: z.row, x: -0.3 });
      emit(s, { type: 'mower', row: z.row });
    }
    if (z.x < -0.35) {
      s.hearts -= z.boss ? s.hearts : 1;
      z.hp = 0;
      emit(s, { type: 'schoolHit', z, hearts: s.hearts });
      if (s.hearts <= 0) { s.hearts = 0; s.phase = 'over'; emit(s, { type: 'gameOver', z }); return; }
    }
  }
}

function updateMowers(s, dt) {
  for (const m of s.runningMowers) {
    m.x += 5 * dt;
    s.zombies.forEach(z => { if (z.hp > 0 && z.row === m.row && Math.abs(z.x - m.x) < 0.45) { z.hp = 0; s.kills++; emit(s, { type: 'die', z, kind: 'mower' }); } });
  }
  s.runningMowers = s.runningMowers.filter(m => m.x < COLS + 1.5);
}

export function score(s) { return Math.floor(s.battleTime); }

// Balance simulator: plays the real engine with bots of different spelling accuracy and placement skill.
// Run: node tools/simulate.mjs
import { createGame, startWave, step, place, upgrade, canUpgrade, weaponAt, addStars, mulberry32 } from '../js/engine.js';
import { ROWS, COLS, ECON, themeFor } from '../js/content.js';

const DT = 1 / 30;
const SPELL_ROUND_SECONDS = 40;  // estimate of a 3-challenge round for a 7 year old
const PREP_SECONDS = 8;

function spellingRound(s, acc, rng) {
  let stars = 0;
  for (let i = 0; i < ECON.tasksPerRound; i++) {
    if (rng() < acc) stars += ECON.reward.first;
    else if (rng() < 0.55) stars += ECON.reward.second;
    else stars += ECON.reward.copied;
  }
  addStars(s, stars);
}

// ---- Good placement: shooters at the back, walls at the front, bombs when needed ----
function goodPlan(s) {
  const sp = themeFor(s.week).special.id;
  const plan = [];
  const rows = [2, 1, 3, 0, 4];
  rows.forEach(r => plan.push(['blaster', r, 0]));
  if (s.wave >= 1) rows.forEach(r => plan.push(['wall', r, 5]));
  rows.forEach(r => plan.push(['chicken', r, 1]));
  rows.forEach(r => plan.push(['custard', r, 2]));
  rows.forEach(r => plan.push([sp === 'treasure' ? 'blaster' : sp, r, 3]));
  rows.forEach(r => plan.push(['up', r, 1]));
  rows.forEach(r => plan.push(['fart', r, 4]));
  rows.forEach(r => plan.push(['up', r, 3]));
  rows.forEach(r => plan.push(['up', r, 0]));
  rows.forEach(r => plan.push(['up', r, 2]));
  rows.forEach(r => plan.push(['up', r, 1]));
  rows.forEach(r => plan.push(['up', r, 3]));
  if (sp === 'treasure') rows.forEach(r => plan.push(['treasure', r, 6]));
  return plan;
}
function goodSpend(s, reserve) {
  for (const [type, r, c] of goodPlan(s)) {
    const w = weaponAt(s, r, c);
    if (type === 'up') {
      if (!w) continue;
      const why = canUpgrade(s, w);
      if (why === 'max' || why === 'oneuse') continue;
      if (why === 'stars' || s.stars - reserve < 0) return;
      if (s.stars - reserve < 0) return;
      upgrade(s, w); continue;
    }
    if (w) continue;
    if (s.stars - s.defs[type].cost < reserve) return;
    if (place(s, type, r, c)) return;
  }
}
function goodReact(s) {
  const boss = s.zombies.find(z => z.boss && z.hp > 0);
  if (boss) {
    if (!s._mined && s.stars >= 25) { const c = Math.min(6, Math.floor(boss.x) - 1); if (!weaponAt(s, boss.row, c) && !place(s, 'mine', boss.row, c)) s._mined = true; }
    if (boss.x < 6 && s.stars >= 150) {
      const c = Math.max(0, Math.min(COLS - 1, Math.floor(boss.x - 0.4)));
      for (const cc of [c, c - 1, c + 1]) if (cc >= 0 && cc < COLS && !weaponAt(s, boss.row, cc) && !place(s, 'bomb', boss.row, cc)) break;
    }
  }
  // emergency: zombie very close in a row
  for (let r = 0; r < ROWS; r++) {
    const close = s.zombies.filter(z => z.row === r && z.hp > 0 && z.x < 2.2);
    if (close.length >= 2 && s.stars >= 150) { const c = Math.max(0, Math.floor(close[0].x)); if (!weaponAt(s, r, c)) place(s, 'bomb', r, c); }
  }
  // rebuild socks
  for (let r = 0; r < ROWS; r++) if (!weaponAt(s, r, 5) && s.stars >= 50 && !s.zombies.some(z => z.row === r && z.x < 5.9 && z.x > 4.9)) place(s, 'wall', r, 5);
  goodSpend(s, boss || s.wave % ECON.hordeWave === 0 ? 150 : 0);
}

// ---- Poor placement: random cells and random choices ----
function badSpend(s, rng) {
  for (let tries = 0; tries < 40; tries++) {
    const types = Object.keys(s.defs).filter(t => s.defs[t].cost <= s.stars);
    if (!types.length) return;
    const t = types[Math.floor(rng() * types.length)];
    const r = Math.floor(rng() * ROWS), c = Math.floor(rng() * COLS);
    place(s, t, r, c);
  }
}
// ---- Clumped placement: everything crammed into the middle rows ----
function clumpSpend(s) {
  for (const c of [0, 1, 2, 3, 4, 5]) for (const r of [2, 1, 3]) {
    const t = c === 5 ? 'wall' : c % 2 ? 'chicken' : 'blaster';
    if (!weaponAt(s, r, c) && s.stars >= s.defs[t].cost) place(s, t, r, c);
  }
  for (const w of s.weapons) if (!canUpgrade(s, w)) upgrade(s, w);
}

function run({ acc, style, seed, week = 4, maxWave = 12, react = true }) {
  const rng = mulberry32(seed * 7919);
  const s = createGame({ week, seed });
  let clock = 0, minutesToHorde = null;
  while (s.wave < maxWave) {
    spellingRound(s, acc, rng); clock += SPELL_ROUND_SECONDS;
    s.phase = 'prep';
    if (style === 'good') goodSpend(s, (s.wave + 1) % ECON.hordeWave === 0 ? 150 : 0);
    else if (style === 'bad') badSpend(s, rng);
    else clumpSpend(s);
    clock += PREP_SECONDS;
    if (globalThis.TRACE) console.log('wave', s.wave+1, 'stars left', s.stars, 'weapons', s.weapons.map(w=>w.type[0]+w.row+w.col+'L'+w.level).join(' '));
    startWave(s); s._mined = false;
    let guard = 0;
    while (s.phase === 'battle' && guard++ < 30 * 400) {
      step(s, DT);
      if (style === 'good' && react && guard % 6 === 0) goodReact(s);
      if (style !== 'good' && guard % 30 === 0) style === 'bad' ? badSpend(s, rng) : clumpSpend(s);
      if (globalThis.TRACE) for (const e of s.events) if (['mower','gameOver','eaten','smash','boss','bossDown'].includes(e.type)) console.log('  w'+s.wave, s.waveTime.toFixed(1), e.type, e.z?.type||'', e.row??e.z?.row??'', e.w?.type||'');
      s.events.length = 0;
    }
    if (s.phase === 'over') break;
    if (s.wave === ECON.hordeWave) minutesToHorde = (clock + s.battleTime) / 60;
  }
  if (globalThis.TRACE) console.log('battle per wave', (s.battleTime / s.wave).toFixed(1));
  return { horde: s.hordeBeaten, wave: s.wave, survived: s.phase !== 'over' ? s.wave : s.wave - 1, battle: s.battleTime,
           mowers: s.mowersUsed, minutesToHorde, earned: s.starsEarned };
}

export { run };
if (process.argv[2] === "trace") { globalThis.TRACE = true; console.log(run({ acc: 1, style: "good", seed: 1, week: 4 })); process.exit(0); }
const N = +(process.argv[2] || 40);
const weeks = (process.argv[3] || '1,2,3,4,5,6,xmas').split(',').map(w => (w === 'xmas' ? w : +w));
const configs = [
  { acc: 1.0, style: 'good', label: '100% spelling, good placement' },
  { acc: 1.0, style: 'good', react: false, label: '100% spelling, good placement, never uses bombs' },
  { acc: 0.75, style: 'good', label: '75% spelling, good placement' },
  { acc: 0.5, style: 'good', label: '50% spelling, good placement' },
  { acc: 0.25, style: 'good', label: '25% spelling, good placement' },
  { acc: 1.0, style: 'clump', label: '100% spelling, everything in middle lanes' },
  { acc: 1.0, style: 'bad', label: '100% spelling, random placement' },
];
console.log(`Runs per config per week: ${N}, weeks: ${weeks.join(',')}`);
for (const cfg of configs) {
  const res = [];
  for (const week of weeks) for (let i = 0; i < N; i++) res.push(run({ ...cfg, seed: i + 1, week }));
  const winRate = res.filter(r => r.horde).length / res.length;
  const avgWave = res.reduce((a, r) => a + r.survived, 0) / res.length;
  const mins = res.filter(r => r.minutesToHorde).map(r => r.minutesToHorde);
  const avgMin = mins.length ? (mins.reduce((a, b) => a + b, 0) / mins.length).toFixed(1) : '-';
  const mowers = (res.filter(r => r.horde).reduce((a, r) => a + r.mowers, 0) / Math.max(1, res.filter(r => r.horde).length)).toFixed(1);
  const byWeek = weeks.map(w => { const rr = res.filter((_, i) => weeks[Math.floor(i / N)] === w); return `${w}:${Math.round(100 * rr.filter(r => r.horde).length / rr.length)}%`; }).join(' ');
  console.log(`${cfg.label.padEnd(52)} beat horde ${(winRate * 100).toFixed(0).padStart(3)}%  avg waves survived ${avgWave.toFixed(1).padStart(4)}  mins to horde ${avgMin}  mowers used ${mowers}  [${byWeek}]`);
}

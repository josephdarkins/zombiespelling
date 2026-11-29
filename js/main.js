// Zombie Teachers vs Pownall Green: screens, input, drawing loop and leaderboard.
import { ROWS, COLS, ZOMBIES, ECON, themeFor, weaponOrder } from './content.js';
import { createGame, startWave, step, place, canPlace, weaponAt, upgrade, canUpgrade, upgradeCost, removeWeapon, addStars, score } from './engine.js';
import { WEEKS, WEEK_ORDER, currentWeek, testDateText } from './words.js';
import { drawBackground, drawZombie, drawWeapon, drawShot, drawMower, iconCanvas, drawStar } from './art.js';
import { sfx, unlockAudio, isMuted, setMuted, moan, say } from './audio.js';
import { runRound } from './spelling.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem('zt-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('zt-' + k, JSON.stringify(v)); } catch (e) {} },
};
const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const cleanName = s => String(s || '').replace(/[^A-Za-z0-9 '\-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 12);

// ---------- State ----------
let week = store.get('week', null);
const autoWeek = currentWeek();
if (!WEEKS[week] || store.get('weekSetOn', '') !== new Date().toDateString().slice(0, 10)) week = autoWeek;
let G = null;              // engine state
let selected = null;       // card selected in the tray
let paused = false;
let memory = {};           // spelling memory for this game
let spellLog = [];         // results for grown-ups
let round = 0;
let particles = [];
let shake = 0;
let seenTypes = new Set();
let L = null;              // layout
let hover = null;
let lastMoan = 0;
let afterHorde = false;

// ---------- Title screen ----------
function weekLabel(k) { return k === 'xmas' ? 'Christmas' : 'Week ' + k; }
function renderWeeks() {
  $('weekChips').innerHTML = WEEK_ORDER.map(k => `<button class="chip ${String(k) === String(week) ? 'sel' : ''} ${String(k) === String(autoWeek) ? 'now' : ''}" data-k="${k}" role="radio" aria-checked="${String(k) === String(week)}">${weekLabel(k)}<small>${esc(WEEKS[k].title)}</small></button>`).join('');
  $('weekChips').querySelectorAll('.chip').forEach(b => b.onclick = () => {
    sfx.tap(); week = b.dataset.k === 'xmas' ? 'xmas' : +b.dataset.k;
    store.set('week', week); store.set('weekSetOn', new Date().toDateString().slice(0, 10)); renderWeeks();
  });
  const t = themeFor(week);
  const date = week !== 'xmas' ? testDateText(week) : '';
  $('testLine').textContent = (date ? `Spelling test: ${date}. ` : '') + `Battle at the ${t.setting} against ${t.boss.name}!`;
}
$('playerName').value = store.get('name', '');
$('playerName').addEventListener('input', e => store.set('name', cleanName(e.target.value)));
renderWeeks();

// animated title picture
const tc = $('titleCanvas');
function titleLoop(ts) {
  if (!$('title').classList.contains('show')) { requestAnimationFrame(titleLoop); return; }
  const t = ts / 1000, r = tc.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
  if (tc.width !== Math.round(r.width * dpr)) { tc.width = Math.round(r.width * dpr); tc.height = Math.round(r.height * dpr); }
  const ctx = tc.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const tile = Math.min(r.width / 6.2, r.height / 3.6);
  const Lt = { W: r.width, H: r.height, tile, ox: tile * 1.05, oy: (r.height - tile * 3) / 2 + tile * 0.25, rows: 3, cols: 6 };
  const theme = themeFor(week);
  drawBackground(ctx, Lt, theme, t);
  drawWeapon(ctx, { type: 'blaster', id: 1, level: 1 }, Lt.ox + tile * 0.5, Lt.oy + tile * 0.9, tile, t);
  drawWeapon(ctx, { type: 'fart', id: 2, level: 2 }, Lt.ox + tile * 1.5, Lt.oy + tile * 1.9, tile, t);
  drawWeapon(ctx, { type: 'wall', id: 3, level: 1, hp: 1, maxHp: 1 }, Lt.ox + tile * 2.5, Lt.oy + tile * 2.9, tile, t);
  const types = ['snooze', 'bogey', 'coach'];
  types.forEach((ty, i) => {
    const x = Lt.ox + tile * (6.4 - ((t * 0.25 + i * 0.37) % 1) * 3.2);
    drawZombie(ctx, { type: ty, seed: i * 0.3, eating: false }, x, Lt.oy + tile * (i + 0.9), tile, t, theme);
  });
  drawZombie(ctx, { type: 'boss', seed: 0.5, boss: true }, Lt.ox + tile * 5.2, Lt.oy + tile * 2.95, tile * 0.9, t, theme);
  requestAnimationFrame(titleLoop);
}
requestAnimationFrame(titleLoop);

$('playBtn').onclick = () => {
  unlockAudio(); sfx.tap();
  const name = cleanName($('playerName').value);
  if (!name) { $('playerName').focus(); $('playerName').placeholder = 'Type your name first!'; sfx.wrong(); return; }
  store.set('name', name);
  newGame();
};
$('boardBtn').onclick = () => { unlockAudio(); sfx.tap(); showLeaderboard(week); };
$('guideBtn').onclick = () => { unlockAudio(); sfx.tap(); showGuide(); };
$('setBtn').onclick = () => { unlockAudio(); sfx.tap(); showGrownUps(); };

function show(id) { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('show', s.id === id || (id === 'spell' && s.id === 'game'))); checkRotate(); }

// ---------- New game ----------
function newGame() {
  G = createGame({ week, seed: (Math.random() * 1e9) | 0 });
  memory = {}; spellLog = []; round = 0; particles = []; seenTypes = new Set(); afterHorde = false; selected = null; paused = false;
  buildTray();
  show('game');
  resize(); requestAnimationFrame(resize);
  spellingRound();
}

async function spellingRound() {
  round++;
  $('startWave').classList.remove('show');
  closePopover();
  show('spell');
  const root = $('spellRoot');
  const res = await runRound(root, {
    words: WEEKS[week].words, round, memory,
    onStars: n => { addStars(G, n); bumpStars(); },
  });
  spellLog.push(...res.results);
  show('game');
  G.phase = 'prep';
  updateHud();
  $('startWave').textContent = `Start wave ${G.wave + 1}!`;
  $('startWave').classList.add('show');
  if (G.wave === 0) toast(null, 'Place your weapons!', `Tap a weapon${L && L.mode === 'side' ? ' on the left' : ' at the top'}, then tap a square on the grass. Zombies come from the right.`);
  if (G.wave + 1 === ECON.hordeWave) toast('boss', `Next: ${G.theme.boss.name}!`, 'The Head is coming. Save some stars for a Stink Bomb!');
}

$('startWave').onclick = () => {
  unlockAudio(); sfx.tap();
  $('startWave').classList.remove('show');
  startWave(G);
};

// ---------- Tray ----------
function buildTray() {
  const tray = $('tray');
  tray.innerHTML = '';
  const order = weaponOrder(week);
  for (const type of order) {
    const d = G.defs[type];
    const b = document.createElement('button');
    b.className = 'card'; b.dataset.type = type; b.setAttribute('aria-label', `${d.name}, ${d.cost} stars`);
    b.appendChild(iconCanvas('weapon', type, G.theme, 44));
    b.insertAdjacentHTML('beforeend', `<span class="cd"></span><span class="cost">${d.cost}</span>`);
    b.onclick = () => { unlockAudio(); selectCard(type); };
    tray.appendChild(b);
  }
  const sh = document.createElement('button');
  sh.className = 'card shovel'; sh.dataset.type = 'shovel'; sh.setAttribute('aria-label', 'Sell a weapon');
  sh.innerHTML = '<svg viewBox="0 0 48 48" width="40" height="40" style="position:absolute;top:2px;left:7px"><path d="M30 6l8 8-12 12-8-8z" fill="#8a9bb3" stroke="#2b1a10" stroke-width="2.5"/><path d="M20 22L8 34a5 5 0 0 0 6 6l12-12" fill="none" stroke="#7a5a3a" stroke-width="5" stroke-linecap="round"/></svg><span class="cost">sell</span>';
  sh.onclick = () => selectCard('shovel');
  tray.appendChild(sh);
}
function selectCard(type) {
  closePopover();
  if (selected === type) { selected = null; } else {
    if (type !== 'shovel') {
      const d = G.defs[type];
      if (G.stars < d.cost) { sfx.wrong(); toast('weapon:' + type, d.name, `Needs ${d.cost} stars. Spell more words to earn stars!`); return; }
      toast('weapon:' + type, d.name, d.blurb);
    }
    selected = type; sfx.tap();
  }
  updateTray();
}
function updateTray() {
  $('tray').querySelectorAll('.card').forEach(b => {
    const t = b.dataset.type;
    b.classList.toggle('sel', selected === t);
    if (t === 'shovel') return;
    const d = G.defs[t];
    b.classList.toggle('poor', G.stars < d.cost);
    const cd = G.phase === 'battle' ? (G.cd[t] || 0) / d.cd : 0;
    b.querySelector('.cd').style.height = (cd * 100) + '%';
  });
}
let lastStars = -1;
function updateHud() {
  if (!G) return;
  if (G.stars !== lastStars) { $('starCount').textContent = G.stars; lastStars = G.stars; }
  $('waveLabel').textContent = G.wave ? `Wave ${G.wave}${G.hordeBeaten ? ' (endless)' : ''}` : 'Get ready';
  $('timeLabel').textContent = fmt(score(G));
  $('hearts').textContent = '♥'.repeat(G.hearts) + '♡'.repeat(Math.max(0, ECON.hearts - G.hearts));
  updateTray();
}
function bumpStars() { const b = document.querySelector('.stars-box'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); updateHud(); }

// ---------- Layout and input ----------
const cv = $('board'), ctx = cv.getContext('2d');
function resize() {
  const dpr = Math.min(2, devicePixelRatio || 1);
  const W = innerWidth, H = innerHeight;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  // Wide, short screens (phones on their side): weapons on the left, info on the right, board in the middle
  const mode = W / H >= 1.5 && H <= 640 ? 'side' : 'top';
  document.body.dataset.layout = mode;
  let x0 = 0, areaW = W, top = 0, areaH = H;
  if (mode === 'side') {
    x0 = document.querySelector('.hud').offsetWidth;
    areaW = W - x0 - document.querySelector('.panel').offsetWidth;
  } else {
    top = 76; areaH = H - top - 86;   // 86px strip under the board for messages and the start button
  }
  const tile = Math.max(30, Math.min(areaW / (COLS + 2.1), (areaH - 8) / (ROWS + 0.35)));
  const ox = x0 + Math.max(0, (areaW - (COLS + 2.1) * tile) / 2) + tile * 1.2;
  const oy = top + Math.max(tile * 0.32, (areaH - ROWS * tile) / 2 + tile * 0.1);
  L = { W, H, dpr, tile, ox, oy, rows: ROWS, cols: COLS, mode };
  bgCache = null;
  checkRotate();
}
addEventListener('resize', resize);
addEventListener('orientationchange', () => setTimeout(resize, 200));
function checkRotate() {
  const inGame = $('game').classList.contains('show') && !$('spell').classList.contains('show');
  const portraitPhone = innerHeight > innerWidth && innerWidth < 620;
  $('rotate').classList.toggle('show', inGame && portraitPhone);
  if (inGame && portraitPhone && G && G.phase === 'battle') paused = true;
}
function cellAt(ev) {
  const r = cv.getBoundingClientRect();
  const x = (ev.clientX - r.left - L.ox) / L.tile, y = (ev.clientY - r.top - L.oy) / L.tile;
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return { col: Math.floor(x), row: Math.floor(y) };
}
cv.addEventListener('pointermove', ev => { hover = selected ? cellAt(ev) : null; });
cv.addEventListener('pointerleave', () => { hover = null; });
cv.addEventListener('pointerdown', ev => {
  if (!G || paused) return;
  unlockAudio();
  const cell = cellAt(ev);
  closePopover();
  if (!cell) { selected = null; updateTray(); return; }
  const w = weaponAt(G, cell.row, cell.col);
  if (selected === 'shovel') {
    if (w) { const r = removeWeapon(G, w); sfx.place(); floatText(cell.col + 0.5, cell.row + 0.3, r ? `+${r}` : 'gone', '#ffd21f'); }
    selected = null; updateTray(); return;
  }
  if (selected) {
    const why = place(G, selected, cell.row, cell.col);
    if (!why) { sfx.place(); puff(cell.col + 0.5, cell.row + 0.8, '#ffffff', 8); selected = null; }
    else if (why === 'taken') { if (w) openPopover(w, ev); selected = null; }
    else if (why === 'stars') { sfx.wrong(); toast(null, 'Not enough stars', 'Spell more words to earn stars!'); }
    else if (why === 'cooldown') { sfx.wrong(); toast(null, 'Still reloading', 'That weapon needs a moment before you can place another.'); }
    updateTray(); updateHud(); return;
  }
  if (w) openPopover(w, ev);
});

function openPopover(w, ev) {
  const d = G.defs[w.type];
  const pop = $('popover');
  const why = canUpgrade(G, w);
  const cost = upgradeCost(G, w);
  pop.innerHTML = `<h3>${esc(d.name)}${w.level > 1 ? ` (level ${w.level})` : ''}</h3><p>${esc(d.blurb)}</p>
    ${why === 'oneuse' ? '' : why === 'max' ? '<p><b>Fully powered up!</b></p>' : `<button class="btn go" id="upBtn" ${why ? 'disabled' : ''}>Power up for ${cost} <span class="star-ico"></span></button>`}
    <button class="btn ghost" id="rmBtn" style="background:#e9e3d3;color:#20150d">Remove</button>`;
  pop.classList.add('show');
  const x = Math.min(innerWidth - pop.offsetWidth - 8, Math.max(8, ev.clientX - pop.offsetWidth / 2));
  const y = Math.min(innerHeight - pop.offsetHeight - 8, Math.max(80, ev.clientY - pop.offsetHeight - 16));
  pop.style.left = x + 'px'; pop.style.top = y + 'px';
  const up = $('upBtn'); if (up) up.onclick = () => { if (!upgrade(G, w)) { sfx.correct(); floatText(w.col + 0.5, w.row + 0.2, 'POWER UP!', '#ffd21f'); updateHud(); } closePopover(); };
  $('rmBtn').onclick = () => { removeWeapon(G, w); sfx.place(); updateHud(); closePopover(); };
}
function closePopover() { $('popover').classList.remove('show'); }

// ---------- Banners and toasts ----------
let bannerT = null;
function banner(html, ms = 1800) {
  const b = $('banner'); b.innerHTML = html; b.classList.add('show');
  clearTimeout(bannerT); bannerT = setTimeout(() => b.classList.remove('show'), ms);
}
let toastT = null, toastKey = null;
function toast(kind, title, text, tag = '') {
  const el = $('toast');
  el.innerHTML = '';
  if (kind && kind.startsWith('weapon:')) el.appendChild(iconCanvas('weapon', kind.slice(7), G.theme, 52));
  else if (kind) el.appendChild(iconCanvas('zombie', kind, G.theme, 60));
  el.insertAdjacentHTML('beforeend', `<div>${tag ? `<em>${esc(tag)}</em>` : ''}<b>${esc(title)}</b><small>${esc(text)}</small></div>`);
  el.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 5000);
}

// ---------- Particles ----------
function puff(x, y, color, n = 10, spread = 0.4) {
  for (let i = 0; i < n; i++) particles.push({ x, y, vx: (Math.random() - 0.5) * spread * 4, vy: -Math.random() * 1.5, life: 0.6 + Math.random() * 0.4, max: 1, r: 0.06 + Math.random() * 0.08, color, kind: 'dot' });
}
function cloud(x, y, w, color = 'rgba(140,200,70,') {
  for (let i = 0; i < 5; i++) particles.push({ x: x + Math.random() * w, y: y - Math.random() * 0.5, vx: (Math.random() - 0.5) * 0.3, vy: -0.2 - Math.random() * 0.3, life: 1.2, max: 1.2, r: 0.18 + Math.random() * 0.2, color, kind: 'cloud' });
}
function floatText(x, y, text, color = '#fff', size = 0.32) { particles.push({ x, y, vx: 0, vy: -0.6, life: 1.2, max: 1.2, text, color, size, kind: 'text' }); }
function corpse(z, how) {
  particles.push({ kind: 'corpse', z: { ...z, eating: false, flash: 0 }, x: z.x, y: z.rowF + 0.88, vx: how === 'mine' ? 1.5 : 0.3, vy: how === 'mine' ? -6 : 0, rot: 0, vr: how === 'mine' ? 8 : 2.2, life: how === 'mine' ? 1.6 : 0.9, max: 1, moon: how === 'mine' });
}

// ---------- Events from the engine ----------
const fireSound = { blaster: 'flick', chicken: 'squeak', popper: 'pop', calendar: 'flick', plaster: 'flick', sprout: 'flick', variety: 'boing' };
const splatColour = { blaster: '#7cd33f', chicken: '#ffd21f', custard: '#ffe066', custardShot: '#ffe066', giantPie: '#d9a05b', calendar: '#ffffff', popper: '#ff6fb5', plaster: '#f1c79a', fossil: '#f6efdd', sprout: '#6dbb3f' };
function handleEvents() {
  for (const e of G.events) {
    switch (e.type) {
      case 'fire': e.w.fireFx = 1; (sfx[fireSound[e.w.type]] || sfx.flick)(); break;
      case 'lob': e.w.fireFx = 1; sfx.boing(); break;
      case 'fart': e.w.fireFx = 1; sfx.fart(); cloud(e.w.col + 0.7, e.w.row + 0.75, G.defs[e.w.type].range); break;
      case 'splat': sfx.splat(); puff(e.x, e.row + 0.55, splatColour[e.look] || '#7cd33f', 5); break;
      case 'hit': e.z.flash = 1; break;
      case 'hitShield': e.z.flash = 0.5; break;
      case 'shieldBreak': sfx.shieldBreak(); floatText(e.z.x, e.z.rowF + 0.1, 'CLANG!', '#cfd8dc'); break;
      case 'die':
        corpse(e.z, e.kind);
        if (e.kind === 'chomp') floatText(e.z.x, e.z.rowF + 0.2, 'GULP!', '#ffd21f');
        break;
      case 'mineBoom': sfx.bigFart(); cloud(e.w.col, e.w.row + 0.8, 1.4, 'rgba(255,130,190,'); floatText(e.w.col + 0.5, e.w.row + 0.2, 'PFFRRRT!', '#ff6fa8', 0.45); shake = 0.3; break;
      case 'bombBoom': sfx.boom(); for (let r = -1; r <= 1; r++) cloud(e.w.col - 1, e.w.row + r + 0.8, 3); floatText(e.w.col + 0.5, e.w.row + 0.2, 'PONG!', '#9be15d', 0.6); shake = 0.6; break;
      case 'armed': sfx.pop(); break;
      case 'burp': e.z.burpFx = 1; sfx.burp(); shake = 0.2; break;
      case 'vault': sfx.boing(); floatText(e.z.x, e.z.rowF, 'WHEEE!', '#ffd21f'); break;
      case 'laneSwitch': floatText(e.z.x, e.z.rowF, 'Wrong class!', '#ffffff', 0.26); break;
      case 'summon': sfx.groan(); floatText(e.z.x, e.z.rowF - 0.3, 'More zombies!', '#ffd21f'); break;
      case 'smash': sfx.boom(); shake = 0.4; floatText(e.w.col + 0.5, e.w.row + 0.3, 'SMASH!', '#ff6b6b'); break;
      case 'eaten': sfx.chomp(); floatText(e.w.col + 0.5, e.w.row + 0.3, 'CHOMP!', '#ff6b6b'); break;
      case 'chomp': sfx.chomp(); break;
      case 'place': break;
      case 'mower': sfx.mower(); banner('MR MOP!<small>The caretaker saves the day (once per lane)</small>', 1400); break;
      case 'schoolHit': sfx.schoolHit(); shake = 0.6; banner(e.hearts > 0 ? `A zombie got in!<small>${e.hearts} door${e.hearts === 1 ? '' : 's'} left</small>` : 'They got in!', 1500); break;
      case 'waveStart': sfx.bell(); banner(`Wave ${e.wave}<small>${e.wave === ECON.hordeWave ? 'THE HORDE!' : e.wave > ECON.hordeWave ? 'Endless mode' : 'Here they come!'}</small>`); break;
      case 'boss': sfx.whistle(); sfx.groan(); banner(`${esc(G.theme.boss.name)}<small>THE HEAD IS HERE!</small>`, 2600); toast('boss', G.theme.boss.name, G.theme.boss.joke, 'BOSS'); break;
      case 'bossDown': sfx.fanfare(); banner(`You beat ${esc(G.theme.boss.name)}!`, 2200); break;
      case 'huge': sfx.whistle(); banner('A huge horde is coming!', 1600); break;
      case 'spawn': {
        const t = e.z.type;
        if (!seenTypes.has(t) && t !== 'boss') { seenTypes.add(t); toast(t, ZOMBIES[t].name, ZOMBIES[t].joke, 'NEW ZOMBIE'); }
        if (t === 'recorder') sfx.recorder();
        if (t === 'coach') sfx.whistle();
        if (performance.now() - lastMoan > 9000 && Math.random() < 0.35) { lastMoan = performance.now(); moan(); } else sfx.groan();
        break;
      }
      case 'waveCleared': onWaveCleared(); break;
      case 'gameOver': onGameOver(); break;
    }
  }
  G.events.length = 0;
}

function onWaveCleared() {
  sfx.correct();
  if (G.hordeBeaten && !afterHorde) {
    afterHorde = true;
    sfx.fanfare();
    setTimeout(() => modal(`<h2>You beat the horde!</h2>
      <p class="bigscore">${fmt(score(G))}</p>
      <p>Pownall Green is saved from ${esc(G.theme.boss.name)}! Now for <b>endless mode</b>: how long can you survive?</p>
      <div class="row"><button class="btn go" id="mEndless">Keep going!</button><button class="btn ghost" id="mStop">Finish and save my score</button></div>`, box => {
        box.querySelector('#mEndless').onclick = () => { closeModal(); spellingRound(); };
        box.querySelector('#mStop').onclick = () => { closeModal(); onGameOver(true); };
      }), 900);
    return;
  }
  banner(`Wave ${G.wave} cleared!<small>Spelling time: power up!</small>`, 1600);
  setTimeout(spellingRound, 1700);
}

// ---------- Game over and scores ----------
async function onGameOver(finished = false) {
  if (G.phase !== 'over') G.phase = 'over';
  if (!finished) sfx.sad();
  const secs = score(G);
  const name = cleanName(store.get('name', 'Player')) || 'Player';
  const entry = { name, seconds: secs, wave: G.hordeBeaten ? G.wave : G.wave, horde: G.hordeBeaten, week: String(week) };
  const practise = [...new Set(spellLog.filter(r => r.outcome !== 'first').map(r => r.w))];
  const firsts = spellLog.filter(r => r.outcome === 'first').length;
  const best = store.get('best-' + week, 0);
  if (secs > best) store.set('best-' + week, secs);
  setTimeout(() => modal(`<h2>${finished ? 'Brilliant defending!' : 'The zombies got in!'}</h2>
    <p class="bigscore">${fmt(secs)}</p>
    <p>You survived <b>${fmt(secs)}</b> and reached <b>wave ${G.wave}</b>${G.hordeBeaten ? ', and you <b>beat the horde</b>!' : '.'}${secs > best && best ? ' <b>New personal best!</b>' : ''}</p>
    <p>Spelling: <b>${firsts} of ${spellLog.length}</b> right first time.</p>
    ${practise.length ? `<p class="muted">Words to practise before the test:</p><div class="practise">${practise.map(w => `<span>${esc(w)}</span>`).join('')}</div>` : '<p class="muted">Every word right first time. Superstar speller!</p>'}
    <p class="muted" id="saveMsg">Saving your score...</p>
    <div class="row"><button class="btn go" id="mAgain">Play again</button><button class="btn ghost" id="mBoard">Leaderboard</button><button class="btn ghost" id="mMenu">Menu</button></div>`, box => {
      box.querySelector('#mAgain').onclick = () => { closeModal(); newGame(); };
      box.querySelector('#mBoard').onclick = () => { closeModal(); showLeaderboard(week, name); };
      box.querySelector('#mMenu').onclick = () => { closeModal(); G = null; show('title'); };
    }), finished ? 0 : 1200);
  const res = await submitScore(entry);
  const m = $('saveMsg');
  if (m) m.textContent = res.shared ? `Saved to the ${res.league} leaderboard${res.rank ? `: you're number ${res.rank}!` : '.'}` : 'Saved on this device.';
}

// ---------- Leaderboard ----------
function league() { return (store.get('league', '') || 'pownall').toLowerCase(); }
async function api(method, params, body) {
  const url = '/api/leaderboard?' + new URLSearchParams(params);
  const r = await fetch(url, { method, headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  if (!r.ok) throw new Error('api ' + r.status);
  return r.json();
}
function localBoard(wk) { return store.get(`lb-${league()}-${wk}`, []); }
function saveLocal(entry) {
  const key = `lb-${league()}-${entry.week}`;
  const list = store.get(key, []).filter(e => e.name !== entry.name || e.seconds > entry.seconds);
  if (!list.some(e => e.name === entry.name)) list.push(entry);
  list.sort((a, b) => b.seconds - a.seconds);
  store.set(key, list.slice(0, 50));
}
async function submitScore(entry) {
  saveLocal(entry);
  try {
    const r = await api('POST', { league: league(), week: entry.week }, entry);
    return { shared: true, league: league(), rank: r.rank };
  } catch (e) { return { shared: false }; }
}
async function showLeaderboard(wk, me = store.get('name', '')) {
  const draw = async (k) => {
    modal(`<h2>Leaderboard</h2>
      <div class="tabs">${WEEK_ORDER.map(x => `<button class="chip ${String(x) === String(k) ? 'sel' : ''}" data-k="${x}">${weekLabel(x)}</button>`).join('')}</div>
      <p class="muted" id="lbNote">Loading...</p><ol class="lb" id="lbList"></ol>
      <div class="row"><button class="btn go" id="lbClose">Close</button></div>`, box => {
        box.querySelectorAll('.tabs .chip').forEach(b => b.onclick = () => { sfx.tap(); draw(b.dataset.k); });
        box.querySelector('#lbClose').onclick = closeModal;
      });
    let list, shared = true;
    try { list = (await api('GET', { league: league(), week: k })).entries; }
    catch (e) { list = localBoard(k); shared = false; }
    const note = $('lbNote'); if (!note) return;
    note.textContent = shared ? `League: ${league()}. Longest survival time wins.` : 'Scores on this device (the shared leaderboard is not set up yet).';
    $('lbList').innerHTML = list.length ? list.slice(0, 20).map((e, i) => `<li class="${e.name === me ? 'me' : ''}"><span class="rk">${i + 1}</span><span class="nm">${esc(e.name)}<small>wave ${esc(e.wave)}${e.horde ? ', beat the horde' : ''}</small></span><span class="sc">${fmt(+e.seconds || 0)}</span></li>`).join('')
      : '<li><span></span><span class="nm">No scores yet. Be the first!</span><span></span></li>';
  };
  draw(String(wk));
}

// ---------- Guide and grown-ups ----------
function showGuide() {
  const theme = themeFor(week);
  const zs = Object.entries(ZOMBIES).map(([k, z]) => ({ k, name: z.name, joke: z.joke }));
  zs.push({ k: 'boss', name: theme.boss.name + ' (the boss)', joke: theme.boss.joke });
  modal(`<h2>Zombie spotter's guide</h2><p class="muted">All the teachers are made up. Any resemblance to a real teacher is a total coincidence!</p>
    <div class="guide" id="guideList"></div><div class="row"><button class="btn go" id="gClose">Close</button></div>`, box => {
      const list = box.querySelector('#guideList');
      for (const z of zs) {
        const d = document.createElement('div');
        d.appendChild(iconCanvas('zombie', z.k, theme, 70));
        d.insertAdjacentHTML('beforeend', `<div><b>${esc(z.name)}</b><small>${esc(z.joke)}</small></div>`);
        list.appendChild(d);
      }
      box.querySelector('#gClose').onclick = closeModal;
    });
}
function showGrownUps() {
  modal(`<h2>Grown-ups</h2>
    <div class="form">
      <p>Spelling earns stars between waves: <b>${ECON.reward.first}</b> for right first time, <b>${ECON.reward.second}</b> for a second try, and <b>${ECON.reward.copied}</b> for copying it after being shown. Each round tests three of this week's words in different ways.</p>
      <label for="lgIn">League code</label>
      <input id="lgIn" maxlength="16" value="${esc(store.get('league', ''))}" placeholder="pownall">
      <p class="muted">Families who use the same code share a leaderboard. Use first names or nicknames only.</p>
      <p class="muted">Score is the time survived in battle. Time spent spelling never counts, so nobody is rushed.</p>
    </div>
    <div class="row"><button class="btn go" id="gSave">Save</button></div>`, box => {
      box.querySelector('#gSave').onclick = () => { store.set('league', String(box.querySelector('#lgIn').value).toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 16)); closeModal(); };
    });
}

// ---------- Modal ----------
function modal(html, wire) { $('modalBox').innerHTML = html; $('modal').classList.add('show'); wire && wire($('modalBox')); }
function closeModal() { $('modal').classList.remove('show'); }

// ---------- Pause and mute ----------
function drawMute() { $('muteBtn').innerHTML = isMuted() ? '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 9l6 6M22 9l-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' : '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'; }
drawMute();
$('muteBtn').onclick = () => { setMuted(!isMuted()); unlockAudio(); drawMute(); };
$('pauseBtn').onclick = () => {
  sfx.tap(); paused = true;
  modal(`<h2>Paused</h2><p>Time out! The zombies are waiting.</p>
    <div class="row"><button class="btn go" id="pResume">Keep playing</button><button class="btn ghost" id="pQuit">Give up</button></div>`, box => {
      box.querySelector('#pResume').onclick = () => { closeModal(); paused = false; };
      box.querySelector('#pQuit').onclick = () => { closeModal(); paused = false; G.phase = 'over'; onGameOver(true); };
    });
};
document.addEventListener('visibilitychange', () => { if (document.hidden && G && G.phase === 'battle' && !paused) $('pauseBtn').onclick(); });

// ---------- Draw loop ----------
let bgCache = null;
function getBg() {
  if (bgCache) return bgCache;
  const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height;
  const x = c.getContext('2d'); x.setTransform(L.dpr, 0, 0, L.dpr, 0, 0);
  drawBackground(x, L, G.theme);
  bgCache = c; return c;
}
let last = performance.now(), acc = 0, hudT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (!G || !$('game').classList.contains('show')) { last = now; return; }
  let dt = Math.min(0.1, (now - last) / 1000); last = now;
  const running = G.phase === 'battle' && !paused && !$('modal').classList.contains('show') && !$('rotate').classList.contains('show');
  if (running) {
    acc += dt;
    while (acc >= 1 / 60) { step(G, 1 / 60); acc -= 1 / 60; handleEvents(); if (G.phase !== 'battle') break; }
  } else { acc = 0; if (G.events.length) handleEvents(); }
  const t = now / 1000;
  const fx = running ? dt : 0;
  // fade effects
  for (const z of G.zombies) { if (z.flash) z.flash = Math.max(0, z.flash - fx * 6); if (z.burpFx) z.burpFx = Math.max(0, z.burpFx - fx * 1.2); }
  for (const w of G.weapons) if (w.fireFx) w.fireFx = Math.max(0, w.fireFx - fx * 5);
  render(t, fx);
  hudT += dt; if (hudT > 0.15) { hudT = 0; updateHud(); }
}
requestAnimationFrame(frame);

function render(t, dt) {
  const { tile, ox, oy, dpr } = L;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(getBg(), 0, 0);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (shake > 0) { ctx.translate((Math.random() - 0.5) * shake * 16, (Math.random() - 0.5) * shake * 16); shake = Math.max(0, shake - dt * 2); }
  const X = x => ox + x * tile, Y = y => oy + y * tile;

  // placement ghost
  if (hover && selected && selected !== 'shovel') {
    const ok = !canPlace(G, selected, hover.row, hover.col) || canPlace(G, selected, hover.row, hover.col) === 'cooldown';
    ctx.fillStyle = ok ? 'rgba(255,255,255,.3)' : 'rgba(255,60,60,.3)';
    ctx.fillRect(X(hover.col), Y(hover.row), tile, tile);
    ctx.globalAlpha = 0.55;
    drawWeapon(ctx, { type: selected, id: 0, level: 1, hp: 1, maxHp: 1, armT: 10, fuseT: 0.8 }, X(hover.col + 0.5), Y(hover.row + 0.9), tile, t);
    ctx.globalAlpha = 1;
  } else if (selected && selected !== 'shovel' && G.phase !== 'over') {
    // gentle hint: light up empty squares
    ctx.fillStyle = 'rgba(255,255,255,.08)';
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (!weaponAt(G, r, c)) ctx.fillRect(X(c) + 3, Y(r) + 3, tile - 6, tile - 6);
  }

  // mowers
  for (let r = 0; r < ROWS; r++) if (G.mowers[r]) drawMower(ctx, X(-0.35), Y(r + 0.85), tile, t, false);
  for (const m of G.runningMowers) drawMower(ctx, X(m.x), Y(m.row + 0.85), tile, t, true);

  // weapons and zombies sorted by row so lower lanes overlap upper ones
  const things = [];
  for (const w of G.weapons) things.push({ y: w.row + 0.5, draw: () => drawWeapon(ctx, w, X(w.col + 0.5), Y(w.row + 0.9), tile, t) });
  for (const z of G.zombies) things.push({ y: z.rowF + 0.6, draw: () => {
    drawZombie(ctx, z, X(z.x), Y(z.rowF + 0.9), tile, t, G.theme);
    if (z.hp < z.maxHp || z.boss) {
      const w = tile * (z.boss ? 1.2 : 0.6), x = X(z.x) - w / 2, y = Y(z.rowF) - tile * (z.boss ? 1.05 : 0.38);
      ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(x, y, w, 6);
      ctx.fillStyle = z.boss ? '#ff4d4d' : '#7cd33f'; ctx.fillRect(x, y, w * Math.max(0, z.hp / z.maxHp), 6);
    }
  } });
  things.sort((a, b) => a.y - b.y).forEach(o => o.draw());

  // shots
  for (const sh of G.shots) {
    let y = sh.row + 0.45;
    if (sh.lob) { const k = Math.min(1, sh.t / sh.T); y -= Math.sin(k * Math.PI) * 1.1; }
    drawShot(ctx, sh, X(sh.x), Y(y), tile, t);
  }

  // particles
  for (const p of particles) {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.kind === 'dot') { p.vy += 4 * dt; ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(X(p.x), Y(p.y), p.r * tile, 0, Math.PI * 2); ctx.fill(); }
    else if (p.kind === 'cloud') { const a = Math.max(0, p.life / p.max) * 0.35; ctx.fillStyle = p.color + a + ')'; ctx.beginPath(); ctx.arc(X(p.x), Y(p.y), p.r * tile * (1.6 - p.life / p.max), 0, Math.PI * 2); ctx.fill(); }
    else if (p.kind === 'text') { ctx.globalAlpha = Math.min(1, p.life * 1.5); ctx.font = `700 ${p.size * tile}px Fredoka, sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 5; ctx.strokeStyle = '#2b1a10'; ctx.strokeText(p.text, X(p.x), Y(p.y)); ctx.fillStyle = p.color; ctx.fillText(p.text, X(p.x), Y(p.y)); }
    else if (p.kind === 'corpse') {
      if (p.moon) p.vy += 2 * dt;
      p.rot += p.vr * dt * (p.moon ? 1 : Math.max(0, 1.6 - p.rot));
      ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 2)); ctx.translate(X(p.x), Y(p.y)); ctx.rotate(p.moon ? p.rot : -Math.min(1.5, p.rot));
      drawZombie(ctx, p.z, 0, 0, tile, t, G.theme); ctx.restore();
      if (p.moon && p.life > 1.2) { ctx.globalAlpha = 1; drawStar(ctx, X(p.x) + 10, Y(p.y) - 10, 6); }
    }
    ctx.globalAlpha = 1;
  }
  particles = particles.filter(p => p.life > 0);
  if (particles.length > 500) particles.splice(0, particles.length - 500);
}

// ---------- Test hook (only with ?debug in the address) ----------
if (/[?&]debug/.test(location.search)) window.__zt = { get G() { return G; }, get L() { return L; }, addStars: n => { addStars(G, n); updateHud(); } };

// ---------- First visit tip ----------
if (!store.get('seenIntro', false)) store.set('seenIntro', true);

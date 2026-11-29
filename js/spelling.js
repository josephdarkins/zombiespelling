// Spelling rounds between waves: five ways to test each word, retries for smaller rewards, Spell Crash style feedback.
import { ECON } from './content.js';
import { sfx, say, canSpeak } from './audio.js';

const MODES = {
  spot:   { title: 'Spot it!',     help: 'Which one is spelled right?' },
  gap:    { title: 'Fill the gap!', help: 'Which bit is missing?' },
  chunk:  { title: 'Chunk it!',    help: 'Build the word from its chunks.' },
  build:  { title: 'Build it!',    help: 'Tap the letters in the right order.' },
  buster: { title: 'Brain Buster!', help: 'Spell the whole word by yourself.' },
};

const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Which word and which mode for each challenge in round n (1-based)
export function planRound(words, n, memory) {
  memory.queue = memory.queue && memory.queue.length >= 3 ? memory.queue : [...memory.queue || [], ...shuffle(words.map(w => w.w))];
  const tiers = n === 1 ? [['spot'], ['gap'], ['chunk']]
              : n === 2 ? [['gap'], ['chunk'], ['build']]
              : n < 5 ? [['spot', 'gap'], ['chunk', 'build'], ['build', 'buster']]
              : [['gap', 'chunk'], ['build'], ['buster']];
  const chosen = [];
  // words they got wrong come back first, tested a different way
  const redo = (memory.redo || []).filter(w => !chosen.includes(w));
  for (let i = 0; i < ECON.tasksPerRound; i++) {
    let w = redo.shift();
    if (!w || chosen.includes(w)) { w = memory.queue.find(x => !chosen.includes(x)); memory.queue = memory.queue.filter(x => x !== w); }
    else memory.redo = memory.redo.filter(x => x !== w);
    chosen.push(w);
  }
  return chosen.map((w, i) => {
    const word = words.find(x => x.w === w);
    let mode = pick(tiers[i]);
    if (mode === 'chunk' && word.chunks.length < 2) mode = 'build';
    if (memory.lastMode && memory.lastMode[w] === mode) mode = mode === 'build' ? 'chunk' : mode === 'spot' ? 'gap' : mode;
    if (mode === 'chunk' && word.chunks.length < 2) mode = 'build';
    (memory.lastMode = memory.lastMode || {})[w] = mode;
    return { word, mode };
  });
}

const speakerSvg = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

function hear(word, full = true) {
  if (full) say(`${word.w}. ${word.sentence} ${word.w}.`, { force: true });
  else say(word.w, { force: true, rate: 0.75 });
}

// Decoy chunks that sound the same
const SWAPS = [['tion', 'shun'], ['tion', 'sion'], ['ture', 'cher'], ['sure', 'zure'], ['ck', 'k'], ['c', 'k'], ['c', 's'], ['ea', 'ee'], ['ai', 'ay'], ['ou', 'ow'],
  ['er', 'ur'], ['ar', 'er'], ['or', 'aw'], ['y', 'ie'], ['le', 'el'], ['ie', 'y'], ['eau', 'ew'], ['au', 'or'], ['ous', 'us'], ['s', 'z'], ['ss', 's'], ['ll', 'l'],
  ['g', 'j'], ['ey', 'ee'], ['ei', 'ai'], ['ph', 'f'], ['wh', 'w'], ['mb', 'm'], ['i', 'e'], ['a', 'u'], ['o', 'u'], ['e', 'i']];
function chunkDecoys(word, n) {
  const out = new Set();
  for (const ch of shuffle([...word.chunks])) {
    for (const [a, b] of shuffle([...SWAPS])) {
      if (ch.includes(a)) { const d = ch.replace(a, b); if (d !== ch && !word.chunks.includes(d)) { out.add(d); break; } }
    }
    if (out.size >= n) break;
  }
  return [...out].slice(0, n);
}
function letterDecoys(word, n) {
  const pool = 'aeiouyckszrlhmnt'.split('').filter(c => !word.w.includes(c));
  return shuffle(pool).slice(0, n);
}

// ---------- The round UI ----------
// Runs a full round inside `root`. Resolves with { stars, results }.
export function runRound(root, { words, round, memory, onStars }) {
  const tasks = planRound(words, round, memory);
  const results = [];
  let total = 0;
  return new Promise(resolve => {
    let i = 0;
    const next = () => {
      if (i >= tasks.length) { finish(); return; }
      const t = tasks[i];
      runTask(root, t, i, tasks.length, round, total, (outcome) => {
        const r = ECON.reward[outcome];
        total += r; onStars && onStars(r);
        results.push({ w: t.word.w, mode: t.mode, outcome });
        if (outcome !== 'first') (memory.redo = memory.redo || []).push(t.word.w);
        i++; next();
      });
    };
    const finish = () => {
      const firsts = results.filter(r => r.outcome === 'first').length;
      const msg = firsts === tasks.length ? 'PERFECT ROUND! Maximum power!' : firsts >= 2 ? 'Great spelling! Your defences are getting stronger.' : 'Every word you practise makes you stronger. Keep going!';
      root.innerHTML = `
        <div class="sp-card sp-done">
          <h2>Round ${round} done!</h2>
          <p class="sp-big">+${total} <span class="star-ico"></span></p>
          <p>${esc(msg)}</p>
          <ul class="sp-results">${results.map(r => `<li class="${r.outcome}"><b>${esc(r.w)}</b><span>${r.outcome === 'first' ? 'first try' : r.outcome === 'second' ? 'second try' : 'practised'}</span></li>`).join('')}</ul>
          <button class="btn go" id="spDone">Build my defences</button>
        </div>`;
      if (firsts === tasks.length) sfx.fanfare(); else sfx.correct();
      root.querySelector('#spDone').onclick = () => { sfx.tap(); resolve({ stars: total, results }); };
    };
    next();
  });
}

function header(t, idx, count, round, total) {
  const m = MODES[t.mode];
  return `
    <div class="sp-top">
      <div class="sp-round">Spelling round ${round}</div>
      <div class="sp-dots">${Array.from({ length: count }, (_, k) => `<i class="${k < idx ? 'done' : k === idx ? 'now' : ''}"></i>`).join('')}</div>
      <div class="sp-pot">+${total} <span class="star-ico"></span></div>
    </div>
    <div class="sp-left">
    <h2 class="sp-mode">${m.title}</h2>
    <p class="sp-help">${m.help}</p>
    ${canSpeak() ? `<button class="btn hear" data-hear>${speakerSvg}<span>Hear the word</span></button>` : ''}`;
}

function runTask(root, t, idx, count, round, total, done) {
  let tries = 0;
  if (typeof window !== 'undefined' && /[?&]debug/.test(location.search)) window.__ztTask = t;
  const word = t.word;
  const noVoice = !canSpeak();

  const reward = () => tries === 0 ? ECON.reward.first : ECON.reward.second;
  const prizeLine = () => `<div class="sp-prize">Worth <b>${reward()}</b> <span class="star-ico"></span>${tries ? ' (second try)' : ''}</div>`;

  const wire = () => {
    root.querySelectorAll('[data-hear]').forEach(b => b.onclick = () => { sfx.tap(); hear(word); });
  };

  const success = () => {
    sfx.correct();
    const got = reward();
    root.querySelector('.sp-card').insertAdjacentHTML('beforeend', `<div class="sp-flash good">Yes! <b>${esc(word.w)}</b> +${got} <span class="star-ico"></span></div>`);
    root.querySelectorAll('button').forEach(b => { b.disabled = true; });
    setTimeout(() => done(tries === 0 ? 'first' : 'second'), 1100);
  };

  const fail = (attempt) => {
    sfx.wrong();
    tries++;
    if (tries < 2) {
      render(attempt);
      return;
    }
    reveal(attempt);
  };

  // After two misses: show the word in chunks with the tip, then copy it once
  const reveal = (attempt) => {
    root.innerHTML = `<div class="sp-card">
      ${header(t, idx, count, round, total)}
      <div class="sp-reveal">
        <p>Nearly! Here's how <b>${esc(word.w)}</b> is spelled:</p>
        ${attempt ? diffHtml(word.w, attempt) : ''}
        <div class="chunks big">${word.chunks.map(c => `<span>${esc(c)}</span>`).join('<i>-</i>')}</div>
        <p class="sp-tip">${esc(word.tip)}</p>
        <p>Now copy it by tapping the ${word.chunks.length > 1 ? 'chunks' : 'letters'}, for <b>${ECON.reward.copied}</b> <span class="star-ico"></span>.</p>
      </div></div>
      <div class="sp-right">
      <div class="slots" id="slots"></div>
      <div class="tiles" id="tiles"></div>
      <div class="sp-actions"><button class="btn ghost" id="undo">Undo</button></div>
    </div></div>`;
    wire();
    tileBuilder({
      pieces: shuffle(word.chunks.length > 1 ? [...word.chunks] : word.w.split('')),
      slotsN: word.chunks.length > 1 ? word.chunks.length : word.w.length,
      autoCheck: true,
      check: built => built === word.w,
      onRight: () => { sfx.correct(); setTimeout(() => done('copied'), 700); },
      onWrong: (_, reset) => { sfx.wrong(); reset(); },
    });
    hear(word, false);
  };

  const render = (lastAttempt) => {
    let body = '';
    if (t.mode === 'spot') {
      const opts = shuffle([word.w, ...word.miss]);
      body = `<div class="opts">${opts.map(o => `<button class="btn opt" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>`;
    } else if (t.mode === 'gap') {
      const g = word.gap;
      const shown = esc(word.w.slice(0, g.at)) + `<span class="gapbox">${'_'.repeat(Math.max(1, g.bit.length))}</span>` + esc(word.w.slice(g.at + g.bit.length));
      const opts = shuffle([g.bit, ...g.decoys]);
      body = `<div class="gapword">${shown}</div><div class="opts">${opts.map(o => `<button class="btn opt" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>`;
    } else if (t.mode === 'buster') {
      body = `<div class="slots typed" id="slots"></div><div class="kbd" id="kbd"></div>
              <div class="sp-actions"><button class="btn ghost" id="undo">Delete</button><button class="btn go" id="check">Check</button></div>`;
    } else {
      body = `<div class="slots" id="slots"></div><div class="tiles" id="tiles"></div>
              <div class="sp-actions"><button class="btn ghost" id="undo">Undo</button><button class="btn go" id="check" disabled>Check</button></div>`;
    }
    const retry = tries ? `<div class="sp-flash bad">Not quite! ${lastAttempt && t.mode !== 'spot' && t.mode !== 'gap' ? diffHtml(word.w, lastAttempt) : ''} Have another go.</div>` : '';
    const peek = noVoice && !['spot', 'gap'].includes(t.mode) ? `<div class="peek" id="peek">Look carefully: <b>${esc(word.w)}</b></div>` : '';
    root.innerHTML = `<div class="sp-card">${header(t, idx, count, round, total)}${peek}${retry}${prizeLine()}</div><div class="sp-right">${body}</div></div>`;
    wire();
    if (noVoice) setTimeout(() => { const p = root.querySelector('#peek'); if (p) p.innerHTML = 'Now spell it from memory!'; }, 3500);

    if (t.mode === 'spot' || t.mode === 'gap') {
      root.querySelectorAll('.opt').forEach(b => b.onclick = () => {
        const o = b.dataset.o;
        const right = t.mode === 'spot' ? o === word.w : o === word.gap.bit;
        if (right) { b.classList.add('right'); success(); }
        else { b.classList.add('wrong'); b.disabled = true; sfx.wrong(); tries++; if (tries >= 2) setTimeout(() => reveal(null), 600); else { const pz = root.querySelector('.sp-prize'); if (pz) pz.outerHTML = prizeLine(); } }
      });
    } else if (t.mode === 'buster') {
      typedBuilder(word, attempt => attempt === word.w ? success() : fail(attempt));
    } else {
      const chunky = t.mode === 'chunk';
      const pieces = chunky ? [...word.chunks, ...chunkDecoys(word, 2)] : [...word.w.split(''), ...letterDecoys(word, 3)];
      tileBuilder({
        pieces: shuffle(pieces), slotsN: chunky ? word.chunks.length : word.w.length,
        check: built => built === word.w,
        onRight: success,
        onWrong: built => fail(built),
      });
    }
    if (!tries) hear(word);
  };

  function tileBuilder({ pieces, slotsN, check, onRight, onWrong, autoCheck = false }) {
    const slots = root.querySelector('#slots'), tiles = root.querySelector('#tiles');
    const checkBtn = root.querySelector('#check'), undo = root.querySelector('#undo');
    let built = [];
    const draw = () => {
      slots.innerHTML = Array.from({ length: slotsN }, (_, k) => `<span class="slot ${built[k] ? 'filled' : ''}">${built[k] ? esc(pieces[built[k].i]) : ''}</span>`).join('');
      tiles.innerHTML = pieces.map((p, k) => `<button class="btn tile ${built.some(b => b.i === k) ? 'used' : ''}" data-k="${k}">${esc(p)}</button>`).join('');
      tiles.querySelectorAll('.tile').forEach(b => b.onclick = () => {
        if (built.length >= slotsN) return;
        sfx.tap(); built.push({ i: +b.dataset.k }); draw();
        if (built.length === slotsN && autoCheck) go();
      });
      if (checkBtn) checkBtn.disabled = built.length !== slotsN;
    };
    const go = () => {
      const s = built.map(b => pieces[b.i]).join('');
      if (check(s)) onRight(); else onWrong(s, () => { built = []; draw(); });
    };
    if (undo) undo.onclick = () => { built.pop(); draw(); };
    if (checkBtn) checkBtn.onclick = go;
    draw();
  }

  function typedBuilder(word, submit) {
    const slots = root.querySelector('#slots'), kbd = root.querySelector('#kbd');
    let s = '';
    const rows = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
    kbd.innerHTML = rows.map(r => `<div class="krow">${r.split('').map(c => `<button class="btn key" data-c="${c}">${c}</button>`).join('')}</div>`).join('');
    const draw = () => { slots.innerHTML = s ? s.split('').map(c => `<span class="slot filled">${esc(c)}</span>`).join('') : '<span class="slot hint">tap the letters</span>'; };
    kbd.querySelectorAll('.key').forEach(b => b.onclick = () => { if (s.length < 16) { s += b.dataset.c; sfx.tap(); draw(); } });
    root.querySelector('#undo').onclick = () => { s = s.slice(0, -1); draw(); };
    root.querySelector('#check').onclick = () => { if (s) submit(s); };
    draw();
  }

  render();
}

// Spell Crash style: green letters right, red letters wrong or missing
export function diffHtml(target, attempt) {
  const a = target, b = attempt, n = a.length, m = b.length;
  const d = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = 0; i <= n; i++) d[i][0] = i; for (let j = 0; j <= m; j++) d[0][j] = j;
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  const out = []; let i = n, j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && d[i][j] === d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)) { out.unshift([b[j - 1], a[i - 1] === b[j - 1] ? 'ok' : 'bad']); i--; j--; }
    else if (j > 0 && d[i][j] === d[i][j - 1] + 1) { out.unshift([b[j - 1], 'bad']); j--; }
    else { out.unshift(['_', 'miss']); i--; }
  }
  return `<span class="diff">You put: ${out.map(([c, k]) => `<i class="${k}">${esc(c)}</i>`).join('')}</span>`;
}

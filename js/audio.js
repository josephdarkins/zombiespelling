// Silly sound effects made with WebAudio (no files to download), plus the spoken words.
let AC = null, master = null;
let muted = false;
try { muted = localStorage.getItem('zt-muted') === '1'; } catch (e) {}

export function unlockAudio() {
  try {
    if (!AC) {
      AC = new (window.AudioContext || window.webkitAudioContext)();
      master = AC.createGain(); master.gain.value = 0.55; master.connect(AC.destination);
    }
    if (AC.state === 'suspended') AC.resume();
  } catch (e) {}
}
export function isMuted() { return muted; }
export function setMuted(m) {
  muted = m;
  try { localStorage.setItem('zt-muted', m ? '1' : '0'); } catch (e) {}
  if (m && window.speechSynthesis) speechSynthesis.cancel();
}

function tone(f, dur, { type = 'square', vol = 0.15, to = null, delay = 0 } = {}) {
  if (!AC || muted) return;
  const t = AC.currentTime + delay;
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, { vol = 0.3, freq = 1200, q = 1, type = 'lowpass', delay = 0, sweep = null } = {}) {
  if (!AC || muted) return;
  const t = AC.currentTime + delay;
  const len = Math.floor(AC.sampleRate * dur), buf = AC.createBuffer(1, len, AC.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
  if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, t + dur);
  g.gain.setValueAtTime(vol, t);
  src.buffer = buf; src.connect(f); f.connect(g); g.connect(master); src.start(t);
}
// A proper parp: wobbling low sawtooth through a filter
function fart(len = 0.5, pitch = 90, vol = 0.32) {
  if (!AC || muted) return;
  const t = AC.currentTime;
  const o = AC.createOscillator(), lfo = AC.createOscillator(), lg = AC.createGain(), f = AC.createBiquadFilter(), g = AC.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(pitch * (0.9 + Math.random() * 0.3), t);
  o.frequency.linearRampToValueAtTime(pitch * 0.6, t + len);
  lfo.frequency.value = 18 + Math.random() * 14; lg.gain.value = pitch * 0.35;
  lfo.connect(lg); lg.connect(o.frequency);
  f.type = 'lowpass'; f.frequency.value = 700; f.Q.value = 4;
  g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(vol, t + 0.03);
  g.gain.setValueAtTime(vol, t + len * 0.7); g.gain.exponentialRampToValueAtTime(0.001, t + len);
  o.connect(f); f.connect(g); g.connect(master);
  o.start(t); lfo.start(t); o.stop(t + len + 0.05); lfo.stop(t + len + 0.05);
}

let lastPlay = {};
function limited(key, gapMs) {
  const now = performance.now();
  if (lastPlay[key] && now - lastPlay[key] < gapMs) return false;
  lastPlay[key] = now; return true;
}

export const sfx = {
  tap: () => tone(660, 0.06, { type: 'triangle', vol: 0.12 }),
  place: () => { tone(300, 0.08, { type: 'square', vol: 0.12, to: 600 }); noise(0.08, { vol: 0.12, freq: 900 }); },
  flick: () => limited('flick', 70) && tone(500 + Math.random() * 200, 0.07, { type: 'triangle', vol: 0.09, to: 200 }),
  squeak: () => limited('squeak', 90) && tone(900 + Math.random() * 300, 0.16, { type: 'square', vol: 0.07, to: 1600 }),
  splat: () => limited('splat', 60) && noise(0.12, { vol: 0.18, freq: 1800, sweep: 300 }),
  boing: () => tone(180, 0.35, { type: 'sine', vol: 0.25, to: 520 }),
  fart: () => limited('fart', 180) && fart(0.35 + Math.random() * 0.25, 80 + Math.random() * 50, 0.22),
  bigFart: () => { fart(1.1, 70, 0.4); noise(0.6, { vol: 0.2, freq: 400, delay: 0.1 }); },
  burp: () => { fart(0.7, 55, 0.35); tone(110, 0.5, { type: 'sawtooth', vol: 0.12, to: 70 }); },
  chomp: () => { noise(0.1, { vol: 0.3, freq: 2500 }); noise(0.1, { vol: 0.3, freq: 2500, delay: 0.15 }); },
  munch: () => limited('munch', 400) && noise(0.07, { vol: 0.12, freq: 1500, delay: 0 }),
  groan: () => limited('groan', 2500) && tone(140 + Math.random() * 40, 0.9, { type: 'sawtooth', vol: 0.07, to: 90 }),
  whistle: () => { tone(2300, 0.12, { type: 'sine', vol: 0.12 }); tone(2300, 0.25, { type: 'sine', vol: 0.12, delay: 0.16 }); },
  recorder: () => limited('rec', 3000) && [523, 494, 440].forEach((f, i) => tone(f * (0.97 + Math.random() * 0.06), 0.28, { type: 'triangle', vol: 0.08, delay: i * 0.3 })),
  shieldBreak: () => { noise(0.25, { vol: 0.3, freq: 3500, type: 'highpass' }); tone(800, 0.3, { type: 'square', vol: 0.08, to: 200 }); },
  mower: () => { for (let i = 0; i < 6; i++) tone(90 + (i % 2) * 20, 0.12, { type: 'sawtooth', vol: 0.12, delay: i * 0.1 }); },
  pop: () => { noise(0.15, { vol: 0.35, freq: 3000, type: 'bandpass' }); tone(1200, 0.1, { type: 'triangle', vol: 0.1, delay: 0.05 }); },
  boom: () => { noise(0.8, { vol: 0.5, freq: 600, sweep: 80 }); tone(80, 0.6, { type: 'sine', vol: 0.4, to: 35 }); },
  schoolHit: () => { tone(220, 0.25, { type: 'square', vol: 0.15 }); tone(165, 0.4, { type: 'square', vol: 0.15, delay: 0.25 }); },
  bell: () => [880, 880, 880].forEach((f, i) => tone(f, 0.25, { type: 'triangle', vol: 0.16, delay: i * 0.3 })),
  correct: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.16, { type: 'triangle', vol: 0.14, delay: i * 0.08 })),
  wrong: () => { tone(300, 0.18, { type: 'square', vol: 0.1, to: 200 }); tone(200, 0.3, { type: 'square', vol: 0.1, to: 120, delay: 0.18 }); },
  coin: () => limited('coin', 50) && tone(1300 + Math.random() * 300, 0.09, { type: 'square', vol: 0.06, to: 2000 }),
  fanfare: () => [523, 659, 784, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, { type: 'square', vol: 0.1, delay: i * 0.14 })),
  sad: () => [392, 370, 349, 330].forEach((f, i) => tone(f, 0.4, { type: 'triangle', vol: 0.14, delay: i * 0.35 })),
};

// ---------- Speech ----------
let voice = null;
function pickVoice() {
  if (!window.speechSynthesis) return null;
  const vs = speechSynthesis.getVoices();
  const gb = vs.filter(v => /en[-_]GB/i.test(v.lang));
  return gb.find(v => /Google|Daniel|Serena|Kate|Martha|Arthur|Natural/i.test(v.name)) || gb[0] || vs.find(v => /^en/i.test(v.lang)) || null;
}
if (typeof window !== 'undefined' && window.speechSynthesis) {
  voice = pickVoice();
  speechSynthesis.onvoiceschanged = () => { voice = pickVoice(); };
}
export function canSpeak() { return typeof window !== 'undefined' && !!window.speechSynthesis; }
export function say(text, { rate = 0.85, pitch = 1, interrupt = true, force = false } = {}) {
  // force: the spelling voice always talks, even when sound effects are muted
  if (!canSpeak() || (muted && !force)) return;
  try {
    if (interrupt) speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    if (voice) u.voice = voice;
    u.lang = voice ? voice.lang : 'en-GB';
    u.rate = rate; u.pitch = pitch;
    speechSynthesis.speak(u);
  } catch (e) {}
}
// Zombies moan things now and then (low and slow), never over the spelling voice
const MOANS = ['Homeworrrk', 'Detentionnnn', 'Sit down pleeease', 'No running in the corridorrr', 'Who did that smell', 'Line up quietlyyy', 'Brrrains', 'Hands up who wants extra homework'];
export function moan() {
  if (!canSpeak() || muted || speechSynthesis.speaking) return;
  say(MOANS[Math.floor(Math.random() * MOANS.length)], { rate: 0.6, pitch: 0.3, interrupt: false });
}

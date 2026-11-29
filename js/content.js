// All game content: zombies, weapons, weekly themes. Shared by the engine, the art and the simulator.

export const ROWS = 5;
export const COLS = 7;

// ---------- Zombie teachers (all fictional) ----------
// hp: health, speed: tiles per second, cost: wave budget points, from: first wave they appear
export const ZOMBIES = {
  snooze:   { name: 'Mr Snoozeworthy',       hp: 200,  speed: 0.23, cost: 1, from: 1,
              joke: 'Fell asleep in assembly in 1987 and never really woke up. Still in his pyjamas.' },
  bogey:    { name: 'Miss Bogeyface',        hp: 230,  speed: 0.27, cost: 1, from: 1,
              joke: 'Has never once used a tissue. Has a bogey on the end of her nose at all times.' },
  coach:    { name: 'Coach Sweatypants',     hp: 170,  speed: 0.57, cost: 2, from: 2,
              joke: 'Runs everywhere. Smells like a PE bag that has been left in a locker all summer.' },
  dinner:   { name: 'The Dinner Lady of Doom', hp: 220, shield: 360, speed: 0.23, cost: 3, from: 3,
              joke: 'Her dinner tray blocks bogeys. Lumpy custard and pies go right over it!' },
  larry:    { name: 'Lollipop Larry',        hp: 300,  speed: 0.51, cost: 3, from: 4,
              joke: 'Pole-vaults over your first weapon with his giant lollipop sign. STOP! Wait, no, GO!' },
  supply:   { name: 'Miss Lost-Again',       hp: 260,  speed: 0.30, cost: 2, from: 5,
              joke: 'The supply teacher. Has no idea which classroom she is in, so she wanders into another lane.' },
  recorder: { name: 'Mrs Toot-Toot',         hp: 270,  speed: 0.27, cost: 3, from: 5,
              joke: 'Plays Hot Cross Buns on the recorder so badly that nearby zombies speed up to get away.' },
  burps:    { name: 'Mr Burps-a-Lot',        hp: 1100, speed: 0.18, cost: 6, from: 6,
              joke: 'Ate 14 school dinners. His mega-burp knocks out your weapons for a few seconds.' },
};

// ---------- Weapons ----------
// kind: shooter | lobber | wall | cloud | mine | bomb | chomper
export const WEAPONS = {
  blaster: { name: 'Bogey Blaster',      cost: 100, cd: 5,  hp: 300, kind: 'shooter', dmg: 30, rate: 1.4,
             blurb: 'Flicks big green bogeys. Your basic weapon.' },
  wall:    { name: 'Wet Sock Wall',      cost: 50,  cd: 18, hp: 2600, kind: 'wall',
             blurb: 'A pile of soggy PE socks. Zombies have to chew through it. Yuck!' },
  custard: { name: 'Custard Pie Catapult', cost: 175, cd: 6, hp: 300, kind: 'lobber', dmg: 48, rate: 2.6, slow: 0.5, slowT: 4,
             blurb: 'Lobs lumpy custard pies over trays. Sticky custard slows zombies down.' },
  chicken: { name: 'Rubber Chicken Launcher', cost: 200, cd: 6, hp: 300, kind: 'shooter', dmg: 30, rate: 1.4, shots: 2,
             blurb: 'Fires two squeaky rubber chickens at a time. BWAAARK!' },
  fart:    { name: 'Fart Cannon',        cost: 150, cd: 8,  hp: 300, kind: 'cloud', dmg: 39, rate: 2.0, range: 3,
             blurb: 'Parps a green cloud that hurts every zombie in it. Goes straight through trays.' },
  mine:    { name: 'Whoopee Cushion Mine', cost: 25, cd: 20, hp: 200, kind: 'mine', dmg: 1800, arm: 10,
             blurb: 'Takes 10 seconds to blow up. Then... PFFFRRRT! Launches the zombie to the moon.' },
  bomb:    { name: 'Stink Bomb',         cost: 150, cd: 30, hp: 9999, kind: 'bomb', dmg: 1800, fuse: 0.8,
             blurb: 'One use. Pongs out a 3 by 3 square of zombies. Even the boss holds his nose.' },
};
export const BASE_ORDER = ['blaster', 'wall', 'custard', 'chicken', 'fart', 'mine', 'bomb'];

// Upgrades: each placed weapon can go to level 3. Each level: +40% damage and health.
export const UPGRADE = { max: 3, mult: 0.4, costFactor: 0.75 };

// ---------- Weekly themes: setting, special weapon and boss ----------
export const THEMES = {
  1: { setting: 'Playground', sky: ['#7cc8ff', '#c9ecff'], ground: ['#5bb04a', '#4ea23f'], path: '#9aa0a6', props: 'playground',
       special: { id: 'calendar', name: 'Calendar Chucker', cost: 175, cd: 6, hp: 300, kind: 'shooter', dmg: 33, rate: 1.6, pierce: true,
                  blurb: 'Rips off calendar pages that fly through EVERY zombie in the lane.' },
       boss: { name: 'The Big Busy Builder', joke: 'Too busy to stop. Builds a wall of homework wherever he goes.', hat: 'hardhat', color: '#f2b705' } },
  2: { setting: 'Celebration Party', sky: ['#ffb3d9', '#ffe3f1'], ground: ['#6cc24a', '#5fb33f'], path: '#c99b6d', props: 'party',
       special: { id: 'popper', name: 'Party Popper', cost: 175, cd: 6, hp: 300, kind: 'shooter', dmg: 27, rate: 1.5, spread: true,
                  blurb: 'BANG! Fires confetti into its own lane and the lanes either side.' },
       boss: { name: 'Mrs Celebration-Cake', joke: 'Wears a giant birthday cake as a hat. Nobody is allowed a slice.', hat: 'cake', color: '#ff6fb5' } },
  3: { setting: 'Sick Bay', sky: ['#bfe9e2', '#e9fbf7'], ground: ['#7cc9a8', '#6dbb9a'], path: '#e8eef0', props: 'medic',
       special: { id: 'plaster', name: 'Plaster Blaster', cost: 150, cd: 6, hp: 300, kind: 'shooter', dmg: 24, rate: 1.8, stick: 1.3,
                  blurb: 'Sticky plasters glue zombies to the floor for a moment. Ouchie!' },
       boss: { name: 'Dr Para-Medic', joke: 'Gives every zombie a spoonful of medicine that makes them burp.', hat: 'medic', color: '#e8352b' } },
  4: { setting: 'History Museum', sky: ['#f6d79b', '#fff1d2'], ground: ['#d9b26b', '#cfa65c'], path: '#a8865a', props: 'museum',
       special: { id: 'fossil', name: 'Fossil Flinger', cost: 200, cd: 7, hp: 300, kind: 'lobber', dmg: 112, rate: 3.0,
                  blurb: 'Flings massive dinosaur bones over trays. BONK!' },
       boss: { name: 'Professor Prehistoric', joke: 'So old he taught the dinosaurs. Wears a T-rex skull as a hat.', hat: 'skull', color: '#8b5a2b' } },
  5: { setting: 'Variety Show', sky: ['#5a2a7a', '#8e4fb8'], ground: ['#b8475b', '#a63f51'], path: '#6d2f3b', props: 'stage',
       special: { id: 'variety', name: 'Variety Box', cost: 175, cd: 6, hp: 300, kind: 'shooter', dmg: 30, rate: 1.4, random: true,
                  blurb: 'You never know what comes out: bogey, custard, or a GIANT pie.' },
       boss: { name: 'The Great Varietini', joke: 'A magician. His only trick is pulling zombies out of his hat.', hat: 'tophat', color: '#3b2a5e' } },
  6: { setting: 'Treasure Island Field', sky: ['#66d1f5', '#c5f1ff'], ground: ['#f1d58a', '#e8c977'], path: '#d4b067', props: 'treasure',
       special: { id: 'treasure', name: 'Treasure Trap', cost: 150, cd: 12, hp: 400, kind: 'chomper', chew: 14,
                  blurb: 'A treasure chest that SNAPS a zombie whole, then chews for ages. Not the boss though!' },
       boss: { name: 'Captain Pressure', joke: 'A pirate PE teacher. Makes everyone do 1000 star jumps. Arrr!', hat: 'pirate', color: '#1f3b73' } },
  xmas: { setting: 'Snowy Playground', sky: ['#9ab8d8', '#e3eef9'], ground: ['#f4f8fc', '#e6eef6'], path: '#c9d6e3', props: 'snow',
       special: { id: 'sprout', name: 'Sprout Shooter', cost: 150, cd: 6, hp: 300, kind: 'shooter', dmg: 30, rate: 1.3, slow: 0.35, slowT: 2.5,
                  blurb: 'Fires Brussels sprouts. Zombies hate sprouts even more than children do.' },
       boss: { name: 'The Abominable Snow-Teacher', joke: 'Big, hairy and freezing. Gives out detentions made of ice.', hat: 'snow', color: '#dfefff' } },
};

export function themeFor(weekKey) { return THEMES[weekKey] || THEMES[1]; }

// Weapons on offer for a theme: base list plus that week's special
export function weaponDefs(weekKey) {
  const t = themeFor(weekKey);
  const defs = { ...WEAPONS };
  defs[t.special.id] = t.special;
  return defs;
}
export function weaponOrder(weekKey) {
  const t = themeFor(weekKey);
  return ['blaster', 'wall', 'custard', 'chicken', t.special.id, 'fart', 'mine', 'bomb'];
}

// ---------- Economy and waves ----------
export const ECON = {
  startStars: 150,
  tasksPerRound: 3,
  reward: { first: 150, second: 60, copied: 15 },   // per spelling challenge
  hordeWave: 8,                                       // the boss wave: beat this to "beat the horde"
  hearts: 3,                                          // school doors: lose one each time a zombie gets in (after the caretaker's mop is used)
};

export const BOSS = { hp: 3600, speed: 0.16, smash: 1.2, summonEvery: 11 };

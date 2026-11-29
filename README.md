# Zombie Teachers vs Pownall Green

A Plants vs Zombies style tower defence game for Year 3. Between waves you play a spelling round: three of this week's words, each tested a different way. Correct spellings earn stars, and stars buy and power up your weapons.

It's plain HTML, CSS and JavaScript, with no build step and no dependencies.

## Deploy to Vercel

1. Put this folder in a GitHub repo (or run `npx vercel` inside it).
2. In Vercel, import the repo. Framework preset: **Other**. Leave the build command and output directory empty.
3. Deploy. The game works straight away. Until step 4 is done, scores are saved on each device.

### 4. Shared leaderboard (optional, free)

1. In your Vercel project go to **Storage**, then **Create / Connect**, and pick **Upstash for Redis** on the free plan.
2. Connect it to the project. This adds `KV_REST_API_URL` and `KV_REST_API_TOKEN` (or the `UPSTASH_REDIS_*` versions), and the API reads either.
3. Redeploy.

Families share a leaderboard by using the same **league code** (Grown-ups button on the title screen). The default is `pownall`. Each player keeps their best time per week. Names are limited to 12 letters, and rude words are blocked.

## How it plays

- **Spelling round, then a wave, then another spelling round.** Each round has three challenges: *Spot it* (pick the right spelling), *Fill the gap* (choose the tricky bit), *Chunk it* (build from chunks), *Build it* (letter tiles) and *Brain Buster* (spell it all on a keyboard). They get harder as the game goes on. Words he gets wrong come back in a later round, tested a different way.
- **Rewards:** 150 stars for right first time, 60 for a second try, and 15 for copying it after being shown the chunks and a tip (Spell Crash style).
- **Wave 8 is the horde**, with that week's boss. Beat it and endless mode begins. The score is battle time survived. Spelling time never counts.
- **Safety nets:** each lane has Mr Mop the caretaker, who clears it once, and the school has 3 doors (lives).
- **Each week is different:** a new setting, boss and special weapon. History week, for example, is the Museum with Professor Prehistoric and the Fossil Flinger.
- The word is read aloud by the device's built-in voice in British English. If a device has no voice, the word flashes up for 3 seconds before he spells it from memory.

## Balance test

`node tools/simulate.mjs` plays the real game engine with bots (Node 18 or newer). Results from 280 games per row (40 per week x 7 weeks):

| Spelling accuracy | Placement | Beats the horde | Waves survived (avg) |
|---|---|---|---|
| 100% | good | 100% | 11.1 |
| 100% | good, never uses bombs | 100% | 11.1 |
| 75% | good | 57% | 7.5 |
| 50% | good | 13% | 4.8 |
| 25% | good | 0% | 2.7 |
| 100% | everything crammed in the middle lanes | 0% | 1.0 |
| 100% | random | 0% | 1.4 |

A perfect speller who places weapons sensibly always beats the horde, in about 11 minutes (assuming roughly 40 seconds per spelling round). Weaker spelling or careless placement doesn't.

## Changing things

- **New spelling lists:** `js/words.js`. Each line is `word|chunks|tricky bit:decoys|three wrong spellings|sentence|tip`. Add a matching theme in `js/content.js` (`THEMES`) for a new setting, boss and special weapon, otherwise week 1's is used.
- **Test dates and holidays:** `SCHOOL` at the top of `js/words.js`. The game picks the week whose test is next.
- **Difficulty:** `ECON` and `BOSS` in `js/content.js`, and `waveBudget` in `js/engine.js`. Rerun the simulator after any change.
- `?debug` on the address adds a test hook used by automated tests.

All the teachers are made up.

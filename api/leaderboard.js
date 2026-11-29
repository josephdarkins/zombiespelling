// Shared leaderboard for Vercel, stored in Upstash Redis (free tier is plenty).
// Set up: Vercel project > Storage > add "Upstash for Redis" (or "KV"). That adds the env vars below automatically.
// Without them, this returns 501 and the game keeps scores on each device instead.

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

// Whole words that aren't allowed as names, plus strong words blocked anywhere inside a name
const WORDS = ['poo', 'poop', 'wee', 'fart', 'bum', 'butt', 'damn', 'hell', 'crap', 'sex', 'kill', 'die', 'hate', 'stupid', 'idiot', 'dumb', 'piss', 'arse', 'ass', 'dick', 'cock', 'tit', 'tits', 'slag', 'willy'];
const ANYWHERE = ['shit', 'fuck', 'cunt', 'wank', 'twat', 'bitch', 'bastard', 'nigg', 'fag', 'retard'];
const clean = (s, n) => String(s || '').replace(/[^A-Za-z0-9 '\-]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
const okName = s => {
  const low = s.toLowerCase();
  if (!s.length) return false;
  if (ANYWHERE.some(b => low.replace(/[^a-z]/g, '').includes(b))) return false;
  return !low.split(/[^a-z]+/).some(w => WORDS.includes(w));
};
const key = (league, week) => `zt:lb:${league}:${week}`;

async function redis(commands) {
  const r = await fetch(`${URL_}/pipeline`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(commands),
  });
  if (!r.ok) throw new Error('redis ' + r.status);
  return (await r.json()).map(x => x.result);
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!URL_ || !TOKEN) return res.status(501).json({ error: 'Leaderboard storage is not set up' });

  const league = clean(req.query.league || 'pownall', 16).toLowerCase().replace(/[^a-z0-9-]/g, '') || 'pownall';
  const week = clean(req.query.week || '1', 6).toLowerCase().replace(/[^a-z0-9]/g, '') || '1';
  const k = key(league, week);

  try {
    if (req.method === 'GET') {
      const [ids, metaAll] = await redis([['ZREVRANGE', k, 0, 19, 'WITHSCORES'], ['HGETALL', k + ':meta']]);
      const meta = {};
      for (let i = 0; i < (metaAll || []).length; i += 2) meta[metaAll[i]] = JSON.parse(metaAll[i + 1]);
      const entries = [];
      for (let i = 0; i < (ids || []).length; i += 2) {
        const m = meta[ids[i]] || {};
        entries.push({ name: m.name || ids[i], seconds: Number(ids[i + 1]), wave: m.wave || 0, horde: !!m.horde });
      }
      return res.status(200).json({ league, week, entries });
    }
    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
      const name = clean(body.name, 12);
      const seconds = Math.floor(Number(body.seconds));
      const wave = Math.floor(Number(body.wave));
      if (!okName(name)) return res.status(400).json({ error: 'Please use a different name' });
      if (!(seconds >= 0 && seconds < 6 * 3600) || !(wave >= 0 && wave < 500)) return res.status(400).json({ error: 'Bad score' });
      const id = name.toLowerCase();
      // keep each player's best time only
      const [prev] = await redis([['ZSCORE', k, id]]);
      if (prev === null || Number(prev) < seconds) {
        await redis([
          ['ZADD', k, seconds, id],
          ['HSET', k + ':meta', id, JSON.stringify({ name, wave, horde: !!body.horde })],
          ['EXPIRE', k, 60 * 60 * 24 * 365], ['EXPIRE', k + ':meta', 60 * 60 * 24 * 365],
        ]);
      }
      const [rank] = await redis([['ZREVRANK', k, id]]);
      return res.status(200).json({ ok: true, rank: rank === null ? null : rank + 1 });
    }
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (e) {
    return res.status(500).json({ error: 'Leaderboard is having a nap. Try again later.' });
  }
}

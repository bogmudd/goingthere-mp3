// Leaderboard API for the Going There game.
// GET  /api/scores            -> { top: [{ id, initials, score }, ...] }   (top 10)
// POST /api/scores {initials, score, ms} -> { top, id, rank }
//
// Runs on Vercel. Needs two environment variables (the Supabase integration sets them):
//   SUPABASE_URL         https://<project>.supabase.co
//   SUPABASE_SECRET_KEY  sb_secret_...   (SUPABASE_SERVICE_ROLE_KEY also works on older projects)
// The key stays on the server; the browser only ever talks to this function.

const URL_ = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const KEY = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '';

const INITIALS = /^[A-Z0-9]{3}$/;
const MAX_SCORE = 9999;
const PIPE_EVERY_MS = 1400; // a new bar every ~1.44 s in the game, so faster scores are impossible

function headers(extra) {
  // New sb_secret keys go on `apikey`; Authorization may only repeat the same value.
  return Object.assign({ apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' }, extra || {});
}

async function top10() {
  const r = await fetch(`${URL_}/rest/v1/scores?select=id,initials,score&order=score.desc,created_at.asc&limit=10`, { headers: headers() });
  if (!r.ok) throw new Error(`select ${r.status}: ${await r.text()}`);
  return r.json();
}

function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  try { return JSON.parse(req.body || '{}'); } catch (e) { return {}; }
}

module.exports = async function handler(req, res) {
  if (!URL_ || !KEY) {
    return res.status(500).json({ error: 'Missing SUPABASE_URL or SUPABASE_SECRET_KEY on the server' });
  }
  try {
    if (req.method === 'GET') {
      res.setHeader('Cache-Control', 's-maxage=5, stale-while-revalidate=30');
      return res.status(200).json({ top: await top10() });
    }

    if (req.method === 'POST') {
      const b = readBody(req);
      const initials = String(b.initials || '').toUpperCase();
      const score = Number(b.score);
      const ms = Number(b.ms);

      if (!INITIALS.test(initials)) return res.status(400).json({ error: 'Initials must be 3 letters or numbers' });
      if (!Number.isInteger(score) || score < 1 || score > MAX_SCORE) return res.status(400).json({ error: 'Bad score' });
      if (!Number.isFinite(ms) || ms < 0 || score > ms / PIPE_EVERY_MS + 2) return res.status(400).json({ error: 'Score not plausible' });

      const ins = await fetch(`${URL_}/rest/v1/scores?select=id`, {
        method: 'POST',
        headers: headers({ Prefer: 'return=representation' }),
        body: JSON.stringify({ initials, score })
      });
      if (!ins.ok) throw new Error(`insert ${ins.status}: ${await ins.text()}`);
      const [row] = await ins.json();

      const top = await top10();
      const rank = top.findIndex(t => t.id === row.id) + 1; // 0 = didn't make the top 10
      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).json({ top, id: row.id, rank });
    }

    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Leaderboard unavailable' });
  }
};

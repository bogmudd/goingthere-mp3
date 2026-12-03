// GET /api/stats?key=<STATS_PASSWORD>  -> aggregated usage numbers for the dashboard (stats.html).
// Needs the env var STATS_PASSWORD (you choose it in Vercel) besides the Supabase ones.
import { createClient } from '@supabase/supabase-js';
const URL_ = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const KEY = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const supabase = createClient(URL_, KEY);
const PASS = process.env.STATS_PASSWORD || '';

async function allEvents() {
  const rows = [];
  let last = '1970-01-01T00:00:00Z';
  for (let i = 0; i < 50; i++) {
    const r = await fetch(`${URL_}/rest/v1/events?select=type,label,device,country,created_at&order=created_at.asc&limit=1000&created_at=gt.${encodeURIComponent(last)}`, {
      headers: { apikey: KEY, Authorization: `Bearer ${KEY}` }
    });
    if (!r.ok) throw new Error(`select ${r.status}: ${await r.text()}`);
    const part = await r.json();
    rows.push(...part);
    if (part.length < 1000) break;
    last = part[part.length - 1].created_at;
  }
  return rows;
}

const day = iso => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' }); // YYYY-MM-DD

async function topScores() {
  const { data, error } = await supabase
    .from('scores')
    .select('score, initials')
    .order('score', { ascending: false })
    .limit(20);

  if (error) throw error;
  return data;
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!URL_ || !KEY) return res.status(500).json({ error: 'Missing SUPABASE_URL or SUPABASE_SECRET_KEY' });
  if (!PASS) return res.status(500).json({ error: 'Set STATS_PASSWORD in Vercel > Settings > Environment Variables, then redeploy' });
  const given = String((req.query && req.query.key) || req.headers['x-stats-key'] || '');
  if (given !== PASS) return res.status(401).json({ error: 'Wrong password' });
  try {
    const rows = await allEvents();
    const count = (f, key) => { const m = {}; for (const r of rows) if (f(r)) { const k = key(r); m[k] = (m[k] || 0) + 1; } return m; };
    const n = (type, label) => rows.filter(r => r.type === type && (label === undefined || r.label === label)).length;
    const perDay = {};
    for (const r of rows) {
      const d = day(r.created_at);
      perDay[d] = perDay[d] || { visit: 0, link: 0, listen: 0, game: 0 };
      if (perDay[d][r.type] !== undefined) perDay[d][r.type]++;
    }
    res.status(200).json({
      totals: { visits: n('visit'), powerOns: n('power'), listens: n('listen'), gamesOpened: n('game'), linkClicks: n('link') },
      links: count(r => r.type === 'link', r => r.label),
      pages: count(r => r.type === 'page', r => r.label),
      devices: count(r => r.type === 'visit', r => r.device || '?'),
      countries: count(r => r.type === 'visit', r => r.country || '?'),
      perDay,
      topScores: await topScores()
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Stats unavailable: ' + e.message });
  }
};

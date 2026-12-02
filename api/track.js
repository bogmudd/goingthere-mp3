// POST /api/track {type, label}  -> 204.  Stores one anonymous usage event in Supabase.
// No cookies, no IP address stored: only the event, a coarse country (from Vercel) and device type.
const URL_ = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const KEY = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '';

const TYPES = new Set(['visit', 'power', 'link', 'listen', 'game', 'page']);
const LABELS = new Set(['', 'on', 'open', 'on device', 'dice', 'maps', 'spotify', 'bandcamp', 'soundcloud', 'apple music',
  'desc', 'time', 'loc', 'tix', 'ack']);

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).end(); }
  if (!URL_ || !KEY) return res.status(204).end();
  try {
    let b = req.body;
    if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = {}; } }
    b = b || {};
    const type = String(b.type || '');
    const label = String(b.label || '').slice(0, 24);
    if (!TYPES.has(type)) return res.status(400).end();
    const ua = String(req.headers['user-agent'] || '');
    if (/bot|crawl|spider|preview|facebookexternalhit|slurp/i.test(ua)) return res.status(204).end();
    const device = /iPhone|iPad|Android|Mobile/i.test(ua) ? 'mobile' : 'desktop';
    const country = String(req.headers['x-vercel-ip-country'] || '').slice(0, 2).toUpperCase() || null;
    await fetch(`${URL_}/rest/v1/events`, {
      method: 'POST',
      headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({ type, label: LABELS.has(label) ? label : '', device, country })
    });
  } catch (e) { console.error(e); }
  res.setHeader('Cache-Control', 'no-store');
  return res.status(204).end();
};

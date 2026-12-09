const crypto = require('crypto');
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const KEY = 'rifa:state';
function same(a, b) { const x = Buffer.from(String(a || '')); const y = Buffer.from(String(b || '')); return x.length === y.length && crypto.timingSafeEqual(x, y); }
async function redis(cmd) { const r = await fetch(URL_, { method: 'POST', headers: { Authorization: 'Bearer ' + TOKEN, 'content-type': 'application/json' }, body: JSON.stringify(cmd) }); if (!r.ok) throw new Error('redis ' + r.status); return (await r.json()).result; }
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const pass = process.env.RIFA_SENHA;
  if (!pass || !URL_ || !TOKEN) return res.status(500).json({ error: 'config' });
  if (!same(req.headers['x-senha'], pass)) return res.status(401).json({ error: 'senha' });
  try {
    if (req.method === 'GET') { const v = await redis(['GET', KEY]); return res.status(200).json(v ? JSON.parse(v) : null); }
    if (req.method === 'PUT' || req.method === 'POST') { const b = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; if (!b || typeof b !== 'object' || !b.orders) return res.status(400).json({ error: 'bad' }); await redis(['SET', KEY, JSON.stringify(b)]); return res.status(200).json({ ok: true }); }
    return res.status(405).end();
  } catch (e) { return res.status(500).json({ error: 'server' }); }
};

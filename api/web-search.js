import { CATEGORIES, getCatalog, pickLink } from '../lib/catalog.js';

const allowedOrigin = 'https://gezinff87-dev.github.io';
const buckets = new Map();
let globalWindow = 0, globalCount = 0;
function permit(ip) {
  const now = Date.now();
  if (now - globalWindow >= 60_000) { globalWindow = now; globalCount = 0; buckets.clear(); }
  if (++globalCount > 90) return false;
  const count = (buckets.get(ip) || 0) + 1;
  buckets.set(ip, count);
  return count <= 10;
}
export default async function handler(req, res) {
  const origin = req.headers.origin;
  res.setHeader('Vary', 'Origin');
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  const fail = (status, error) => res.status(status).json({ ok: false, error });
  if (origin !== allowedOrigin) return fail(403, 'ORIGIN_NOT_ALLOWED');
  res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Max-Age', '600');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST, OPTIONS'); return fail(405, 'METHOD_NOT_ALLOWED'); }
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || '')) return fail(415, 'UNSUPPORTED_MEDIA_TYPE');
  if (Number(req.headers['content-length']) > 1024) return fail(413, 'PAYLOAD_TOO_LARGE');
  let body = req.body;
  if (typeof body === 'string') {
    if (Buffer.byteLength(body) > 1024) return fail(413, 'PAYLOAD_TOO_LARGE');
    try { body = JSON.parse(body); } catch { return fail(400, 'INVALID_REQUEST'); }
  }
  if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).length !== 1 || typeof body.category !== 'string' || !Object.hasOwn(CATEGORIES, body.category)) return fail(400, 'INVALID_CATEGORY');
  const ip = String(req.headers['x-vercel-forwarded-for'] || req.headers['x-forwarded-for'] || 'unknown').split(',')[0].trim().slice(0, 80);
  if (!permit(ip)) { res.setHeader('Retry-After', '60'); return fail(429, 'RATE_LIMITED'); }
  try {
    const result = pickLink(await getCatalog(), CATEGORIES[body.category]);
    if (!result) return fail(404, 'NO_RESULTS');
    return res.status(200).json({ ok:true, category:body.category, link:{name:result.name,url:result.url} });
  } catch { return fail(503, 'CATALOG_UNAVAILABLE'); }
}

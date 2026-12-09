import { createHash, timingSafeEqual } from 'node:crypto';
import { CATEGORIES, getCatalog, pickLink } from '../lib/catalog.js';

const digest = value => createHash('sha256').update(value).digest();
export function authorized(header, secret = process.env.STREAM_API_KEY) {
  if (typeof secret !== 'string' || secret.length < 32 || typeof header !== 'string' || header.length > 512 || !header.startsWith('Bearer ')) return false;
  return timingSafeEqual(digest(header.slice(7)), digest(secret));
}
let windowStart = 0, requests = 0;
function permit() {
  const now = Date.now();
  if (now - windowStart >= 60_000) { windowStart = now; requests = 0; }
  return ++requests <= 60;
}
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  const reply = (status, code) => res.status(status).json({ ok: false, error: code });
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return reply(405, 'METHOD_NOT_ALLOWED'); }
  if (!process.env.STREAM_API_KEY || process.env.STREAM_API_KEY.length < 32) return reply(503, 'SERVICE_UNAVAILABLE');
  if (!authorized(req.headers.authorization)) return reply(401, 'UNAUTHORIZED');
  if (!permit()) { res.setHeader('Retry-After', '60'); return reply(429, 'RATE_LIMITED'); }
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || '')) return reply(415, 'UNSUPPORTED_MEDIA_TYPE');
  if (Number(req.headers['content-length']) > 1024) return reply(413, 'PAYLOAD_TOO_LARGE');
  let body = req.body;
  if (typeof body === 'string') { if (Buffer.byteLength(body) > 1024) return reply(413, 'PAYLOAD_TOO_LARGE'); try { body = JSON.parse(body); } catch { return reply(400, 'INVALID_REQUEST'); } }
  if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).length !== 1 || typeof body.category !== 'string' || !Object.hasOwn(CATEGORIES, body.category)) return reply(400, 'INVALID_CATEGORY');
  try {
    const link = pickLink(await getCatalog(), CATEGORIES[body.category]);
    if (!link) return reply(404, 'NO_RESULTS');
    return res.status(200).json({ ok: true, category: body.category, link: { name: link.name, url: link.url } });
  } catch { return reply(503, 'CATALOG_UNAVAILABLE'); }
}

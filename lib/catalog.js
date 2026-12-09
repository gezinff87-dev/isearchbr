import { randomInt } from 'node:crypto';
import { load } from 'cheerio';

import { isIP } from 'node:net';
const SOURCE = () => { const u = new URL(process.env.CATALOG_SOURCE_URL || ''); if (u.protocol !== 'https:' || u.username || u.password || u.port || isIP(u.hostname) || !u.hostname.includes('.')) throw new Error('Invalid catalog configuration'); return u; };
const CACHE_TTL = 15 * 60 * 1000;
const MOVIES = ['stream-aggregators', 'p-stream-forks', 'dedicated-server', 'multi-server'];
export const CATEGORIES = Object.freeze({ netflix: { sections: MOVIES }, anime: { sections: ['anime-streaming'] }, drama: { sections: ['drama-streaming'] } });
const SECTIONS = [...MOVIES, ...CATEGORIES.anime.sections, ...CATEGORIES.drama.sections];
const EXCLUDED_DOMAINS = [
  'cse.google.com',
  't.me', 'telegram.me', 'telegram.org', 'telegram.dog', 'telegra.ph', 'telesco.pe',
  'discord.com', 'discord.gg', 'discordapp.com', 'discordapp.net', 'discord.me',
  'reddit.com', 'redd.it', 'redditmedia.com', 'redditstatic.com',
];

const clean = (value) => value.replace(/[\u200B-\u200F\u2060\uFEFF]/gu, '').trim();
const marker = (value) => /^[🌐🔄]/u.test(clean(value));
const markerIcon = (node) => /(?:^|\s)\S*(?:globe-with-meridians|counterclockwise-arrows-button|repeat-button)(?:\s|$)/u
  .test(node.attribs?.class ?? '') || marker(node.attribs?.alt ?? '');
const isHeading = (node) => /^h[1-6]$/u.test(node.name ?? '');

function streamingUrl(href) {
  if (!href) return null;
  const url = URL.parse(href);
  if (!url || url.protocol !== 'https:' || url.username || url.password) return null;

  const host = url.hostname.toLowerCase().replace(/\.+$/u, '');
  const sourceHost = process.env.CATALOG_SOURCE_URL ? SOURCE().hostname.toLowerCase() : '';
  if (isIP(host.replace(/^\[|\]$/gu, '')) || !host.includes('.') || /\.(?:local|localhost|internal|test|invalid|onion|lan|home)$/u.test(host) || url.port || host === sourceHost || host.endsWith('.' + sourceHost) || EXCLUDED_DOMAINS.some((domain) => host === domain || host.endsWith('.' + domain))) return null;

  return url.href.length <= 512 ? url.href : null;
}

function entryLinks($, row) {
  const text = $(row).text();
  if ($(row).hasClass('index') || marker(text) || /\s[-–—]\s+Multi-Site (?:Anime )?Search\b/iu.test(text)) return [];

  const links = [];
  let inDescription = false;

  for (const node of row.children) {
    if (node.type === 'text') {
      if (links.length === 0 && !inDescription && marker(node.data)) return [];
      if (/\s[-–—]\s/u.test(node.data)) inDescription = true;
      continue;
    }
    if (links.length === 0 && !inDescription && markerIcon(node)) return [];
    if (inDescription || ['ul', 'ol', 'button', 'div'].includes(node.name)) continue;

    const anchors = node.name === 'a' ? [node] : $(node).find('a[href]').toArray();
    for (const anchor of anchors) {
      const label = clean($(anchor).text());
      const badges = $(anchor).find('[class], [alt]').toArray();
      if (!label || marker(label) || badges.some(markerIcon)) continue;
      const url = streamingUrl(anchor.attribs.href);
      if (url) links.push({ url, name: label });
    }
  }

  return links;
}

export function parseCatalog(html) {
  const $ = load(html);
  return new Map(SECTIONS.map((section) => {
    const heading = $(`#${section}`).filter((_, node) => isHeading(node));
    const links = new Map();

    for (const sibling of heading.nextAll().toArray()) {
      if (isHeading(sibling)) break;
      if (!['ul', 'ol'].includes(sibling.name)) continue;
      for (const row of $(sibling).children('li').toArray()) {
        for (const link of entryLinks($, row)) {
          if (!links.has(link.url)) links.set(link.url, link);
        }
      }
    }

    return [section, [...links.values()]];
  }));
}

let cached;
let refresh;

export async function getCatalog() {
  if (cached?.expiresAt > Date.now()) return cached.sections;

  refresh ??= (async () => {
    const response = await fetch(SOURCE(), { signal: AbortSignal.timeout(12_000), redirect: 'error', headers: { accept: 'text/html' } });
    if (!response.ok || !response.body || !response.headers.get('content-type')?.includes('text/html')) throw new Error('Catalog unavailable');
    const reader = response.body.getReader();
    const chunks = []; let total = 0;
    try { for (;;) { const { done, value } = await reader.read(); if (done) break; total += value.byteLength; if (total > 5_000_000) throw new Error('Catalog too large'); chunks.push(Buffer.from(value)); } } finally { await reader.cancel().catch(() => {}); }
    const sections = parseCatalog(Buffer.concat(chunks).toString('utf8'));
    if (![...sections.values()].some((links) => links.length)) {
      throw new Error('No catalog entries available.');
    }
    cached = { sections, expiresAt: Date.now() + CACHE_TTL };
    return sections;
  })().finally(() => { refresh = undefined; });

  return refresh;
}

export function pickLink(catalog, category) {
  const available = category.sections.filter((section) => catalog.get(section)?.length);
  if (available.length === 0) return null;

  const links = catalog.get(available[randomInt(available.length)]);
  return links[randomInt(links.length)];
}

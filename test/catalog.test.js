import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCatalog, pickLink, CATEGORIES } from '../lib/catalog.js';
import { authorized } from '../api/search.js';
test('categorias, exclusões, deduplicação e escolha', () => {
  const html = '<h2 id="stream-aggregators">Films</h2><ul><li><a href="https://video.example.com/">OK</a> - text</li><li><a href="https://video.example.com/">Duplicate</a></li><li>🌐 <a href="https://other.example.com">Blocked</a></li><li>🔄 <a href="https://repeat.example.com">Blocked</a></li><li><a href="https://discord.gg/test">Blocked</a></li><li><a href="https://127.0.0.1/">Blocked</a></li></ul><h2 id="anime-streaming">Anime</h2><ul><li><a href="https://anime.example.com/">Anime</a></li></ul>';
  const catalog = parseCatalog(html);
  assert.equal(catalog.get('stream-aggregators').length, 1);
  assert.equal(pickLink(catalog, CATEGORIES.netflix).url, 'https://video.example.com/');
  assert.equal(pickLink(catalog, CATEGORIES.anime).name, 'Anime');
  assert.equal(pickLink(catalog, CATEGORIES.drama), null);
});
test('bearer authentication fails closed', () => {
  const secret = 'a'.repeat(64);
  assert.equal(authorized('Bearer '+secret, secret), true);
  assert.equal(authorized('Bearer '+secret+'x', secret), false);
  assert.equal(authorized(undefined, secret), false);
  assert.equal(authorized('Bearer short', 'short'), false);
});

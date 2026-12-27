// The database (Cloudflare D1). Tables are created on first use and filled with the sample watches once.
import { WATCHES } from '../public/data.js';
import { ARTICLES } from './articles.js';

const TABLES = [
  'CREATE TABLE IF NOT EXISTS store (k TEXT PRIMARY KEY, v TEXT NOT NULL, exp INTEGER)',
  'CREATE TABLE IF NOT EXISTS watches (id TEXT PRIMARY KEY, pos INTEGER NOT NULL, data TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS orders (ref TEXT PRIMARY KEY, date TEXT NOT NULL, status TEXT NOT NULL, data TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS photos (id TEXT PRIMARY KEY, type TEXT NOT NULL, size INTEGER NOT NULL, name TEXT, date TEXT NOT NULL, bytes BLOB NOT NULL)',
  'CREATE TABLE IF NOT EXISTS posts (id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, date TEXT NOT NULL, data TEXT NOT NULL)',
];
let ready;
export function open(env) {
  return ready ||= (async () => {
    await env.DB.batch(TABLES.map(t => env.DB.prepare(t)));
    if (!(await get(env, 'seeded-blog'))) await env.DB.batch([ // the first articles, added once
      ...ARTICLES.map((a, i) => { const date = new Date(Date.now() - i * 60000).toISOString(); return env.DB.prepare('INSERT OR IGNORE INTO posts (id, slug, date, data) VALUES (?, ?, ?, ?)').bind('first-' + (i + 1), a.slug, date, JSON.stringify({ id: 'first-' + (i + 1), lang: 'fr', status: 'publish', seoTitle: '', old: [], ...a, date, updated: '' })); }),
      env.DB.prepare("INSERT OR IGNORE INTO store (k, v) VALUES ('seeded-blog', '1')"),
    ]);
    if (await get(env, 'seeded')) return;
    await env.DB.batch([
      ...WATCHES.map((w, i) => env.DB.prepare('INSERT OR IGNORE INTO watches (id, pos, data) VALUES (?, ?, ?)').bind(w.id, i, JSON.stringify(w))),
      env.DB.prepare("INSERT OR IGNORE INTO store (k, v) VALUES ('seeded', '1')"),
    ]);
  })().catch(e => { ready = null; throw e; });
}

// small named values: settings, texts, admin account, sessions, counters
const now = () => Math.floor(Date.now() / 1000);
export async function get(env, k) {
  const r = await env.DB.prepare('SELECT v FROM store WHERE k = ? AND (exp IS NULL OR exp > ?)').bind(k, now()).first();
  return r ? JSON.parse(r.v) : null;
}
export const put = (env, k, v, ttl) => env.DB.prepare('INSERT INTO store (k, v, exp) VALUES (?1, ?2, ?3) ON CONFLICT(k) DO UPDATE SET v = ?2, exp = ?3').bind(k, JSON.stringify(v), ttl ? now() + ttl : null).run();
export const drop = (env, k) => env.DB.prepare('DELETE FROM store WHERE k = ?').bind(k).run();
export const dropAll = (env, prefix) => env.DB.prepare('DELETE FROM store WHERE substr(k, 1, ?) = ?').bind(prefix.length, prefix).run();
// adds one in a single step, so that parallel requests cannot slip past a limit; starts again after ttl seconds
export async function count(env, k, ttl) {
  const r = await env.DB.prepare('INSERT INTO store (k, v, exp) VALUES (?1, 1, ?2) ON CONFLICT(k) DO UPDATE SET v = CASE WHEN exp > ?3 THEN CAST(v AS INTEGER) + 1 ELSE 1 END, exp = CASE WHEN exp > ?3 THEN exp ELSE ?2 END RETURNING v').bind(k, now() + ttl, now()).first();
  return +r.v;
}
export const sweep = env => env.DB.prepare('DELETE FROM store WHERE exp IS NOT NULL AND exp <= ?').bind(now()).run();

export async function watches(env) {
  const { results } = await env.DB.prepare('SELECT data FROM watches ORDER BY pos, id').all();
  return results.map(r => JSON.parse(r.data));
}
export async function posts(env) {
  const { results } = await env.DB.prepare('SELECT data FROM posts ORDER BY date DESC LIMIT 1000').all();
  return results.map(r => JSON.parse(r.data));
}
export async function orders(env) {
  const { results } = await env.DB.prepare('SELECT data, status FROM orders ORDER BY date DESC LIMIT 5000').all();
  return results.map(r => ({ ...JSON.parse(r.data), status: r.status }));
}

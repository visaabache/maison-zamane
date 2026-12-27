// Packs everything in public/ into the Worker (folder .pack/), for places where Cloudflare's
// separate file upload is not possible. Used by: npx wrangler@latest deploy -c wrangler.pack.jsonc
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url), out = new URL('.pack/', root);
const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', svg: 'image/svg+xml', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', txt: 'text/plain; charset=utf-8', xml: 'application/xml; charset=utf-8' };
rmSync(out, { recursive: true, force: true }); mkdirSync(out);
const files = readdirSync(new URL('public/', root), { recursive: true, withFileTypes: true }).filter(f => f.isFile() && f.name !== '_headers')
  .map(f => (f.parentPath + '/' + f.name).slice(new URL('public/', root).pathname.length).replace(/^\/+/, '')).sort();
const headers = readFileSync(new URL('public/_headers', root), 'utf8').split('\n').filter(l => /^\s+\S+:/.test(l)).map(l => { const i = l.indexOf(':'); return [l.slice(0, i).trim().toLowerCase(), l.slice(i + 1).trim()]; });
if (!readFileSync(new URL('worker/blog.js', root), 'utf8').includes(JSON.stringify(Object.fromEntries(headers)['content-security-policy']))) throw new Error('The Content-Security-Policy in public/_headers and in worker/blog.js must be the same.');
const imports = [], rows = [];
files.forEach((f, i) => {
  const type = TYPES[f.split('.').pop()]; if (!type) throw new Error('Unknown file type: ' + f);
  const data = readFileSync(new URL('public/' + f, root)), path = '/' + f.replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, '');
  cpSync(new URL('public/' + f, root), new URL(`f${i}.bin`, out));
  imports.push(`import f${i} from './f${i}.bin';`);
  rows.push(`  [${JSON.stringify(path)}, { body: f${i}, type: ${JSON.stringify(type)}, etag: ${JSON.stringify('"' + createHash('sha256').update(data).digest('hex').slice(0, 32) + '"')} }],`);
});
writeFileSync(new URL('entry.js', out), `// Made by tools/pack.mjs. Do not edit.
import app from '../worker/index.js';
import { serve } from '../worker/packed.js';
${imports.join('\n')}
const FILES = new Map([\n${rows.join('\n')}\n]);
const ASSETS = serve(FILES, ${JSON.stringify(headers)});
export default { fetch: (request, env, ctx) => app.fetch(request, { ...env, ASSETS }, ctx) };
`);
console.log(`Packed ${files.length} files.`);

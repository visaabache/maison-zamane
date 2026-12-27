// Rebuilds public/vendor/three.js: only the parts of three.js the store uses, for Safari 15 / Chrome 80 and later.
// npm i --no-save three@0.187.0 esbuild, then: node tools/three.mjs
import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
const src = ['app.js', 'watch.js', 'admin/app.js'].map(f => readFileSync(new URL('../public/' + f, import.meta.url), 'utf8')).join('\n');
const names = [...new Set([...src.matchAll(/THREE\.([A-Z]\w*)/g)].map(m => m[1]))].sort(), from = process.env.THREE_FROM || 'three', utils = process.env.THREE_UTILS || 'three/addons/utils/BufferGeometryUtils.js';
await build({ stdin: { contents: `export { ${names.join(', ')} } from '${from}'; export { mergeGeometries } from '${utils}';`, resolveDir: process.cwd() }, bundle: true, minify: true, format: 'esm', target: ['safari14', 'chrome80', 'firefox78'], supported: { destructuring: true }, legalComments: 'inline', outfile: new URL('../public/vendor/three.js', import.meta.url).pathname });
console.log(names.length + ' parts');

// Run before publishing: node tools/stamp.mjs
// Works out a version from the contents of every file the app loads, then writes it
// into sw.js (the offline copy) and index.html (so browsers never reuse old scripts).
// `node tools/stamp.mjs --check` only reports whether the stamp is up to date.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (f) => readFileSync(root + f);
const dir = (d, ext) => readdirSync(root + d).filter((f) => ext.test(f)).sort().map((f) => `${d}/${f}`);
const js = dir('js', /\.js$/);
const files = [...js, ...dir('css', /\.css$/), ...dir('vendor', /\.js$/), ...dir('fonts', /\.woff2$/), ...dir('icons', /\.(png|svg)$/), 'manifest.webmanifest'];

const strip = (html) => html.replace(/\?v=[\w-]+/g, '').replace(/<script type="importmap">[\s\S]*?<\/script>\n?\s*/, '');
const html = read('index.html').toString();
const worker = read('sw.js').toString();
const plainWorker = worker.replace(/const VERSION = .*;/, '').replace(/const FILES = .*;/, '');
const hash = createHash('sha256');
hash.update(strip(html)).update(plainWorker);
files.forEach((f) => hash.update(f).update(read(f)));
const v = hash.digest('hex').slice(0, 10);

const map = JSON.stringify({ imports: Object.fromEntries(js.map((f) => [`./${f}`, `./${f}?v=${v}`])) });
const newHtml = strip(html)
  .replace('<link rel="stylesheet" href="css/styles.css">', `<link rel="stylesheet" href="css/styles.css?v=${v}">`)
  .replace('<script type="module" src="js/app.js">', `<script type="importmap">${map}</script>\n  <script type="module" src="js/app.js?v=${v}">`);
const newWorker = worker.replace(/const VERSION = .*;/, `const VERSION = '${v}';`)
  .replace(/const FILES = .*;/, `const FILES = ${JSON.stringify(['./', ...files])};`);

const same = newHtml === html && newWorker === worker;
if (process.argv.includes('--check')) {
  console.log(same ? `stamp ${v} is up to date` : 'stamp is out of date: run node tools/stamp.mjs');
  process.exit(same ? 0 : 1);
}
writeFileSync(`${root}index.html`, newHtml);
writeFileSync(`${root}sw.js`, newWorker);
console.log(`stamped ${v}, ${files.length + 1} files`);

import { createHash } from 'node:crypto';
import { copyFile, readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

async function walk(dir) {
  const entries = await readdir(join('out', dir), { withFileTypes:true });
  const nested = await Promise.all(entries.map(entry => {
    const path = dir + '/' + entry.name;
    return entry.isDirectory() ? walk(path) : path;
  }));
  return nested.flat();
}

await copyFile('out/manifest.webmanifest', 'out/manifest.json');

const paths = (await walk('')).filter(path =>
  (path === '/manifest.json' || /\.(html|js|css|png|svg|webmanifest|woff2)$/.test(path)) &&
  !/^\/(404(?:[/.]|$)|_not-found\/|sw\.js$)/.test(path)
).sort();
const hash = createHash('sha256');
for (const path of paths) {
  hash.update(path);
  hash.update(await readFile(join('out',path.slice(1))));
}
const urls = paths.map(path=>path.endsWith('/index.html')?path.slice(0,-10):path);
const worker = await readFile('scripts/sw.js','utf8');
hash.update(worker);
await writeFile('out/sw.js', 'const CACHE = '+JSON.stringify('minikhel-'+hash.digest('hex').slice(0,16))+';\nconst URLS = '+JSON.stringify(urls)+';\n'+worker);
console.log('Offline precache includes '+urls.length+' files.');

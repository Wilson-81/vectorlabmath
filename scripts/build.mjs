import { cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { extname } from 'node:path';

const root = new URL('../',import.meta.url);
const at = path => new URL(path,root);
const types = {
  '.html':'text/html; charset=utf-8',
  '.css':'text/css; charset=utf-8',
  '.mjs':'text/javascript; charset=utf-8',
};

const [publicFiles,workerFiles] = await Promise.all([readdir(at('public/')),readdir(at('worker/'))]);
const entries = await Promise.all(publicFiles.map(async name => {
  const type = types[extname(name)];
  if (!type) throw new Error('No content type for ' + name);
  return ['/' + name,{type,body:await readFile(at('public/' + name),'utf8')}];
}));
await mkdir(at('dist/server/'),{recursive:true});
await Promise.all([
  writeFile(at('dist/server/assets.mjs'),'export const assets = ' + JSON.stringify(Object.fromEntries(entries)) + ';\n'),
  cp(at('worker/index.mjs'),at('dist/server/index.js')),
  ...workerFiles.filter(name => name.endsWith('.mjs') && name !== 'index.mjs').map(name =>
    cp(at('worker/' + name),at('dist/server/' + name))),
  ...['geometry.mjs','practice-score.mjs'].map(name => cp(at('public/' + name),at('dist/server/' + name))),
]);

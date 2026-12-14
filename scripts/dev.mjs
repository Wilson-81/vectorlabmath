import { createServer } from 'node:http';
import { Readable } from 'node:stream';
import { parseArgs } from 'node:util';
import { localDatabase } from './local-database.mjs';
import './build.mjs';

const {default:worker} = await import('../dist/server/index.js');
const {values} = parseArgs({
  options:{host:{type:'string',default:'127.0.0.1'},port:{type:'string',default:'4173'},strictPort:{type:'boolean'}},
});
const env = {DB:localDatabase()};
const server = createServer(async (req,res) => {
  const headers = new Headers(req.headers);
  // This synthetic identity exists only in the local preview process.
  headers.set('oai-authenticated-user-id','preview-student');
  headers.set('oai-authenticated-user-email','preview@example.test');
  headers.set('oai-authenticated-user-full-name',encodeURIComponent('本地预览账号'));
  headers.set('oai-authenticated-user-full-name-encoding','percent-encoded-utf-8');
  try {
    const options = {method:req.method,headers};
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      options.body = Readable.toWeb(req);
      options.duplex = 'half';
    }
    const response = await worker.fetch(new Request(new URL(req.url,'http://' + req.headers.host),options),env);
    res.writeHead(response.status,Object.fromEntries(response.headers));
    if (response.body) Readable.fromWeb(response.body).pipe(res);
    else res.end();
  } catch (error) {
    console.error(error);
    res.writeHead(500).end('Preview request failed');
  }
});
server.listen(Number(values.port),values.host,() => {
  console.log('Preview listening at http://' + values.host + ':' + values.port + '/');
});

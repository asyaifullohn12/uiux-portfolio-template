import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {watch} from 'node:fs';
import {extname,resolve,sep} from 'node:path';
import {spawnSync} from 'node:child_process';

const dev=process.argv.includes('--dev');
const port=Number(process.env.PORT || (dev?4173:4174));
const release=process.argv.includes('--release');
const root=resolve(release?'cloudflare':'dist');
const headers=release?Object.fromEntries((await readFile(resolve(root,'_headers'),'utf8')).trim().split('\n').slice(1).map(line=>{
  const pos=line.indexOf(':');
  return [line.slice(0,pos).trim(),line.slice(pos+1).trim()];
})):{};
const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.webp':'image/webp',
  '.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2','.jpg':'image/jpeg','.jpeg':'image/jpeg'};
function build(){
  return spawnSync(process.execPath,['scripts/build.js'],{stdio:'inherit'}).status===0;
}
if(dev){
  if(!build())process.exit(1);
  let pending;
  watch('src',{recursive:true},()=>{
    clearTimeout(pending);
    pending=setTimeout(build,160);
  });
}
createServer(async(req,res)=>{
  try{
    const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    const file=resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
    if(!file.startsWith(root+sep)||pathname==='/_headers')throw Error('Outside dist');
    const bytes=await readFile(file);
    res.writeHead(200,{...headers,'Content-Type':types[extname(file)]||'application/octet-stream',
      'Content-Length':bytes.length,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
    res.end(bytes);
  }catch{res.writeHead(404);res.end('Not found')}
}).listen(port,'127.0.0.1',()=>console.log('Portfolio http://127.0.0.1:'+port+'/'));

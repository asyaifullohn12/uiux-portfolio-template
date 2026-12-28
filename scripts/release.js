import {mkdir,readFile,writeFile,copyFile,rename,rm,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {securityHeaders,validateContacts} from './security.js';
import {copy,catalog,profile} from '../dist/scripts/content.js';

const certificates=process.argv.includes('--with-certificates');
const hideWA=process.argv.includes('--no-whatsapp');
validateContacts(profile);
let html=await readFile('dist/index.html','utf8');
const files=['favicon.png','site.css','assets/fonts/manrope.woff2','assets/fonts/jet.woff2',
  'assets/profile/avatar.webp','assets/profile/portrait.webp',
  ...['main','navigation','about','theme','hero','viewer'].map(s=>'scripts/'+s+'.js')];

if(!certificates){
  html=html.replace(/<img [^>]*src="\.\/assets\/certificates\/[^>]+>/g,'')
    .replace(/<div class="career-links">.*?<\/div>/g,'')
    .replace(/<button [^>]*data-cert="bnsp"[^>]*>([^<]+)<svg.*?<\/button>/g,'$1');
  if(/data-cert=|assets\/certificates/.test(html))throw Error('Certificate reference found');
}else{
  for(const [,src] of html.matchAll(/src="\.\/(assets\/certificates\/[\w-]+\.jpg)"/g))files.push(src);
}
if(hideWA){
  html=html.replace(/<a [^>]*data-project-chat[^>]*>[\s\S]*?<\/a>/g,'');
  if(html.includes(profile.whatsapp))throw Error('WhatsApp still in page');
  delete profile.whatsapp;
}
for(const item of catalog){
  if(item.liveUrl && ['example.com','www.example.com'].includes(new URL(item.liveUrl).hostname))item.liveUrl=null;
  if(item.liveUrl){
    const url=new URL(item.liveUrl);
    if(url.protocol!=='https:' || url.username || url.password)throw Error('Use HTTPS for '+item.name);
  }
  for(const image of item.gallery??[])files.push('assets/projects/'+image.file);
  if(!item.featured || !item.cover.endsWith('.svg'))files.push('assets/projects/'+item.cover);
}
if(/<foreignObject|\son\w+\s*=|(?:href|src)="\s*javascript:/i.test(html) || html.match(/<script\b/g)?.length!==2)
  throw Error('Unexpected embedded code in HTML');
const headers=securityHeaders(html);
const temp=await mkdtemp('.release-');
const out=join(temp,'output');
try {
  for(const sub of ['scripts','assets/fonts','assets/profile','assets/projects','assets/certificates'])
    await mkdir(join(out,sub),{recursive:true});
  for(const file of files)await copyFile(join('dist',file),join(out,file));
  await writeFile(join(out,'index.html'),html);
  await writeFile(join(out,'scripts/content.js'),Object.entries({copy,catalog,profile}).map(
    ([key,value])=>'export const '+key+'='+JSON.stringify(value)+';').join('\n'));
  await writeFile(join(out,'_headers'),'/*\n'+Object.entries(headers).map(([k,v])=>'  '+k+': '+v).join('\n')+'\n');
  try {await rename('cloudflare',join(temp,'old'))}catch(e){if(e.code!=='ENOENT')throw e}
  try {await rename(out,'cloudflare')}catch(e){await rename(join(temp,'old'),'cloudflare');throw e}
  console.log('Cloudflare demo ready. Certificates:',certificates,'WhatsApp:',!hideWA);
}finally{await rm(temp,{recursive:true,force:true})}

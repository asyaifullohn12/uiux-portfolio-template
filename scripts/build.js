import {readFile, writeFile, mkdir, cp, copyFile, mkdtemp, rename, rm} from 'node:fs/promises';
import {join,basename} from 'node:path';
import sharp from 'sharp';

const read = path => readFile('src/'+path,'utf8');
const json = async path => JSON.parse(await read(path+'.json'));
const escape = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;');
const parts = ['head','navbar','hero','projects','about','contact','viewer'];
const styles = ['base','responsive','about','motion','fonts','design','theme','viewer'];
const languages = ['en','id'];
const copy = {};
for (const lang of languages) copy[lang] = await json('locales/'+lang);
const profile = await json('data/profile');
const published = (await json('data/projects')).filter(p=>p.status==='published');
const featured = published.filter(p=>p.featured);
const catalog = [...featured,...published.filter(p=>!p.featured)];
if (featured.length !== 4) throw Error('Select exactly four published featured projects for the hero.');
if (new Set(catalog.map(p=>p.name)).size !== catalog.length) throw Error('Project names must be unique.');
for (const p of catalog) {
  if(!p.name || basename(p.cover)!==p.cover || !/^[\w.-]+\.(svg|webp|png|jpe?g)$/i.test(p.cover))
    throw Error('Invalid project name or cover: '+p.name);
  for(const lang of languages)
    for(const key of ['category','challenge','solution','validation'])
      if(!p[lang]?.[key]) throw Error('Missing '+p.name+' '+lang+' '+key);
  if(p.liveUrl && !['http:','https:'].includes(new URL(p.liveUrl).protocol))
    throw Error('Invalid live URL: '+p.name);
}

const temp=await mkdtemp('.build-');
const output=join(temp,'public');
const write=(file,data)=>writeFile(join(output,file),data);
try {
  for(const sub of ['scripts','assets/projects','assets/profile']) await mkdir(join(output,sub),{recursive:true});
  for(const dir of ['scripts','assets/fonts','assets/certificates'])
    await cp('src/'+dir,join(output,dir),{recursive:true});
  await sharp('src/assets/profile/avatar.png')
    .extract({left:239,top:48,width:620,height:620}).resize(64,64)
    .composite([{input:Buffer.from('<svg width="64" height="64"><circle cx="32" cy="32" r="32"/></svg>'),blend:'dest-in'}])
    .png().toFile(join(output,'favicon.png'));
  await Promise.all([['avatar',224],['portrait',1080]].map(([name,width])=>
    sharp('src/assets/profile/'+name+'.png').resize({width,withoutEnlargement:true})
      .webp({quality:94,alphaQuality:100}).toFile(join(output,'assets/profile/'+name+'.webp'))));
  const previews=[];
  for(const p of catalog){
    for(const image of p.gallery??[]){
      if(typeof image.file!=='string' || !/^[\w.-]+\.(svg|webp|png|jpe?g)$/i.test(image.file) || !image.en || !image.id)
        throw Error('Invalid gallery image or missing caption for '+p.name);
      const path='assets/projects/'+image.file;
      await copyFile('src/'+path,join(output,path));
    }
    const src='assets/projects/'+p.cover;
    if(p.featured && p.cover.endsWith('.svg')){
      const svg=await read(src);
      previews.push(svg.includes('class="preview"')?svg:svg.replace('<svg ','<svg class="preview" aria-hidden="true" '));
    }else{
      await copyFile('src/'+src,join(output,src));
      if(p.featured) previews.push('<svg class="preview" viewBox="0 0 1000 560" aria-hidden="true"><image href="./'+src+'" width="1000" height="560" preserveAspectRatio="xMidYMid slice"/></svg>');
    }
  }
  const variables={...profile,firstProject:featured[0].name};
  let html=(await Promise.all(parts.map(part=>read('components/'+part+'.html')))).join('')
    .replace(/{{(\w+)}}/g,(_,key)=>{
      if(key==='covers')return previews.join('\n');
      if(!(key in variables))throw Error('Unknown variable '+key);
      return escape(variables[key]);
    });
  for(const [,key] of html.matchAll(/data-(?:label|t)="([^"]+)"/g))
    for(const lang of languages) if(typeof copy[lang][key]!=='string') throw Error('Missing translation '+lang+'.'+key);
  // Render the English copy before the browser loads the interactive modules.
  html=html.replace(/(<(\w+)[^>]*? data-t="(\w+)"[^>]*>)[\s\S]*?(<\/\2>)/g,
    (_,start,tag,key,end)=>start+escape(copy.en[key]).replace(/\*\*(.*?)\*\*/g,'<span class="bio-accent">$1</span>')+end);
  await write('index.html',html);
  await write('site.css',(await Promise.all(styles.map(name=>read('styles/'+name+'.css')))).join('\n'));
  await write('scripts/content.js',Object.entries({copy,catalog,profile}).map(
    ([key,value])=>'export const '+key+' = '+JSON.stringify(value,null,2)+';\n').join(''));
  // Only replace the generated directory after the complete build succeeds.
  try {await rename('dist',join(temp,'previous'))}catch(e){if(e.code!=='ENOENT')throw e}
  try {await rename(output,'dist')}catch(e){await rename(join(temp,'previous'),'dist');throw e}
  console.log('Built '+catalog.length+' projects, '+featured.length+' featured, EN + ID.');
} finally {await rm(temp,{recursive:true,force:true})}

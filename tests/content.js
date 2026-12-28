import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
import {copy,catalog} from '../dist/scripts/content.js';
const html=await readFile('dist/index.html','utf8');
assert.equal(catalog.filter(p=>p.featured).length,4);
assert.equal(html.match(/class="preview"/g).length,4);
assert.equal(html.includes('{{'),false);
assert.deepEqual(Object.keys(copy.en).sort(),Object.keys(copy.id).sort());
for(const [,file] of html.matchAll(/src="\.\/([^"]+)"/g))await access('dist/'+file);
for(const p of catalog.filter(p=>!p.featured))await access('dist/assets/projects/'+p.cover);
console.log('PASS assets, translations and featured projects');

const introText=html.match(/data-t="profile">(.*?)<\/p>/s)[1].replace(/<[^>]*>/g,'');
assert.equal(introText,copy.en.profile.replaceAll('**','').replaceAll('&','&amp;').replaceAll('"','&quot;'));
console.log('PASS English About content rendered once');

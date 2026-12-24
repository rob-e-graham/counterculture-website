import fs from 'node:fs';import path from 'node:path';import {isDeepStrictEqual} from 'node:util';
const d=JSON.parse(fs.readFileSync('src/data/redesign-public.json','utf8'));
const browser=JSON.parse(fs.readFileSync('public/redesign/data.js','utf8').trim().replace(/^window\.CC=/,'').replace(/;$/,''));
function assert(x,m){if(!x)throw Error(m)}assert(isDeepStrictEqual(d,browser),'Redesign public data drift');
const ids=new Set();for(const p of d.products){assert(!ids.has(p.id),'Duplicate product '+p.id);ids.add(p.id);assert(/^https:\/\/counterculture-store\.square\.site\/product\/[a-z0-9-]+\/[A-Z0-9]+$/.test(p.url),'Invalid public checkout link');assert(!Object.keys(p).some(k=>/supplier|private|token|secret|printful.*id/i.test(k)),'Unapproved private public product field');assert(p.images.length,'Image missing');for(const im of p.images){assert(/^\/assets\/(catalogue|shop)\/[a-z0-9/_\.-]+\.(png|jpg|jpeg|webp)$/i.test(im.path),'Unexpected image path');assert(fs.existsSync(path.join('public',im.path.slice(1))),'Missing image '+im.path)}}
const assigned=d.artists.flatMap(a=>a.products);assert(assigned.length===ids.size&&new Set(assigned).size===ids.size&&assigned.every(x=>ids.has(x)),'Artist catalogue assignment incomplete/duplicate');
assert(d.episodes.every(x=>/^https:\/\/www\.mixcloud\.com\//.test(x.source)),'Non-official radio source');
assert(d.tracks.every(x=>x.rightsCleared===true&&x.artistApproved===true&&x.losslessMasterVerified===true&&Number.isInteger(x.duration)&&x.duration>0&&!Object.keys(x).some(k=>/audioUrl|masterUrl|storage|secret|token/i.test(k))),'Unapproved master metadata');
assert(!/(Demo metadata slot|24 labelled slots|private design preview)/i.test(fs.readFileSync('public/redesign/app.js','utf8')),'Review-only placeholder leaked into public code');
console.log('Redesign catalogue validated:',d.products.length,'unique products,',d.artists.length,'artist/brand pages,',d.episodes.length,'official radio links,',d.tracks.length,'approved tracks');

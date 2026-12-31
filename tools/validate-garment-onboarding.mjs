/** Fail a build for new/changed apparel galleries that violate the approved garment kit. */
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {isDeepStrictEqual as equal} from 'node:util';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const legacy=JSON.parse(fs.readFileSync(path.join(root,'tools/garment-gallery-legacy-baseline.json'),'utf8')).products;
const fingerprint=x=>createHash('sha256').update(JSON.stringify({images:x.images,colourways:x.colourways,garment:x.garment})).digest('hex');
const artwork=/\b(?:tee|t[ -]?shirt|shirt|hoodie|sweatshirt|sweater|tank|jersey|jacket|shorts|garment)\b/i;
const garment=p=>!!p.garment||artwork.test([p.title,p.displayTitle].join(' '))||
  p.colourways?.some(c=>c.sizes?.some(s=>/^(?:XS|S|M|L|XL|[2-9]XL)$/i.test(s)));
function asset(im){
  if(!im?.path?.startsWith('/assets/shop/')||im.path.includes('..'))throw Error('missing exact local shop asset');
  const f=path.join(root,'public',im.path);if(!fs.existsSync(f)||!fs.statSync(f).isFile())throw Error('missing asset: '+im.path);return f;
}
function paeth(a,b,c){const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c}
function alphaPng(f){
  const b=fs.readFileSync(f);
  if(b.subarray(0,8).toString('hex')!=='89504e470d0a1a0a')throw Error('flat view must be native PNG');
  const w=b.readUInt32BE(16),h=b.readUInt32BE(20),depth=b[24],type=b[25],interlace=b[28];
  if(w!==h||w<2000||w>8192||depth!==8||type!==6||interlace!==0)throw Error('require square >=2000px noninterlaced RGBA PNG');
  let idat=[];for(let i=8;i+8<=b.length;){let n=b.readUInt32BE(i),t=b.toString('ascii',i+4,i+8);if(i+12+n>b.length)throw Error('invalid PNG chunk');if(t==='IDAT')idat.push(b.subarray(i+8,i+8+n));i+=12+n;if(t==='IEND')break}
  const row=w*4,raw=inflateSync(Buffer.concat(idat),{maxOutputLength:(row+1)*h});
  if(raw.length!==(row+1)*h)throw Error('PNG scanline length mismatch');
  let prior=Buffer.alloc(row),cur=Buffer.alloc(row),clear=0,opaque=0,corners=[];
  for(let y=0;y<h;y++){const s=y*(row+1),filter=raw[s];if(filter>4)throw Error('unknown PNG filter');
    for(let j=0;j<row;j++){const l=j>=4?cur[j-4]:0,a=prior[j],ul=j>=4?prior[j-4]:0;
      const predictor=filter===0?0:filter===1?l:filter===2?a:filter===3?((l+a)>>1):paeth(l,a,ul);
      cur[j]=(raw[s+1+j]+predictor)&255}
    for(let j=3;j<row;j+=4){if(cur[j]===0)clear++;if(cur[j]===255)opaque++}
    if(y===0||y===h-1)corners.push(cur[3],cur[row-1]);[prior,cur]=[cur,prior];
  }
  if(corners.some(v=>v!==0)||clear<w*h*.025||opaque<w*h*.15)throw Error('flat PNG lacks actual transparent exterior/opaque garment');
}
function validate(p){
  if(!Array.isArray(p.images)||!p.images.length)throw Error('missing gallery');
  if(p.images.some(i=>/model|human|person|lifestyle/i.test(i.label||'')))throw Error('model or lifestyle imagery not allowed');
  const colours=p.colourways?.map(c=>c.colour)||[...new Set(p.images.filter(i=>/ \/ Front$/.test(i.label)).map(i=>i.label.split(' / ')[0]))];
  if(!colours.length||new Set(colours).size!==colours.length)throw Error('missing or duplicate garment colours');
  const expected=colours.flatMap(c=>[c+' / Front',c+' / Back',c+' / Front + back mockup detail']);
  if(!equal(p.images.map(i=>i.label),expected))throw Error('require ordered flat front, flat back and paired detail for EVERY colour');
  for(let i=0;i<p.images.length;i+=3){
    const group=p.images.slice(i,i+3);if(new Set(group.map(x=>x.path)).size!==3)throw Error('distinct front/back/detail assets required');
    for(const im of group.slice(0,2)){
      if(im.displayAlpha!==true||!/^\d{1,3},\d{1,3},\d{1,3}$/.test(im.displayHalo||'')||im.displayHalo.split(',').some(v=>+v>255))throw Error('transparent silhouette and valid RGB halo required');
      alphaPng(asset(im));
    }
    asset(group[2]);
  }
  if(!p.verifiedPhotoSource||typeof p.verifiedPhotoSource!=='string')throw Error('verified supplier mockup source required');
}
const src=JSON.parse(fs.readFileSync(path.join(root,'src/data/redesign-public.json'),'utf8'));
const web=JSON.parse(fs.readFileSync(path.join(root,'public/redesign/data.js'),'utf8').trim().replace(/^window\.CC=/,'').replace(/;$/,''));
if(!equal(src,web))throw Error('source and browser catalogue diverge');
let checked=0,grandfathered=0,errors=[];
for(const p of src.products){
  if(legacy[p.id]===fingerprint(p)){grandfathered++;continue;}
  if(!garment(p))continue;
  try{validate(p);checked++;}catch(e){errors.push(p.id+' '+(p.displayTitle||p.title)+': '+e.message)}
}
if(errors.length){console.error('GARMENT RELEASE BLOCKED:\n'+errors.join('\n'));process.exit(1)}
console.log(`Garment kit PASS: ${checked} new/changed apparel records, ${grandfathered} untouched legacy records. Visual QA and seller evidence still required.`);
if(process.argv.includes('--self-test')){
 const p=src.products.find(x=>x.id==='FEN75AHSQNL4T27CWDSCCGXU');validate(p);
 const failures=[
  x=>x.images.splice(1,1),x=>x.images[0].displayAlpha=false,
  x=>x.images[0].label='Black / Model front',
  x=>x.images[0].path='/assets/shop/ziggy-lsd-2026-12-31/black-front.png'
 ];
 for(const mutate of failures){const x=structuredClone(p);mutate(x);let fails=false;try{validate(x)}catch{fails=true}if(!fails)throw Error('negative validator case unexpectedly passed')}
 console.log('PASS 4 negative checks: missing back, disabled alpha, model, opaque/undersized image.');
}

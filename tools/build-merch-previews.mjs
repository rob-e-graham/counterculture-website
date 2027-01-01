// Derive display-only previews from the exact current public garment images; originals are never altered.
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
const root=process.cwd(),publicRoot=path.join(root,'public'),out=path.join(publicRoot,'assets/shop/preview-v1');
const data=JSON.parse(await fs.readFile(path.join(root,'src/data/redesign-public.json'),'utf8')),map={};
const paths=[...new Set(data.products.flatMap(p=>p.images.map(i=>i.displayPath||i.path)))];
const sharePaths=new Set(data.products.map(p=>p.images[0]?.displayPath||p.images[0]?.path));
await fs.mkdir(out,{recursive:true});
let sharp;try{sharp=(await import('sharp')).default}catch(e){console.warn('Preview encoder unavailable; using original image fallbacks.')}
let totalOriginal=0,totalPreview=0;
if(sharp)for(const rel of paths){
 if(typeof rel!=='string'||!/^\/assets\/[a-zA-Z0-9._\/-]+\.(?:png|jpe?g|webp|svg)$/i.test(rel)||rel.includes('..'))continue;
 const source=path.resolve(publicRoot,'.'+rel);if(!source.startsWith(publicRoot+path.sep))continue;
 try{
  const bytes=await fs.readFile(source),id=createHash('sha256').update(rel).update(bytes).digest('hex').slice(0,20);
  const meta=await sharp(bytes,{limitInputPixels:60000000}).metadata();if(!meta.width||!meta.height)continue;
  const make=async(size,kind)=>{const dest=path.join(out,id+'-'+kind+'.webp');const info=await sharp(bytes,{limitInputPixels:60000000}).rotate().resize({width:size,height:size,fit:'inside',withoutEnlargement:true}).webp({quality:88,alphaQuality:100,effort:4}).toFile(dest);if(!info.width||!info.height)throw Error('preview dimensions');totalPreview+=info.size;return '/assets/shop/preview-v1/'+id+'-'+kind+'.webp';};
  const card=await make(640,'card'),thumb=await make(240,'thumb');map[rel]={card,thumb};if(sharePaths.has(rel)){const dest=path.join(out,id+'-share.jpg');const info=await sharp(bytes,{limitInputPixels:60000000}).rotate().flatten({background:'#242629'}).resize({width:1200,height:630,fit:'contain',background:'#242629'}).jpeg({quality:86,mozjpeg:true}).toFile(dest);if(info.width===1200&&info.height===630){map[rel].share='/assets/shop/preview-v1/'+id+'-share.jpg';totalPreview+=info.size;}}totalOriginal+=bytes.length;
 }catch(e){console.warn('Preview fallback:',rel,e.message)}
}
await fs.writeFile(path.join(root,'src/data/merch-previews.json'),JSON.stringify(map)+'\n');
await fs.writeFile(path.join(publicRoot,'redesign/merch-previews.js'),'window.CCMerchPreviews='+JSON.stringify(map)+';\n');
console.log('Display-only garment previews:',Object.keys(map).length+'/'+paths.length,'source bytes',totalOriginal,'preview bytes',totalPreview);

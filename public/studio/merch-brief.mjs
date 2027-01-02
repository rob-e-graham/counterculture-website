// Private draft only: no uploads, network requests, persistence or provider claims.
import {artistIntakeUrl,normalizeArtistReferral} from './referral.mjs';
export const PATHS=Object.freeze({own:'Use my own logo/artwork',fam:'Ask Fam to help design it',rob:'Ask Rob (SPINFX) to design it'});
const COLOURS=Object.freeze({black:'#151619',white:'#efeee9',natural:'#d8cbb0'});
const ZONE=Object.freeze({x:160,y:185,w:320,h:420});
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const round=n=>Math.round(n*10000)/10000;
export function placement(width,height,x=50,y=50,scale=60){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>8000||height>8000||width*height>40000000)throw Error('Artwork must be at most 8000 pixels per side and 40 megapixels.');
 const fit=Math.min(ZONE.w/width,ZONE.h/height)*clamp(scale,10,100)/100,w=width*fit/ZONE.w,h=height*fit/ZONE.h;
 return {x:round((1-w)*clamp(x,0,100)/100),y:round((1-h)*clamp(y,0,100)/100),width:round(w),height:round(h),sourceWidth:width,sourceHeight:height};
}
export function briefText(p){
 const side=k=>p.sides[k]?k[0].toUpperCase()+k.slice(1)+' x='+p.sides[k].x+' y='+p.sides[k].y+' w='+p.sides[k].width+' h='+p.sides[k].height:k[0].toUpperCase()+k.slice(1)+' no artwork selected';
 return 'Design path: '+PATHS[p.designPath]+'; Tee colour: '+p.teeColour+'; '+side('front')+'; '+side('back')+'; Coordinates within illustrative print zone (top-left; 0–1). Reviewed draft; originals shared privately. Native Printful proof required.';
}
export function merchIntakeUrl(p,ref=''){
 if(!Object.hasOwn(PATHS,p.designPath)||!Object.hasOwn(COLOURS,p.teeColour)||p.reviewed!==true)throw Error('Review the draft first.');
 const u=new URL(artistIntakeUrl(normalizeArtistReferral(ref)||''));u.searchParams.set('usp','pp_url');u.searchParams.set('entry.1740606748',p.designPath==='own'?'Yes, designs ready':'Yes, need design help');u.searchParams.set('entry.923664894',briefText(p));return u.toString();
}
const root=typeof document==='undefined'?null:document.getElementById('merch-layout');
if(root){
 const $=id=>document.getElementById(id),editor=$('merch-editor'),review=$('merch-reviewed'),colour=$('merch-colour'),msg=$('merch-status'),download=$('merch-download'),preview=$('merch-preview'),copy=$('merch-copy'),link=$('merch-intake'),brief=$('merch-brief');
 const states={};
 let draftChoice='';
 const announce=t=>{msg.textContent=t};
 const invalidate=()=>{review.checked=false;renderSummary()};
 function current(){return {schema:'counterculture-merch-placement-v1',reviewed:review.checked,previewType:'illustrative-not-vendor-print-area',coordinateSystem:'normalized top-left x,y,width,height within a 320×420 illustrative zone; not physical dimensions',designPath:draftChoice,teeColour:colour.value,sides:Object.fromEntries(Object.entries(states).map(([side,s])=>[side,s.image?placement(s.image.width,s.image.height,+s.x.value,+s.y.value,+s.scale.value):null]))}}
 function valid(p){return !!p.designPath&&p.reviewed&&(p.designPath!=='own'||!!p.sides.front||!!p.sides.back)&&Object.values(states).every(s=>!s.loading)}
 function renderSummary(){
  const loading=Object.values(states).some(s=>s.loading); review.disabled=loading; if(loading)review.checked=false;
  const p=current(),ok=valid(p),hasChoice=!!p.designPath;
  brief.value=hasChoice?briefText(p).replace('Reviewed draft',p.reviewed?'Reviewed draft':'Unreviewed draft'):'';
  for(const b of [download,preview,copy])b.disabled=!ok;
  link.hidden=!ok;
  if(ok){link.href=merchIntakeUrl(p,$('artist-referral-code')?.value||'');announce('Draft reviewed. Save your brief and open intake to submit your details yourself.');}
  else {link.removeAttribute('href');announce(!hasChoice?'Choose a design path to prepare your brief.':p.designPath==='own'&&!p.sides.front&&!p.sides.back?'Choose at least one artwork file, or select design help.':Object.values(states).some(s=>s.loading)?'Loading artwork locally…':'Review the draft before exporting or opening intake.');}
 }
 function garment(ctx,col,side){
  ctx.clearRect(0,0,640,720);ctx.fillStyle='#383a40';ctx.fillRect(0,0,640,720);
  ctx.beginPath();ctx.moveTo(237,85);ctx.lineTo(167,100);ctx.lineTo(45,186);ctx.lineTo(110,300);ctx.lineTo(163,272);ctx.lineTo(144,638);ctx.quadraticCurveTo(320,674,496,638);ctx.lineTo(477,272);ctx.lineTo(530,300);ctx.lineTo(595,186);ctx.lineTo(473,100);ctx.lineTo(403,85);if(side==='front')ctx.quadraticCurveTo(320,157,237,85);else ctx.quadraticCurveTo(320,113,237,85);ctx.closePath();ctx.fillStyle=COLOURS[col]||COLOURS.black;ctx.fill();ctx.lineWidth=4;ctx.strokeStyle=col==='black'?'#7b7c7e':'#94918a';ctx.stroke();
  ctx.beginPath();ctx.moveTo(239,90);ctx.quadraticCurveTo(320,side==='front'?168:123,401,90);ctx.strokeStyle=col==='black'?'#44464a':'#c0bcb3';ctx.lineWidth=9;ctx.stroke();
 }
 function paint(s,guide=true,ctx=s.ctx){
  garment(ctx,colour.value,s.side);
  if(s.image){const b=placement(s.image.width,s.image.height,+s.x.value,+s.y.value,+s.scale.value);ctx.save();ctx.beginPath();ctx.rect(ZONE.x,ZONE.y,ZONE.w,ZONE.h);ctx.clip();ctx.drawImage(s.image,ZONE.x+b.x*ZONE.w,ZONE.y+b.y*ZONE.h,b.width*ZONE.w,b.height*ZONE.h);ctx.restore();}
  if(guide){ctx.save();ctx.strokeStyle=colour.value==='black'?'#c1c4c8':'#626568';ctx.lineWidth=2;ctx.setLineDash([6,9]);ctx.strokeRect(ZONE.x,ZONE.y,ZONE.w,ZONE.h);ctx.restore();}
  ctx.fillStyle='#eceef0';ctx.font='bold 19px system-ui';ctx.textAlign='center';ctx.fillText(s.side.toUpperCase()+' · CONCEPT PREVIEW',320,696);
 }
 function close(s){s.image?.close?.();s.image=null}
 function sync(s){s.group.disabled=!s.image||s.loading;s.out.x.value=s.x.value;s.out.y.value=s.y.value;s.out.scale.value=s.scale.value+'%';paint(s);}
 async function decode(file){
  if(!file||!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>16*1024*1024)throw Error('Choose PNG, JPEG or WebP, maximum 16 MB.');
  // Raster signature check prevents SVG/HTML labelled as an image.
  const h=new Uint8Array(await file.slice(0,16).arrayBuffer());
  const png=h.length>=8&&[137,80,78,71,13,10,26,10].every((n,i)=>h[i]===n),jpeg=h.length>=3&&h[0]===255&&h[1]===216&&h[2]===255,webp=h.length>=12&&String.fromCharCode(...h.slice(0,4))==='RIFF'&&String.fromCharCode(...h.slice(8,12))==='WEBP';
  if(!(file.type==='image/png'&&png||file.type==='image/jpeg'&&jpeg||file.type==='image/webp'&&webp))throw Error('This file does not match its image format.');
  const image=await createImageBitmap(file);try{placement(image.width,image.height)}catch(e){image.close();throw e}return image;
 }
 for(const panel of root.querySelectorAll('.merch-side')){
  const side=panel.dataset.side,field=k=>panel.querySelector('[data-field="'+k+'"]'),out=k=>panel.querySelector('[data-value="'+k+'"]');
  const s=states[side]={side,image:null,loading:false,generation:0,ctx:panel.querySelector('canvas').getContext('2d'),canvas:panel.querySelector('canvas'),group:panel.querySelector('.merch-placement'),file:field('file'),x:field('x'),y:field('y'),scale:field('scale'),out:{x:out('x'),y:out('y'),scale:out('scale')},state:panel.querySelector('.merch-file-state')};
  function reset(){s.x.value=50;s.y.value=50;s.scale.value=60;sync(s);invalidate()}
  s.file.addEventListener('change',async()=>{
   const generation=++s.generation,file=s.file.files?.[0];close(s);s.loading=!!file;s.state.textContent=file?'Loading locally…':'No artwork selected.';reset();
   if(!file)return;
   try{const im=await decode(file);if(generation!==s.generation){im.close();return}s.image=im;s.state.textContent='Loaded locally · '+im.width+' × '+im.height+' px. Keep the original file.';}
   catch(e){if(generation===s.generation){s.file.value='';s.state.textContent=e.message||'Could not decode image.';}}
   finally{if(generation===s.generation){s.loading=false;sync(s);invalidate()}}
  });
  for(const el of [s.x,s.y,s.scale])el.addEventListener('input',()=>{sync(s);invalidate()});
  panel.querySelector('[data-action="reset"]').addEventListener('click',reset);
  panel.querySelector('[data-action="remove"]').addEventListener('click',()=>{++s.generation;close(s);s.file.value='';s.loading=false;s.state.textContent='No artwork selected.';reset()});
  sync(s);
 }
 function saveBlob(blob,name){if(!blob)return;const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000)}
 for(const radio of root.querySelectorAll('input[name="merch-design-path"]'))radio.addEventListener('change',()=>{draftChoice=radio.value;invalidate()});
 colour.addEventListener('change',()=>{Object.values(states).forEach(s=>paint(s));invalidate()});
 review.addEventListener('change',renderSummary);
 $('artist-referral-code')?.addEventListener('input',renderSummary);
 link.addEventListener('click',e=>{const p=current();if(!valid(p)){e.preventDefault();return}link.href=merchIntakeUrl(p,$('artist-referral-code')?.value||'')});
 download.addEventListener('click',()=>{const p=current();if(!valid(p))return;saveBlob(new Blob([JSON.stringify(p,null,2)+'\n'],{type:'application/json'}),'counterculture-placement-brief.json')});
 preview.addEventListener('click',()=>{if(!valid(current()))return;const c=document.createElement('canvas');c.width=1280;c.height=720;const ctx=c.getContext('2d');for(const s of Object.values(states)){ctx.save();if(s.side==='back')ctx.translate(640,0);paint(s,false,ctx);ctx.restore()}c.toBlob(b=>saveBlob(b,'counterculture-concept-preview.png'),'image/png')});
 copy.addEventListener('click',async()=>{if(!valid(current()))return;try{await navigator.clipboard.writeText(brief.value);announce('Placement brief copied. No files submitted.')}catch{brief.select();announce('Select and copy the text below.')}});
 editor.hidden=false;renderSummary();window.addEventListener('pagehide',event=>{if(!event.persisted)Object.values(states).forEach(close)});
}

import {resampleMono} from './audio-analysis.mjs?v=tempo-noise-guard-20270101';
const $=id=>document.getElementById(id);
const status=(id,t)=>{$(id).textContent=t};
let file=null,gen=0,worker=null,workerReject=null,identityToken='';
const consent=()=>$('audioConsent').checked;
function ready(){$('audioAnalyze').disabled=!file||!consent()}
function cancel(){gen++;if(worker){worker.terminate();worker=null}if(workerReject){workerReject(Error('Analysis cancelled'));workerReject=null}$('audioResults').replaceChildren();ready()}
function clear(){cancel();file=null;$('audioFile').value='';$('audioConsent').checked=false;status('audioFileStatus','No audio selected.');status('audioStatus','Audio cleared; previously saved metadata is retained.');ready()}
async function durationFor(file){let media=document.createElement('audio'),url=URL.createObjectURL(file);try{let d=await new Promise((ok,no)=>{let timer=setTimeout(()=>no(Error('Audio metadata unavailable. Try WAV.')),10000);media.preload='metadata';media.onloadedmetadata=()=>{clearTimeout(timer);ok(media.duration)};media.onerror=()=>{clearTimeout(timer);no(Error('This browser cannot read the selected audio format. Try WAV.'))};media.src=url});if(!Number.isFinite(d)||d<8||d>600)throw Error('Choose a local track 8 seconds–10 minutes long.');return d}finally{media.removeAttribute('src');media.load();URL.revokeObjectURL(url)}}
function resultCard(result,start,token,apply){
 const div=document.createElement('div');div.className='analysisResult';
 let h=document.createElement('h3');h.textContent='Local analysis · '+start.toFixed(1)+'–'+(start+result.duration).toFixed(1)+' s';div.append(h);
 const pa=document.createElement('p');pa.textContent=result.tempo.bpm===null?'Tempo: Unknown. '+result.tempo.reason:'Tempo estimate: '+result.tempo.bpm+' BPM · '+result.tempo.level+' rhythmic evidence (correlation '+result.tempo.score+'). '+result.tempo.reason;div.append(pa);
 const ph=document.createElement('p');ph.textContent=result.harmony.key===null?'Key: Unknown / uncertain. '+result.harmony.reason:'Key estimate: '+result.harmony.name+' / '+result.harmony.key+' · '+result.harmony.level+' profile confidence (margin '+result.harmony.margin+'). '+result.harmony.reason;div.append(ph);
 function choice(label,rows){let l=document.createElement('label');l.textContent=label;let s=document.createElement('select'),o=document.createElement('option');o.value='';o.textContent='Leave unknown';s.append(o);for(let item of rows){let option=document.createElement('option');option.value=item[0];option.textContent=item[1];s.append(option)}l.append(s);div.append(l);return s}
 const tempoRows=[];if(result.tempo.bpm!==null){tempoRows.push([result.tempo.bpm,result.tempo.bpm+' BPM measured candidate']);for(let b of result.tempo.alternatives)tempoRows.push([b,b+' BPM · half/double alternative (review)'])}
 const keyRows=[];if(result.harmony.key)keyRows.push([result.harmony.key,result.harmony.key+' · '+result.harmony.name+' (estimated)']);for(let k of result.harmony.alternatives||[])if(!keyRows.some(v=>v[0]===k.key))keyRows.push([k.key,k.key+' · '+k.name+' (uncertain alternative)']);
 const t=choice('Choose tempo after review',tempoRows),k=choice('Choose key after review',keyRows);
 if(result.tempo.bpm!==null&&result.tempo.level!=='uncertain')t.value=String(result.tempo.bpm);if(result.harmony.key&&result.harmony.level!=='uncertain')k.value=result.harmony.key;
 let b=document.createElement('button');b.type='button';b.className='primary';b.textContent='Apply reviewed audio estimates';b.disabled=!tempoRows.length&&!keyRows.length;b.addEventListener('click',()=>{if(gen!==token||!consent()||(!t.value&&!k.value)){status('audioStatus','Select at least one estimate, or leave values unknown.');return}apply(t.value,k.value,'Local audio '+start.toFixed(1)+'–'+(start+result.duration).toFixed(1)+'s; reviewed tempo/key candidates');status('audioStatus','Applied local audio estimates. Confirm record fields before saving; no audio retained.')});div.append(b);$('audioResults').replaceChildren(div);
}
export function setupAudioAnalysis({apply,identity}){
 function stale(){if(identityToken!==identity()){cancel();identityToken=identity();status('audioStatus','Record identity changed. Reconfirm that the selected audio matches the recording.');$('audioConsent').checked=false;ready()}}
 $('audioFile').addEventListener('change',e=>{cancel();file=e.target.files?.[0]||null;if(file&&(file.size>40*1024*1024||!(/^(audio\/[^;]+)$/i.test(file.type)||!file.type&&/\.(wav|flac|aiff?|mp3|m4a|ogg|opus)$/i.test(file.name)))){file=null;status('audioFileStatus','Choose a supported local audio file under 40 MB.');e.target.value=''}else status('audioFileStatus',file?'Local audio selected · '+(file.size/1024/1024).toFixed(1)+' MB. File stays on device.':'No audio selected.');$('audioConsent').checked=false;identityToken=identity();ready()});
 $('audioConsent').addEventListener('change',()=>{if(!consent()){cancel();status('audioStatus','Permission not confirmed; analysis is disabled.')}else ready()});
 for(let id of ['audioStart','audioDuration'])$(id).addEventListener('input',()=>{cancel();status('audioStatus','New segment selected. Click Measure to analyze it locally.')});
 $('audioClear').addEventListener('click',clear);
 $('audioAnalyze').addEventListener('click',async()=>{
  if(!file||!consent())return;cancel();const token=++gen,selected=file,id=identity();let start=Number($('audioStart').value),duration=Number($('audioDuration').value);
  if(!Number.isFinite(start)||start<0||![15,30,60,90].includes(duration)){status('audioStatus','Choose a valid start and duration.');return}
  $('audioAnalyze').disabled=true;status('audioStatus','Reading local audio metadata…');let buffer=null,timer=null;
  try{
   let total=await durationFor(selected);if(token!==gen)return;if(total-start<8)throw Error('Choose a start with at least 8 seconds remaining.');duration=Math.min(duration,total-start);
   const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(!Offline)throw Error('Local audio decoding unavailable; use manual metadata.');
   status('audioStatus','Decoding local file on this device…');
   let ctx=new Offline(1,1,22050),bytes=await selected.arrayBuffer();if(token!==gen)return;buffer=await ctx.decodeAudioData(bytes);bytes=null;if(token!==gen)return;
   if(buffer.numberOfChannels<1||buffer.numberOfChannels>2||buffer.duration>601||buffer.sampleRate<8000||buffer.sampleRate>192000)throw Error('Choose a mono/stereo supported track under 10 minutes.');
   duration=Math.min(duration,buffer.duration-start);if(duration<8)throw Error('Choose a longer segment.');
   let samples=resampleMono(Array.from({length:buffer.numberOfChannels},(_,i)=>buffer.getChannelData(i)),buffer.sampleRate,start,duration,11025);buffer=null;if(token!==gen||identity()!==id)return;
   status('audioStatus','Measuring beat and tonal evidence locally…');let own=new Worker(new URL('./audio-worker.mjs?v=tempo-noise-guard-20270101',import.meta.url),{type:'module'});worker=own;
   let result=await new Promise((ok,no)=>{workerReject=no;timer=setTimeout(()=>no(Error('Local analysis timed out; try a shorter segment.')),60000);own.onmessage=e=>{if(e.data?.ok)ok(e.data.result);else no(Error(e.data?.message||'Analysis unavailable'))};own.onerror=()=>no(Error('Local audio worker unavailable'));own.postMessage({pcm:samples.buffer,sampleRate:11025},[samples.buffer])});
   if(token!==gen||identity()!==id||!consent())return;status('audioStatus','Analysis complete. Review confidence and half/double-time candidates; no cue points inferred.');resultCard(result,start,token,apply);
  }catch(e){if(token===gen)status('audioStatus','Unable to analyze this segment: '+(e?.message?.length<160?e.message:'Try a shorter WAV or enter values manually.'))}
  finally{if(timer)clearTimeout(timer);if(token===gen){if(worker){worker.terminate();worker=null}workerReject=null;ready()}buffer=null}
 });
 return {invalidate:stale,clear};
}

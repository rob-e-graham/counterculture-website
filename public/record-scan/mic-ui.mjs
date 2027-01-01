import {resampleMono} from './audio-analysis.mjs?v=tempo-noise-guard-20270101';
const $=id=>document.getElementById(id);
const status=t=>{$('micStatus').textContent=t};
// Some engines expose no Permissions Policy API; actual browser permission is always requested explicitly.
function capability(){try{const p=document.permissionsPolicy||document.featurePolicy;if(p?.allowsFeature&&p.allowsFeature('microphone')===false)return false;return window.isSecureContext&&window===window.top&&!!navigator.mediaDevices?.getUserMedia&&!!(window.AudioContext||window.webkitAudioContext)&&typeof AudioWorkletNode!=='undefined'}catch{return false}}
// Only the exact first-party Record Scan documents may invoke getUserMedia.
// The canonical GitHub Pages origin currently supplies no Permissions-Policy; browser user consent still applies.
// Cloudflare and loopback fixtures must prove the exact narrower response policy before enabling the button.
const documentPaths=new Set(['/record-scan','/record-scan/','/record-scan/index.html']);
function originMode(){const {protocol,hostname,pathname,port}=location;if(!documentPaths.has(pathname))return 'denied';if(protocol==='https:'&&!port&&hostname==='counterculture.vip')return 'canonical';if(protocol==='https:'&&!port&&['shop.counterculture.vip','counterculture-website.pages.dev'].includes(hostname))return 'policy';if(protocol==='http:'&&['127.0.0.1','localhost'].includes(hostname))return 'policy';return 'denied'}
async function exactPolicy(){try{let u=new URL(location.pathname,location.origin);let r=await fetch(u.href,{method:'HEAD',credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer'});return r.ok&&r.url===u.href&&(r.headers.get('Permissions-Policy')||'').replace(/\s/g,'').toLowerCase()==='camera=(),microphone=(self),geolocation=()'}catch{return false}}
function reportError(e){
 if(e?.name==='NotAllowedError'||e?.name==='SecurityError')return 'Microphone permission denied or blocked by this page. You can allow it in browser settings, or analyze a local file instead.';
 if(e?.name==='NotFoundError'||e?.name==='NotReadableError')return 'Microphone not available. Check the device or use local file analysis.';
 return typeof e?.message==='string'&&e.message.length<170?e.message:'Microphone sample unavailable. Try local file analysis.';
}
function stopTracks(stream){if(stream)for(const t of stream.getTracks()){try{t.stop()}catch{}}}
export function setupMic({apply,identity,beforeCapture}){
 let serial=0,active=null,identityToken=identity(),mode=originMode(),checking=mode==='policy'&&capability(),available=mode==='canonical'&&capability();
 const btn=$('micStart'),cancelBtn=$('micCancel'),consent=$('micConsent'),resultBox=$('micResults'),duration=$('micDuration'),indicator=$('micIndicator'),progress=$('micProgress'),elapsed=$('micElapsed');
 function controls(){const busy=!!active;btn.disabled=busy||!available||!consent.checked;cancelBtn.disabled=!busy;duration.disabled=busy;consent.disabled=busy;indicator.hidden=active?.phase!=='recording';progress.hidden=active?.phase!=='recording';elapsed.hidden=active?.phase!=='recording'}
 function resetVisual(){indicator.hidden=true;progress.hidden=true;elapsed.hidden=true;progress.value=0;elapsed.textContent='0 s'}
 function clearTimer(s){if(s.timer!==null){clearTimeout(s.timer);s.timer=null}}
 function release(s){
   clearTimer(s); // Stop device immediately; closing context can resolve asynchronously.
   if(s.node){try{s.node.port.onmessage=null;s.node.disconnect();s.node.port.close()}catch{}s.node=null}
   if(s.source){try{s.source.disconnect()}catch{}s.source=null}
   if(s.gain){try{s.gain.disconnect()}catch{}s.gain=null}
   stopTracks(s.stream);s.stream=null;
   let done=Promise.resolve();
   if(s.ctx){let c=s.ctx;s.ctx=null;try{c.onstatechange=null;done=c.state==='closed'?Promise.resolve():c.close().catch(()=>{})}catch{}}
   return done;
 }
 function discard(s){if(s.chunks){for(const x of s.chunks)try{x.fill(0)}catch{}s.chunks=[]}s.frames=0;if(s.worker){s.worker.terminate();s.worker=null}if(s.reject){let r=s.reject;s.reject=null;r(Error('Cancelled'))}}
 function cancel(message='Microphone stopped. Sample discarded.'){
   let s=active;serial++;active=null;
   if(s){release(s);discard(s)}
   resultBox.replaceChildren();resetVisual();controls();status(message);
 }
 function readyMessage(){if(checking)status('Checking this Record Scan page’s microphone policy…');else if(!available)status('Microphone capture is unavailable in this browser or blocked by page policy. Use the local audio file method below.');else status('Microphone is off. Select 15 or 30 seconds and tap Listen when the vinyl is playing.')}
 function showResult(result,s){
   let box=document.createElement('div');box.className='analysisResult';
   let title=document.createElement('h3');title.textContent='Microphone estimate · '+result.duration.toFixed(1)+' seconds';box.append(title);
   let p=document.createElement('p');p.textContent=result.tempo.bpm===null?'BPM: Unknown. '+result.tempo.reason:'BPM: '+result.tempo.bpm+' · '+result.tempo.level+' evidence. '+result.tempo.reason;box.append(p);
   let q=document.createElement('p');q.textContent=result.harmony.key===null?'Key: Unknown. '+result.harmony.reason:'Key: '+result.harmony.name+' / '+result.harmony.key+' · '+result.harmony.level+' evidence. '+result.harmony.reason;box.append(q);
   function select(label,values){let l=document.createElement('label');l.textContent=label;let sel=document.createElement('select');let o=document.createElement('option');o.value='';o.textContent='Leave unknown';sel.append(o);for(let [value,text]of values){let e=document.createElement('option');e.value=String(value);e.textContent=text;sel.append(e)}l.append(sel);box.append(l);return sel}
   let tempoRows=[],keyRows=[];if(result.tempo.bpm!==null){tempoRows.push([result.tempo.bpm,result.tempo.bpm+' BPM measured candidate']);for(let a of result.tempo.alternatives||[])tempoRows.push([a,a+' BPM · half/double option'])}
   if(result.harmony.key){keyRows.push([result.harmony.key,result.harmony.key+' · '+result.harmony.name+' (estimated)']);for(let a of result.harmony.alternatives||[])if(!keyRows.some(x=>x[0]===a.key))keyRows.push([a.key,a.key+' · '+a.name+' (uncertain alternative)'])}
   let t=select('Review tempo',tempoRows),k=select('Review key',keyRows);if(result.tempo.bpm!==null)t.value=String(result.tempo.bpm);if(result.harmony.key)k.value=result.harmony.key;
   let use=document.createElement('button');use.type='button';use.className='primary';use.textContent='Apply reviewed microphone estimates';use.disabled=!tempoRows.length&&!keyRows.length;use.addEventListener('click',()=>{if(s.token!==serial||identity()!==s.identity||!consent.checked){status('Record or consent changed. Listen again before using an estimate.');return}if(!t.value&&!k.value){status('Choose at least one estimate or leave both unknown.');return}apply(t.value,k.value,'Local microphone '+result.duration.toFixed(1)+'s; reviewed BPM/key candidates');status('Applied reviewed estimates. Mic is off. Review the record then save only metadata.');});box.append(use);resultBox.replaceChildren(box)
 }
 function fail(s,e){if(active!==s)return;cancel(reportError(e)+' Sample discarded.')}
 async function finish(s){
   if(active!==s||s.phase!=='recording')return;
   if(s.frames!==s.target){fail(s,Error('Incomplete microphone sample.'));return}
   s.phase='analyzing';controls();resetVisual();status('Microphone off. Analyzing the temporary sample on this device…');let rate=s.rate;
   // Device stop and connection release happen before analysis.
   const close=release(s);await close;if(active!==s||serial!==s.token)return;
   let raw=new Float32Array(s.frames),i=0;for(let c of s.chunks){raw.set(c,i);i+=c.length;c.fill(0)}s.chunks=[];
   try{
     let pcm=resampleMono([raw],rate,0,s.seconds,11025);raw.fill(0);raw=null;
     let w=new Worker(new URL('./mic-analysis-worker.mjs?v=tempo-noise-guard-20270101',import.meta.url),{type:'module'});s.worker=w;
     let result=await new Promise((ok,no)=>{s.reject=no;s.timer=setTimeout(()=>no(Error('Microphone analysis timed out; try a shorter sample.')),60000);w.onmessage=e=>e.data?.ok?ok(e.data.result):no(Error(e.data?.message||'Microphone analysis unavailable'));w.onerror=()=>no(Error('Local analysis worker unavailable'));w.postMessage({pcm:pcm.buffer,sampleRate:11025},[pcm.buffer])});
     if(active!==s||serial!==s.token||identity()!==s.identity)return;
     clearTimer(s);s.worker.terminate();s.worker=null;s.reject=null;s.frames=0;active=null;controls();showResult(result,s);status(result.tempo.bpm===null&&result.harmony.key===null?'Microphone off. Sample discarded. Not enough consistent evidence; retry near a clear section of the vinyl.':'Microphone off. Sample discarded. Compare the BPM/key candidates and apply only what you trust.');
   }catch(e){if(raw)raw.fill(0);if(active===s)fail(s,e)}
 }
 async function start(){
   if(active||!available||originMode()=== 'denied'||!capability()||!consent.checked||document.visibilityState==='hidden')return;
   const seconds=Number(duration.value);if(![15,30].includes(seconds))return;
   serial++;resultBox.replaceChildren();beforeCapture?.();let s={token:serial,identity:identity(),seconds,phase:'permission',ctx:null,stream:null,source:null,node:null,gain:null,worker:null,chunks:[],frames:0,target:0,rate:0,timer:null,reject:null,lastSeconds:-1};active=s;identityToken=s.identity;controls();status('Waiting for microphone permission. No recording has started. Tap Allow in your browser or cancel.');
   try{
     const AC=window.AudioContext||window.webkitAudioContext;s.ctx=new AC({latencyHint:'interactive'});if(!s.ctx.audioWorklet)throw Error('This browser lacks local AudioWorklet capture. Use a local audio file.');
     // Resume within the original tap, before any asynchronous permission request resolves.
     const resume=s.ctx.resume().catch(e=>{throw e});resume.catch(()=>{});
     s.timer=setTimeout(()=>{if(active===s)cancel('Microphone permission or setup timed out. Sample discarded.')},30000);
     let stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:{ideal:1},echoCancellation:false,noiseSuppression:false,autoGainControl:false},video:false});
     if(active!==s||serial!==s.token){stopTracks(stream);return}
     s.stream=stream;
     if(stream.getAudioTracks().length!==1)throw Error('Expected a single local microphone track.');
     for(let track of stream.getAudioTracks()){track.addEventListener('ended',()=>{if(active===s)cancel('Microphone disconnected. Sample discarded.')},{once:true});track.addEventListener('mute',()=>{if(active===s)cancel('Microphone was interrupted. Sample discarded.')},{once:true})}
     status('Permission granted. Starting local capture…');
     await resume;if(active!==s)return;await s.ctx.audioWorklet.addModule(new URL('./mic-capture-worklet.js',import.meta.url).href);
     if(active!==s||document.visibilityState==='hidden')return cancel('Page left or backgrounded. Microphone stopped; sample discarded.');
     s.rate=s.ctx.sampleRate;if(!Number.isFinite(s.rate)||s.rate<8000||s.rate>192000)throw Error('Unsupported microphone sample rate.');
     s.target=Math.round(s.rate*seconds);s.source=s.ctx.createMediaStreamSource(stream);s.node=new AudioWorkletNode(s.ctx,'cc-record-mic-capture',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1],processorOptions:{frames:s.target}});s.gain=s.ctx.createGain();s.gain.gain.value=0;
     s.node.port.onmessage=e=>{
       if(active!==s||s.phase!=='recording')return;
       const m=e.data;
       if(m?.kind==='pcm'&&m.pcm instanceof ArrayBuffer){let pcm=new Float32Array(m.pcm);if(!pcm.length||pcm.length>2048||s.frames+pcm.length>s.target){fail(s,Error('Microphone frame limit exceeded.'));return}s.chunks.push(pcm);s.frames+=pcm.length;progress.value=s.frames/s.target*100;let sec=Math.floor(s.frames/s.rate);if(sec!==s.lastSeconds){s.lastSeconds=sec;elapsed.textContent=sec+' / '+seconds+' s'}}
       else if(m?.kind==='done'){if(m.frames!==s.target)fail(s,Error('Incomplete microphone sample.'));else finish(s)}
     };
     s.ctx.onstatechange=()=>{if(active===s&&s.phase==='recording'&&s.ctx?.state!=='running')cancel('Audio context interrupted. Microphone stopped; sample discarded.')};
     clearTimer(s);s.phase='recording';controls();indicator.hidden=false;progress.hidden=false;elapsed.hidden=false;elapsed.textContent='0 / '+seconds+' s';status('RECORDING LOCALLY · Keep the vinyl playing. Tap Cancel to stop now.');s.timer=setTimeout(()=>{if(active===s)cancel('Capture timed out. Microphone stopped and sample discarded.')},(seconds+6)*1000);
     // Output is silence in both processor and gain node, not microphone monitoring.
     s.source.connect(s.node);s.node.connect(s.gain);s.gain.connect(s.ctx.destination);
   }catch(e){if(active===s)fail(s,e);else if(s.stream)stopTracks(s.stream)}
 }
 consent.addEventListener('change',()=>{if(!consent.checked){if(active)cancel('Consent withdrawn. Microphone stopped.');else{serial++;resultBox.replaceChildren();status('Permission not confirmed. Microphone remains off.')}}controls()});
 duration.addEventListener('change',()=>{serial++;resultBox.replaceChildren();readyMessage()});
 btn.addEventListener('click',start);cancelBtn.addEventListener('click',()=>cancel());
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&active)cancel('Tab backgrounded. Microphone stopped; sample discarded.')});
 window.addEventListener('pagehide',()=>{if(active)cancel('Page left. Microphone stopped; sample discarded.')});
 document.addEventListener('freeze',()=>{if(active)cancel('Page frozen. Microphone stopped; sample discarded.')});
 $('audioAnalyze')?.addEventListener('click',()=>{if(active)cancel('Switched to local file analysis. Microphone stopped.');},{capture:true});
 $('audioFile')?.addEventListener('change',()=>{if(active)cancel('Switched to local file analysis. Microphone stopped.');},{capture:true});
 readyMessage();controls();
 if(checking)exactPolicy().then(ok=>{checking=false;available=ok&&capability();readyMessage();controls()});
 return {invalidate(){let id=identity();if(id!==identityToken){identityToken=id;cancel('Record changed. Confirm the recording and listen again.');consent.checked=false;controls()}},clear(){cancel();consent.checked=false;identityToken=identity();controls()}};
}

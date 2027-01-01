// Conservative front end for noisy room microphone PCM. Reuses existing local analyzer.
// Two separate halves must agree before suggesting a microphone-measured value.
import {analyzeAudio,tempoEstimate,keyEstimate} from './audio-analysis.mjs?v=tempo-noise-guard-20270101';
const sameTempo=(a,b)=>typeof a==='number'&&typeof b==='number'&&[b,b*2,b/2].some(x=>Math.abs(a-x)<=Math.max(1.4,a*.025));
export function analyzeMicSample(x,sr){
 if(!(x instanceof Float32Array)||!Number.isFinite(sr)||sr<8000||sr>48000||x.length<sr*14.9||x.length>sr*30.1)throw Error('Choose a complete 15–30 second microphone sample.');
 const clipCount=x.reduce((n,v)=>n+(Math.abs(v)>=.97?1:0),0);
 if(clipCount/x.length>.012)return {duration:x.length/sr,tempo:{bpm:null,level:'unknown',alternatives:[],reason:'Input clipped. Lower the speaker volume or move the microphone farther away.'},harmony:{key:null,level:'unknown',alternatives:[],reason:'Clipped sample; key not suggested.'}};
 let whole=analyzeAudio(x,sr),middle=Math.floor(x.length/2),a=x.subarray(0,middle),b=x.subarray(middle),t1=tempoEstimate(a,sr),t2=tempoEstimate(b,sr),k1=keyEstimate(a,sr),k2=keyEstimate(b,sr);
 const t=whole.tempo,k=whole.harmony;
 if(t.bpm===null||t.score<.70||!sameTempo(t.bpm,t1.bpm)||!sameTempo(t.bpm,t2.bpm)||(t1.score??0)<.58||(t2.score??0)<.58){whole.tempo={bpm:null,level:'unknown',alternatives:[],reason:'Rhythm was not clear and consistent across the sample. Try a louder beat section, quieter room or local file.'}}else whole.tempo={...t,reason:'Both halves support the pulse, but half/double-time remains possible.'}
 if(!k.key||k1.key!==k.key||k2.key!==k.key||(k.score??0)<.55){whole.harmony={key:null,level:'unknown',alternatives:[],reason:'Tonal evidence was not consistent in both halves. Try a longer melodic section or local file.'}}else whole.harmony={...k,reason:'Both halves agree on the tonal estimate; review before saving.'}
 return whole;
}

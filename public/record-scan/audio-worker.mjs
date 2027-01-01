import {analyzeAudio} from './audio-analysis.mjs?v=tempo-noise-guard-20270101';
self.addEventListener('message',e=>{try{let {pcm,sampleRate}=e.data;if(!(pcm instanceof ArrayBuffer))throw Error('Invalid local PCM');let result=analyzeAudio(new Float32Array(pcm),sampleRate);self.postMessage({ok:true,result});}catch(e){self.postMessage({ok:false,message:e?.message||'Local analysis unavailable'});}});

import {analyzeMicSample} from './mic-analysis.mjs';
self.addEventListener('message',e=>{try{const {pcm,sampleRate}=e.data;if(!(pcm instanceof ArrayBuffer))throw Error('Invalid local PCM');const result=analyzeMicSample(new Float32Array(pcm),sampleRate);self.postMessage({ok:true,result});}catch(e){self.postMessage({ok:false,message:e?.message||'Microphone analysis unavailable'});}});

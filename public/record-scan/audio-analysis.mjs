// Pure, bounded DSP for a user-selected local audio segment only.
// Tempo envelope/correlation and Krumhansl profiles port the approach in Megamix/megamix/analysis.py.
// No audio playback, download, upload, recording, or reconstruction.
const MAJ=[6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88];
const MIN=[6.33,2.68,3.52,5.38,2.60,3.53,2.54,4.75,3.98,2.69,3.34,3.17];
const MAJC=['8B','3B','10B','5B','12B','7B','2B','9B','4B','11B','6B','1B'],MINC=['5A','12A','7A','2A','9A','4A','11A','6A','1A','8A','3A','10A'];
const NAMES=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
const finite=x=>Number.isFinite(x), clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), round=(x,n=2)=>Number(x.toFixed(n));
function fft(real,imag){
 const n=real.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){[real[i],real[j]]=[real[j],real[i]];[imag[i],imag[j]]=[imag[j],imag[i]]}}
 for(let len=2;len<=n;len<<=1){let ang=-2*Math.PI/len,wr=Math.cos(ang),wi=Math.sin(ang),h=len>>1;for(let i=0;i<n;i+=len){let ar=1,ai=0;for(let j=0;j<h;j++){let a=i+j,b=a+h,x=real[b]*ar-imag[b]*ai,y=real[b]*ai+imag[b]*ar;real[b]=real[a]-x;imag[b]=imag[a]-y;real[a]+=x;imag[a]+=y;let q=ar*wr-ai*wi;ai=ar*wi+ai*wr;ar=q}}}
}
function corr(a,b){let x=0,y=0;for(let i=0;i<a.length;i++){x+=a[i];y+=b[i]}x/=a.length;y/=b.length;let p=0,q=0,r=0;for(let i=0;i<a.length;i++){let m=a[i]-x,n=b[i]-y;p+=m*n;q+=m*m;r+=n*n}return q*r>1e-15?p/Math.sqrt(q*r):0}
export function resampleMono(channels,sr,start,duration,target=11025){
 if(!Array.isArray(channels)||channels.length<1||channels.length>8||!finite(sr)||sr<8000||sr>192000||!finite(start)||start<0||!finite(duration)||duration<=0||duration>90||!finite(target)||target<8000||target>48000)throw Error('Unsupported audio segment');
 const length=Math.min(...channels.map(x=>x.length)), first=Math.floor(start*sr),finish=Math.min(length,Math.floor((start+duration)*sr));if(finish-first<sr*8)throw Error('Choose at least 8 seconds of audio.');
 const n=Math.floor((finish-first)*target/sr),out=new Float32Array(n),step=sr/target;
 for(let j=0;j<n;j++){let a=first+j*step,b=Math.min(finish,a+step),sum=0,w=0;for(let k=Math.floor(a);k<Math.ceil(b);k++){if(k>=finish)break;let weight=Math.max(0,Math.min(b,k+1)-Math.max(a,k));if(!weight)continue;let v=0;for(let c of channels)v+=c[k]||0;sum+=v/channels.length*weight;w+=weight}out[j]=w?sum/w:0}
 return out;
}
export function tempoEstimate(x,sr){
 const hop=Math.round(sr/100),fps=sr/hop,n=Math.floor(x.length/hop),lo=new Float64Array(n),hi=new Float64Array(n);let lp=0,a=1-Math.exp(-2*Math.PI*150/sr),prev=0;
 for(let j=0;j<n;j++){let le=0,he=0;for(let k=0;k<hop;k++){let s=x[j*hop+k];lp+=a*(s-lp);le+=lp*lp;let d=s-prev;prev=s;he+=d*d}lo[j]=Math.sqrt(le/hop);hi[j]=Math.sqrt(he/hop)}
 const onset=new Float64Array(n);for(let j=3;j<n;j++){let dl=Math.max(0,Math.log(1+lo[j]*40)-Math.log(1+lo[j-3]*40)),dh=Math.max(0,Math.log(1+hi[j]*120)-Math.log(1+hi[j-3]*120));onset[j]=dl+.6*dh}
 const env=new Float64Array(n);for(let i=2;i<n-2;i++)env[i]=(onset[i-2]+2*onset[i-1]+3*onset[i]+2*onset[i+1]+onset[i+2])/9;
 let peak=0,avg=0;for(const v of env){peak=Math.max(peak,v);avg+=v}avg/=n;
 if(peak<.015||peak<avg*2)return {bpm:null,level:'unknown',score:0,alternatives:[],reason:'No reliable rhythmic transients.'};
 // Count distinct onset peaks rather than adjacent frames.
 let count=0,last=-100;for(let i=2;i<n-2;i++)if(env[i]>=env[i-1]&&env[i]>env[i+1]&&env[i]>Math.max(avg*2.2,peak*.15)&&i-last>fps*.09){count++;last=i}
 if(count<8)return {bpm:null,level:'unknown',score:0,alternatives:[],reason:'Too few clear beat transients.'};
 function score(lag){let n0=Math.floor(lag),f=lag-n0,dot=0,aa=0,bb=0;for(let i=n0+1;i<n;i++){let p=Math.max(0,env[i]-avg*.5),k=i-n0,q=Math.max(0,env[k]*(1-f)+env[k-1]*f-avg*.5);dot+=p*q;aa+=p*p;bb+=q*q}return aa*bb>1e-12?dot/Math.sqrt(aa*bb):0}
 // Mean-centred correlation is an independent rhythm gate: positive random onset noise otherwise shares a DC floor.
 function periodicity(lag){let n0=Math.floor(lag),f=lag-n0,dot=0,aa=0,bb=0,sa=0,sb=0,m=0;for(let i=n0+1;i<n;i++){let p=env[i],k=i-n0,q=env[k]*(1-f)+env[k-1]*f;dot+=p*q;aa+=p*p;bb+=q*q;sa+=p;sb+=q;m++}let a=aa-sa*sa/m,b=bb-sb*sb/m;return a*b>1e-12?(dot-sa*sb/m)/Math.sqrt(a*b):0}
 let minimum=60*fps/220,maximum=60*fps/50,raw=[];for(let l=minimum;l<=maximum;l+=.25)raw.push({lag:l,score:score(l)});
 let peaks=[];for(let i=1;i<raw.length-1;i++)if(raw[i].score>=raw[i-1].score&&raw[i].score>raw[i+1].score)peaks.push(raw[i]);
 peaks.sort((a,b)=>b.score-a.score);if(!peaks.length||peaks[0].score<.35)return {bpm:null,level:'unknown',score:round(peaks[0]?.score||0),alternatives:[],reason:'Beat pattern is ambiguous; enter tempo manually.'};
 // Prefer the fastest equally-supported pulse rather than the half-time duplicate.
 let max=peaks[0].score,near=peaks.filter(p=>p.score>=max*.90&&p.score>=.43).sort((a,b)=>a.lag-b.lag),chosen=near[0]||peaks[0];
 let repeat=periodicity(chosen.lag);if(repeat<.28)return {bpm:null,level:'unknown',score:round(chosen.score),periodicity:round(repeat),alternatives:[],reason:'Onset variations do not repeat reliably; noise or irregular rhythm cannot establish tempo.'};
 let tempo=round(60*fps/chosen.lag,1),alternatives=[tempo/2,tempo*2].filter(v=>v>=30&&v<=300).map(v=>round(v,1));
 let unrelated=peaks.find(p=>Math.min(Math.abs(p.lag/chosen.lag-1),Math.abs(p.lag/chosen.lag-2),Math.abs(p.lag/chosen.lag-.5),Math.abs(p.lag/chosen.lag-3))>.08)?.score||0;
 let level=chosen.score>=.70&&chosen.score-unrelated>=.12&&repeat>=.55?'strong':chosen.score>=.48&&repeat>=.38?'moderate':'uncertain';
 return {bpm:tempo,level,score:round(chosen.score),periodicity:round(repeat),alternatives,reason:'Half/double-time alternatives remain plausible; compare with the recording.'};
}
export function keyEstimate(x,sr){
 const N=8192,hop=N>>2,real=new Float64Array(N),imag=new Float64Array(N),window=Float64Array.from({length:N},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/(N-1))),bins=N/2;
 const ch=new Float64Array(12);let used=0,totalFrames=0;
 const k0=Math.ceil(140*N/sr),k1=Math.min(bins-2,Math.floor(2500*N/sr));
 for(let offset=0;offset+N<=x.length;offset+=hop){
  totalFrames++;let energy=0;for(let i=0;i<N;i++){real[i]=x[offset+i]*window[i];imag[i]=0;energy+=real[i]*real[i]}
  if(energy/N<1e-8)continue;fft(real,imag);
  const mags=new Float64Array(k1+2);let power=0,max=0;for(let k=k0-1;k<=k1+1;k++){mags[k]=Math.hypot(real[k],imag[k]);if(k>=k0&&k<=k1){power+=mags[k]**2;max=Math.max(max,mags[k])}}
  if(max===0||max*max<.035*power)continue;
  let peaks=[];for(let k=k0;k<=k1;k++){let a=mags[k];if(a>=max*.045&&a>mags[k-1]&&a>=mags[k+1])peaks.push({k,a})}peaks.sort((a,b)=>b.a-a.a);peaks=peaks.slice(0,15);let p=new Float64Array(12),sum=0;
  for(let {k,a}of peaks){let l=Math.log(Math.max(mags[k-1],1e-12)),m=Math.log(Math.max(a,1e-12)),r=Math.log(Math.max(mags[k+1],1e-12)),den=l-2*m+r,delta=Math.abs(den)>1e-9?clamp(.5*(l-r)/den,-.5,.5):0;let hz=(k+delta)*sr/N,note=69+12*Math.log2(hz/440),nearest=Math.round(note),distance=Math.abs(note-nearest);if(distance>.40)continue;let pc=((nearest%12)+12)%12,weight=Math.sqrt(a/max)*(1-distance*1.3)*Math.pow(Math.max(1,hz/180),-.2);p[pc]+=weight;sum+=weight}
  if(sum<.2)continue;used++;for(let i=0;i<12;i++)ch[i]+=p[i]/sum;
 }
 if(used<6||used/Math.max(1,totalFrames)<.15)return {key:null,level:'unknown',alternatives:[],reason:'No sufficiently tonal or sustained signal.'};
 let max=Math.max(...ch),distinct=Array.from(ch).filter(v=>v>max*.12).length;
 if(distinct<4)return {key:null,level:'unknown',alternatives:[],reason:'Too few distinct pitch classes to infer a musical key; a single note or chord is not a key.'};
 let choices=[];for(let mode of ['major','minor'])for(let root=0;root<12;root++){let base=mode==='major'?MAJ:MIN,profile=Array.from({length:12},(_,i)=>base[(i-root+12)%12]);choices.push({key:(mode==='major'?MAJC:MINC)[root],name:NAMES[root]+' '+mode,score:corr(ch,profile)})}choices.sort((a,b)=>b.score-a.score);
 let best=choices[0],margin=best.score-choices[1].score,alternatives=choices.slice(1,4).map(c=>({...c,score:round(c.score)}));
 if(best.score<.55||margin<.07)return {key:null,level:'uncertain',score:round(best.score),margin:round(margin),alternatives:choices.slice(0,3).map(c=>({...c,score:round(c.score)})),reason:'Several plausible keys; review manually.'};
 return {key:best.key,name:best.name,level:best.score>=.70&&margin>=.12?'strong':'moderate',score:round(best.score),margin:round(margin),alternatives,reason:'Harmonic profile is an estimate, not an exact key or vinyl speed.'};
}
export function analyzeAudio(x,sr){
 if(!(x instanceof Float32Array)||!finite(sr)||sr<8000||sr>48000||x.length<sr*8||x.length>sr*90+1)throw Error('Choose 8–90 seconds of a supported local audio file.');
 let sum=0,p=0;for(const s of x){if(!finite(s))throw Error('Invalid audio samples');sum+=s*s;p=Math.max(p,Math.abs(s))}
 if(p<.001||Math.sqrt(sum/x.length)<.0005)return {duration:round(x.length/sr),tempo:{bpm:null,level:'unknown',alternatives:[],reason:'Silent or near-silent segment.'},harmony:{key:null,level:'unknown',alternatives:[],reason:'Silent or near-silent segment.'}};
 return {duration:round(x.length/sr),tempo:tempoEstimate(x,sr),harmony:keyEstimate(x,sr)};
}

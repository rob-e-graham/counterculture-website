// Generic authorized public-source adapter. No catalogue recordings are embedded here.
const kinds=new Set(['audio','hls','mixcloud','soundcloud','youtube']);
const labels={audio:'Direct audio',hls:'HLS stream',mixcloud:'Mixcloud',soundcloud:'SoundCloud',youtube:'YouTube video'};
const isHost=(host,domain)=>host===domain||host.endsWith('.'+domain);
const publicUrl=raw=>{try{const u=new URL(String(raw).trim());if(u.protocol!=='https:'||u.username||u.password||u.port||u.hash||!/^([a-z0-9-]+\.)+[a-z]{2,}$/i.test(u.hostname)||/\.(local|localhost|internal|test|invalid|onion|lan|home)$/i.test(u.hostname)||u.hostname==='localhost')return null;return u}catch{return null}};
export function detectAuthorizedKind(url){
 const u=publicUrl(url);if(!u)return null;const host=u.hostname.toLowerCase();
 if(['www.mixcloud.com','mixcloud.com'].includes(host))return 'mixcloud';
 if(['www.soundcloud.com','soundcloud.com'].includes(host))return 'soundcloud';
 if(['www.youtube.com','youtube.com','m.youtube.com','youtu.be'].includes(host))return 'youtube';
 return /\.m3u8$/i.test(u.pathname)?'hls':'audio';
}
export function parseAuthorizedSource({kind,url,title,confirmed}){
 if(!confirmed)return {error:'Confirm that you own or have permission to play this exact source here.'};
 if(kind==='auto')kind=detectAuthorizedKind(url);if(!kind)return {error:'Enter a public HTTPS source without credentials or fragments.'};if(!kinds.has(kind))return {error:'Choose a supported source type.'};const u=publicUrl(url);if(!u)return {error:'Enter a public HTTPS source without credentials or fragments.'};const host=u.hostname.toLowerCase();const name=String(title||'').trim().slice(0,90)||labels[kind]+' source';
 if(kind==='mixcloud'){if(!['www.mixcloud.com','mixcloud.com'].includes(host)||u.search||!/^\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/?$/.test(u.pathname))return {error:'Use an exact public Mixcloud show URL (not a profile or live channel).'};return {kind,title:name,url:u.href,key:u.pathname.replace(/\/?$/,'/')}}
 if(kind==='soundcloud'){if(!['www.soundcloud.com','soundcloud.com'].includes(host)||u.search||!/^\/[A-Za-z0-9_.-]+\/(?:sets\/)?[A-Za-z0-9_.-]+\/?$/.test(u.pathname))return {error:'Use an exact public SoundCloud track or playlist URL.'};return {kind,title:name,url:u.href}}
 if(kind==='youtube'){let id='';if(['www.youtube.com','youtube.com','m.youtube.com'].includes(host)&&u.pathname==='/watch'&&u.searchParams.getAll('v').length===1&&[...u.searchParams.keys()].every(k=>['v','si','feature','t'].includes(k)))id=u.searchParams.get('v')||'';else if(host==='youtu.be'&&[...u.searchParams.keys()].every(k=>['si','feature','t'].includes(k)))id=u.pathname.slice(1);if(!/^[A-Za-z0-9_-]{11}$/.test(id))return {error:'Use a single public YouTube video URL. The official video and controls stay visible; no audio-only mode.'};return {kind,title:name,url:'https://www.youtube.com/watch?v='+id,id}}
 if(['youtube.com','youtu.be','youtube-nocookie.com','googlevideo.com','soundcloud.com','sndcdn.com','mixcloud.com','mixcloudcdn.com'].some(d=>isHost(host,d)))return {error:'Use the official player type, not a provider media URL.'};
 if([...u.searchParams.keys()].some(k=>/token|key|auth|signature|password|secret|credential|session/i.test(k)))return {error:'Do not enter signed or private credential URLs.'};
 if(kind==='hls'&&!/\.m3u8$/i.test(u.pathname))return {error:'Use a direct authorized HTTPS .m3u8 manifest.'};
 if(kind==='audio'&&/\.(html?|js|css|json|m3u8|mp4|webm|pdf)$/i.test(u.pathname))return {error:'Use a direct audio stream/file URL, not a webpage or video.'};
 return {kind,title:name,url:u.href};
}
export const isOfficialProvider=s=>!!s&&['mixcloud','soundcloud','youtube'].includes(s.kind);
const scriptPromises=new Map();
function loadScript(url,check){
 if(check())return Promise.resolve();
 if(scriptPromises.has(url))return scriptPromises.get(url);
 const p=new Promise((resolve,reject)=>{
  let s=document.createElement('script'),timer=null,end=false;const done=ok=>{if(end)return;end=true;clearInterval(timer);if(!ok)s.remove();ok?resolve():reject(Error('Official player unavailable'))};
  let ticks=0;timer=setInterval(()=>{if(check())done(true);else if(++ticks>=100)done(false)},100);
  s.async=true;s.src=url;s.onerror=()=>done(false);document.head.append(s);
 }).catch(e=>{scriptPromises.delete(url);throw e});scriptPromises.set(url,p);return p;
}
function loadYouTubeApi(){
 const url='https://www.youtube.com/iframe_api';
 if(window.YT?.Player)return Promise.resolve();
 if(scriptPromises.has(url))return scriptPromises.get(url);
 const p=new Promise((resolve,reject)=>{
  const prior=window.onYouTubeIframeAPIReady,script=document.createElement('script');let done=false,timer;
  const finish=ok=>{if(done)return;done=true;clearTimeout(timer);if(window.onYouTubeIframeAPIReady===ready)window.onYouTubeIframeAPIReady=prior;if(!ok)script.remove();ok?resolve():reject(Error('YouTube API unavailable'))};
  const ready=()=>{try{if(typeof prior==='function')prior()}catch{}finish(!!window.YT?.Player)};
  window.onYouTubeIframeAPIReady=ready;timer=setTimeout(()=>finish(!!window.YT?.Player),10000);
  script.async=true;script.src=url;script.onerror=()=>finish(false);document.head.append(script);
 }).catch(e=>{scriptPromises.delete(url);throw e});scriptPromises.set(url,p);return p;
}
const awaitReady=(p,signal)=>new Promise((resolve,reject)=>{let done=false;let timer=setTimeout(()=>finish(false,Error('Player ready timeout')),12000);const abort=()=>finish(false,Error('Stopped'));function finish(ok,x){if(done)return;done=true;clearTimeout(timer);signal.removeEventListener('abort',abort);ok?resolve(x):reject(x)}signal.addEventListener('abort',abort,{once:true});if(signal.aborted)return abort();Promise.resolve(p).then(x=>finish(true,x),e=>finish(false,e));});
const visible=f=>{let r=f.getBoundingClientRect();if(document.hidden||r.width<200||r.height<200)return false;const x=Math.max(0,Math.min(r.right,innerWidth)-Math.max(r.left,0)),y=Math.max(0,Math.min(r.bottom,innerHeight)-Math.max(r.top,0));return x*y>=r.width*r.height*.35};
export async function mountAuthorizedProvider(source,slot,hooks,signal){
 if(!isOfficialProvider(source)||signal.aborted)throw Error('Source held');
 const frame=document.createElement('iframe');frame.title='Official '+labels[source.kind]+' player: '+source.title;frame.allow='autoplay; encrypted-media';frame.referrerPolicy='strict-origin-when-cross-origin';frame.className='authorized-player authorized-'+source.kind;frame.allowFullscreen=source.kind==='youtube';
 const call=(fn,...args)=>{if(!signal.aborted)fn?.(...args)};
 let destroy=()=>{},adapter;
 const cleanup=()=>{try{destroy()}finally{frame.remove()}};
 signal.addEventListener('abort',cleanup,{once:true});
 try{
  if(source.kind==='mixcloud'){
   frame.src='https://player-widget.mixcloud.com/widget/iframe/?mini=1&hide_cover=1&light=0&feed='+encodeURIComponent(source.key);slot.replaceChildren(frame);
   await awaitReady(loadScript('https://widget.mixcloud.com/media/js/widgetApi.js',()=>window.Mixcloud?.PlayerWidget),signal);
   const w=window.Mixcloud.PlayerWidget(frame);await awaitReady(w.ready,signal);
   const on=(event,fn)=>w.events[event]?.on((...a)=>call(fn,...a));on('play',()=>hooks.state('playing'));on('pause',()=>hooks.state('paused'));on('buffering',()=>hooks.state('buffering'));on('ended',()=>hooks.state('ended'));on('error',()=>hooks.state('error'));on('progress',(p,d)=>hooks.progress(Number(p)||0,Number(d)||0));
   adapter={play:()=>w.play(),pause:()=>w.pause(),seek:async n=>(await w.seek(n))!==false};
  }else if(source.kind==='soundcloud'){
   frame.src='https://w.soundcloud.com/player/?url='+encodeURIComponent(source.url)+'&auto_play=false';slot.replaceChildren(frame);
   await awaitReady(loadScript('https://w.soundcloud.com/player/api.js',()=>window.SC?.Widget),signal);
   const w=window.SC.Widget(frame),E=window.SC.Widget.Events;let bound=[];const bind=(e,fn)=>{w.bind(e,(...a)=>call(fn,...a));bound.push(e)};
   destroy=()=>{for(const e of bound)try{w.unbind(e)}catch{}};
   await awaitReady(new Promise((res,rej)=>{bind(E.READY,res);bind(E.ERROR,()=>rej(Error('SoundCloud provider unavailable')))}),signal);
   let duration=0;w.getDuration(d=>duration=Math.max(0,Number(d)||0)/1000);
   bind(E.PLAY,()=>{w.getDuration(d=>duration=Math.max(0,Number(d)||0)/1000);hooks.state('playing')});bind(E.PAUSE,()=>hooks.state('paused'));bind(E.FINISH,()=>hooks.state('ended'));bind(E.ERROR,()=>hooks.state('error'));bind(E.PLAY_PROGRESS,e=>hooks.progress((Number(e?.currentPosition)||0)/1000,duration));
   adapter={play:async()=>w.play(),pause:async()=>w.pause(),seek:async n=>{w.seekTo(n*1000);return true}};
  }else{
   const p=new URLSearchParams({enablejsapi:'1',autoplay:'0',controls:'1',playsinline:'1',origin:location.origin});frame.src='https://www.youtube-nocookie.com/embed/'+source.id+'?'+p;slot.replaceChildren(frame);if(!visible(frame))frame.scrollIntoView({block:'center',behavior:'instant'});
   await awaitReady(loadYouTubeApi(),signal);let player,progressTimer=null,observer=null,actuallyPlaying=false;
   const pauseInvisible=()=>{if(actuallyPlaying&&!visible(frame)){actuallyPlaying=false;try{player?.pauseVideo()}catch{}call(hooks.state,'paused-visible')}};
   const onVisibility=()=>pauseInvisible();document.addEventListener('visibilitychange',onVisibility);
   destroy=()=>{clearInterval(progressTimer);observer?.disconnect();document.removeEventListener('visibilitychange',onVisibility);try{player?.destroy()}catch{}};
   await awaitReady(new Promise((res,rej)=>{player=new window.YT.Player(frame,{events:{onReady:res,onError:()=>{rej(Error('YouTube unavailable'));call(hooks.state,'error')},onStateChange:e=>{if(signal.aborted)return;let v=e.data;actuallyPlaying=v===1;if(v===1){if(!visible(frame))return pauseInvisible();hooks.state('playing')}else if(v===2)hooks.state('paused');else if(v===3)hooks.state('buffering');else if(v===0)hooks.state('ended')}}})}),signal);
   progressTimer=setInterval(()=>{if(!signal.aborted){pauseInvisible();try{hooks.progress(player.getCurrentTime(),player.getDuration())}catch{}}},500);
   if(typeof IntersectionObserver==='function'){observer=new IntersectionObserver(pauseInvisible,{threshold:[.35,.5]});observer.observe(frame)}
   adapter={play:async()=>{if(!visible(frame)){frame.scrollIntoView({block:'center',behavior:'instant'});throw Error('Keep the official video visible and press Play again.')}player.playVideo()},pause:async()=>player.pauseVideo(),seek:async n=>{player.seekTo(n,true);return true}};
  }
  if(signal.aborted)throw Error('Stopped');return adapter;
 }catch(e){cleanup();throw e}
}

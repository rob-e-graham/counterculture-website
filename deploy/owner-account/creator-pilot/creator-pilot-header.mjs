// Static page integration fragment. Host-local and safe when gate disabled. No credentials or data in localStorage.
const shop='https://shop.counterculture.vip',route='/api/creator-pilot/',doc=document;
const mount=doc.querySelector('[data-cc-account-header]');
if(mount){
 const make=(tag,text,attrs={})=>{const n=doc.createElement(tag);n.textContent=text;for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n};
 const link=(name,url)=>make('a',name,{href:url});
 let serial=0,loggedIn=false;
 function guest(){loggedIn=false;mount.replaceChildren(link('Sign in',shop+'/creator-pilot/'))}
 guest();
 async function refresh(){const s=++serial; if(location.origin!==shop)return;try{const r=await fetch(route+'identity',{credentials:'same-origin',cache:'no-store',redirect:'error'}),x=await r.json();if(s!==serial)return;if(!r.ok||x.signedIn!==true||!['fan','artist','admin'].includes(x.role)||typeof x.displayName!=='string'||x.displayName.length>60){guest();return}
 loggedIn=true;const initials=x.displayName.trim().split(/\s+/).map(i=>i[0]).slice(0,2).join('').toUpperCase()||'M';const avatar=make('span',initials,{'aria-hidden':'true',class:'cc-account-initial'}),n=make('span',x.displayName);const account=link(x.role==='artist'&&x.artistStudio?'Artist Studio':'My account',shop+'/creator-pilot/');let signout=make('button','Sign out',{type:'button'});signout.addEventListener('click',async()=>{++serial;guest();try{await fetch(route+'logout',{method:'POST',credentials:'same-origin',cache:'no-store',redirect:'error',headers:{'Content-Type':'application/json'},body:'{}'})}finally{if(location.pathname==='/creator-pilot/')location.reload()}});mount.replaceChildren(avatar,n,account,signout)}catch{if(s===serial)guest()}}
 refresh();doc.addEventListener('visibilitychange',()=>{if(!doc.hidden)refresh()});window.addEventListener('pagehide',()=>{++serial;guest()});window.addEventListener('pageshow',refresh);setInterval(refresh,15000)
}

// Public-safe status only. No network request, credentials, payment, quote or personal information.
const main=document.querySelector('#main'),data=window.CC;
if(main?.dataset.route?.startsWith('product/')&&data){const p=data.products.find(x=>x.id===main.dataset.route.slice(8));if(p&&p.availability!=='coming-soon'&&!p.conceptOnly&&p.url){
 const update=()=>{const a=main.querySelector('[data-direct-status]');if(!a)return;const q=new URLSearchParams({productId:p.id}),c=document.querySelector('#colour')?.value,s=document.querySelector('#size')?.value;
 if(p.colourways?.some(x=>x.colour===c&&x.sizes.includes(s))){q.set('colour',c);q.set('size',s)}const href='/checkout/?'+q.toString();if(a.getAttribute('href')!==href)a.setAttribute('href',href)};
 new MutationObserver(update).observe(main,{childList:true,subtree:true,attributes:true,attributeFilter:['src','aria-pressed']});
 for(let e of ['change','click','keydown','touchend'])main.addEventListener(e,()=>queueMicrotask(update));update()
}}

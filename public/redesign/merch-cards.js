/* Reusable verified same-colour garment views. The source catalogue remains unmodified. */
(()=>{
  "use strict";
  const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const path=im=>im?.displayPath||im?.path||"";
  const pair=(p,colour)=>{
    const front=colour?p.images.find(x=>x.label===colour+" / Front"):p.images.find(x=>/ \/ Front$/.test(x.label));
    if(!front)return {front:p.images[0],back:null};
    const back=p.images.find(x=>x.label===front.label.replace(/Front$/,"Back"));
    return {front,back:back&&path(back)!==path(front)?back:null};
  };
  const homeThumbs={
    "/assets/shop/lickweed/mens-staple-t-shirt-black-front-6b2cbbc557cc3.png":"lickweed-front",
    "/assets/shop/lickweed/mens-staple-t-shirt-black-back-6b2cbbc558071.png":"lickweed",
    "/assets/shop/stackpackers/mens-staple-t-shirt-navy-front-6b2cca8b41805.png":"stackpackers-front",
    "/assets/shop/stackpackers/mens-staple-t-shirt-navy-back-6b2cca8b4199e.png":"stackpackers",
    "/assets/shop/jangala/mens-oversized-faded-t-shirt-faded-black-front-6b2cca26a439c.png":"jangala-front",
    "/assets/shop/jangala/mens-oversized-faded-t-shirt-faded-black-back-6b2cca26a4876.png":"jangala",
    "/assets/shop/boom-boom/mens-staple-t-shirt-black-front-6b2ccafed6f84.png":"boom-boom-front",
    "/assets/shop/boom-boom/mens-staple-t-shirt-black-back-6b2ccafed70f5.png":"boom-boom"
  };
  const sizes="(max-width: 760px) 42vw, 24vw";
  const descriptor=(im,home)=>{
    const key=home&&homeThumbs[path(im)],base=key?"/assets/shop/home-thumbs-v1/"+key:null;
    return {path:path(im),preview:window.CCMerchPreviews?.[path(im)]?.card||path(im),base,alpha:im?.displayAlpha===true,halo:im?.displayHalo||"185,185,185",label:im?.label||"Product image"};
  };
  const attrs=d=>d.alpha?' data-merch-alpha="true" style="--merch-halo:'+esc(d.halo)+'"':"";
  function picture(d,title,index,home){
    const options=home?' loading="eager" decoding="async" fetchpriority="'+(index<2?"high":"auto")+'" width="640" height="640"':' loading="lazy" decoding="async" width="2000" height="2000"';
    const a=options+attrs(d)+' alt="'+esc(title+" · "+d.label)+'" draggable="false" data-card-photo data-full-image="'+esc(d.path)+'"';
    if(!d.base)return '<img'+a+' src="'+esc(d.preview)+'">';
    return '<picture><source type="image/webp" srcset="'+d.base+'-320.webp 320w, '+d.base+'-480.webp 480w, '+d.base+'-640.webp 640w" sizes="'+sizes+'"><img'+a+' src="'+d.base+'.png" srcset="'+d.base+'-320.png 320w, '+d.base+'.png 640w" sizes="'+sizes+'"></picture>';
  }
  function render(p,{colour,home=false,index=0}={}){
    const {front,back}=pair(p,colour),href="/products/"+encodeURIComponent(p.id)+"/",klass=home?"home-collection-image":"card-img",f=descriptor(front,home);
    const img=picture(f,p.displayTitle||p.title,index,home);
    if(!back)return '<a class="'+klass+'" href="'+href+'">'+img+'</a>';
    const b=descriptor(back,home),data=esc(JSON.stringify({front:f,back:b,title:p.displayTitle||p.title}));
    return '<div class="merch-card-stage"  '+(p.conceptOnly&&!p.images[0]?.displayAlpha?'data-concept-photo="true"':'')+' data-merch-card data-card-views="'+data+'" data-card-side="front" data-card-manual="front"><a class="'+klass+' merch-card-link" data-card-image href="'+href+'" aria-label="'+esc("View product: "+(p.displayTitle||p.title))+'">'+img+'</a><button type="button" class="merch-side-toggle" data-card-toggle aria-label="'+esc("Show back of "+(p.displayTitle||p.title))+'" aria-pressed="false"><span aria-hidden="true">↔</span> Back</button></div>';
  }
  const main=document.getElementById("main");
  if(!main)return;
  const get=e=>e.target instanceof Element?e.target.closest("[data-merch-card]"):null;
  function setSide(card,side){
    if(card.dataset.cardSide===side)return;
    const data=JSON.parse(card.dataset.cardViews),d=data[side],img=card.querySelector("[data-card-photo]"),source=card.querySelector("picture source"),button=card.querySelector("[data-card-toggle]");
    if(source&&d.base){
      // Preserve the picture & the existing browser responsive cache. The original is untouched.
      source.srcset=d.base+"-320.webp 320w, "+d.base+"-480.webp 480w, "+d.base+"-640.webp 640w";
      img.srcset=d.base+"-320.png 320w, "+d.base+".png 640w";
      img.src=d.base+".png";
    }else img.src=d.preview||d.path;
    img.dataset.fullImage=d.path; img.alt=data.title+" · "+d.label;
    if(d.alpha){img.dataset.merchAlpha="true";img.style.setProperty("--merch-halo",d.halo)}
    else{delete img.dataset.merchAlpha;img.style.removeProperty("--merch-halo")}
    card.dataset.cardSide=side;
    // Button label describes the next available view. aria-pressed exposes current back state.
    button.setAttribute("aria-pressed",String(side==="back"));
    button.setAttribute("aria-label","Show "+(side==="back"?"front":"back")+" of "+data.title);
    button.innerHTML='<span aria-hidden="true">↔</span> '+(side==="back"?"Front":"Back");
  }
  function manual(card,side){card.dataset.cardManual=side;setSide(card,side)}
  main.addEventListener("pointerover",e=>{
    const card=get(e),target=e.target.closest?.("[data-card-image]");
    if(e.pointerType!=="mouse"||!card||!target||target.contains(e.relatedTarget))return;
    setSide(card,"back");
  });
  main.addEventListener("pointerout",e=>{
    const card=get(e),target=e.target.closest?.("[data-card-image]");
    if(e.pointerType!=="mouse"||!card||!target||target.contains(e.relatedTarget))return;
    setSide(card,card.dataset.cardManual||"front");
  });
  main.addEventListener("click",e=>{
    const card=get(e);
    if(!card)return;
    if(e.target.closest("[data-card-toggle]")){e.preventDefault();manual(card,card.dataset.cardSide==="back"?"front":"back")}
    else if(e.target.closest("[data-card-image]")&&Date.now()<Number(card.dataset.suppressClickUntil||0)){e.preventDefault();e.stopImmediatePropagation()}
  },true);
  // Mobile horizontal swipes change only the two matching photos. Vertical gestures are native.
  // At the end of a two-photo sequence, continued swipes move the horizontal home row.
  let gesture=null;
  main.addEventListener("pointerdown",e=>{
    const card=get(e),link=e.target.closest?.("[data-card-image]");
    if(e.pointerType==="touch"&&e.isPrimary&&card&&link)gesture={card,link,pointerId:e.pointerId,x:e.clientX,y:e.clientY};
  });
  main.addEventListener("pointercancel",e=>{if(gesture?.pointerId===e.pointerId)gesture=null});
  main.addEventListener("pointerup",e=>{
    const g=gesture;if(!g||g.pointerId!==e.pointerId)return;gesture=null;
    const dx=e.clientX-g.x,dy=e.clientY-g.y;
    if(Math.abs(dx)<36||Math.abs(dx)<=Math.abs(dy)*1.35)return;
    const card=g.card,side=card.dataset.cardSide;
    card.dataset.suppressClickUntil=String(Date.now()+500);
    if(dx<0&&side==="front")manual(card,"back");
    else if(dx>0&&side==="back")manual(card,"front");
    else{
      const row=card.closest(".home-collection-grid");
      const tile=card.closest(".home-collection-card");
      if(row&&tile&&row.scrollWidth>row.clientWidth)row.scrollBy({left:(dx<0?1:-1)*(tile.getBoundingClientRect().width+parseFloat(getComputedStyle(row).columnGap||"0")),behavior:"auto"});
    }
  });
  window.CCMerchCards={render,pair};
})();

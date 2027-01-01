// The approved Google responder field is optional; codes are claims only, not credentials.
const FORM='https://docs.google.com/forms/d/e/1FAIpQLSeVRth5x8xtslS78aJGX2RPQ1ScGM2rtdXKdre5ejEG0YrrcA/viewform';
const ENTRY='12961363',PATTERN=/^CC-[A-Z0-9]{2,8}-[0-9A-HJKMNP-TV-Z]{6}$/;
export function normalizeArtistReferral(raw){if(typeof raw!=='string'||raw.length>60)return null;const value=raw.trim().toUpperCase();return PATTERN.test(value)?value:null}
export function artistIntakeUrl(raw=''){const code=normalizeArtistReferral(raw);if(!code)return FORM;const u=new URL(FORM);u.searchParams.set('usp','pp_url');u.searchParams.set('entry.'+ENTRY,code);return u.toString()}
if(typeof document!=='undefined'){
 const button=document.getElementById('reveal-artist-referral'),panel=document.getElementById('artist-referral-panel'),form=document.getElementById('artist-referral-form'),field=document.getElementById('artist-referral-code'),msg=document.getElementById('artist-referral-status'),next=document.getElementById('artist-referral-go');
 if(button&&panel&&form&&field&&msg&&next){
  button.hidden=false;
  function show(){panel.hidden=false;button.setAttribute('aria-expanded','true')}
  function clear(){next.hidden=true;next.removeAttribute('href');msg.textContent=''}
  button.addEventListener('click',()=>{show();field.focus()});field.addEventListener('input',clear);
  const u=new URL(location.href),values=u.searchParams.getAll('ref');if(values.length){u.searchParams.delete('ref');history.replaceState(null,'',u.pathname+u.search+u.hash);show();const code=values.length===1?normalizeArtistReferral(values[0]):null;if(code)field.value=code;else msg.textContent='Check your artist referral code or apply without one.'}
  function showAnchor(){if(location.hash==='#artist-referral')show()}showAnchor();window.addEventListener('hashchange',showAnchor);
  form.addEventListener('submit',event=>{event.preventDefault();clear();const code=normalizeArtistReferral(field.value);if(!code){msg.textContent='Check your artist referral code, or use Apply here without one.';return}next.href=artistIntakeUrl(code);next.hidden=false;msg.textContent='Your code is ready. Check the optional referral field in the application before submitting.';next.focus()});
 }
}

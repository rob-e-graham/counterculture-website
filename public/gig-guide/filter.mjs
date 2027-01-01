import {matches} from './guide.mjs';
const rows=JSON.parse(document.getElementById('gig-data').textContent),list=document.getElementById('gig-list'),byId=new Map(rows.map(r=>[r.id,r]));
const ids=['q','when','region','style'],controls=Object.fromEntries(ids.map(k=>[k,document.getElementById('gig-'+k)]));
const render=()=>{const filters=Object.fromEntries(ids.map(k=>[k,controls[k].value]));let n=0;for(const el of list.children){let match=matches(byId.get(el.dataset.eventId),filters);el.hidden=!match;if(match)n++;}document.getElementById('count').textContent=n+' source-checked upcoming '+(n===1?'event':'events');document.getElementById('gig-empty').hidden=n>0};
for(const control of Object.values(controls)){control.addEventListener('input',render);control.addEventListener('change',render)}
document.getElementById('gig-reset').addEventListener('click',()=>{for(const c of Object.values(controls))c.value='';render();controls.q.focus()});
document.getElementById('filters').hidden=false;render();

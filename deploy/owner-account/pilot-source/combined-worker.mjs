import owner from '../_worker.js';
import {createServerClient} from '@supabase/ssr';
import {createCreatorPilot} from './creator-pilot-adapter.mjs';
export default {async fetch(request,env,ctx){
 const u=new URL(request.url);
 if(!u.pathname.startsWith('/api/creator-pilot/'))return owner.fetch(request,env,ctx);
 let admitted=[];try{const x=JSON.parse(env.CC_CREATOR_PILOT_ADMITTED_JSON||'[]');if(Array.isArray(x))admitted=x}catch{}
 return createCreatorPilot({enabled:env.CC_CREATOR_PILOT_ENABLED==='true',approvedPilot:env.CC_CREATOR_PILOT_APPROVED==='true',approvedUntil:Number(env.CC_CREATOR_PILOT_UNTIL_MS),projectUrl:env.SUPABASE_URL,publishableKey:env.SUPABASE_PUBLISHABLE_KEY,admitted,createServerClient})(request);
}};

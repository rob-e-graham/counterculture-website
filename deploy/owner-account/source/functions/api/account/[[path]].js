import {createServerClient} from '@supabase/ssr';
import {createOwnerPreview} from '../../../server/owner-preview-adapter.mjs';
export const onRequest=async ({request,env})=>createOwnerPreview({enabled:env.CC_OWNER_PREVIEW_ENABLED==='true',approvedOwnerTest:env.CC_OWNER_TEST_APPROVED==='true',approvedUntil:Number(env.CC_OWNER_PREVIEW_UNTIL_MS),projectUrl:env.SUPABASE_URL,publishableKey:env.SUPABASE_PUBLISHABLE_KEY,ownerEmail:env.CC_PREVIEW_OWNER_EMAIL,createServerClient})(request);

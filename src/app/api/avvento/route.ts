import { calendar } from '@/lib/avvento/calendar';
import { db, json, profile, registrationEnabled, user } from '@/lib/avvento/server';
export const dynamic='force-dynamic';
export async function GET(){try{const u=await user();const p=u?await profile(u.id):null;if(u&&p)await db().from('avvento_activity').upsert({user_id:u.id,edition:2026,day:new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome'}).format(new Date())},{onConflict:'user_id,edition,day',ignoreDuplicates:true});return json({...calendar(new Date()),registrationEnabled:registrationEnabled(),profile:p,authenticated:!!u});}catch{return json({error:'Il servizio è momentaneamente indisponibile. Riprova tra poco.'},503);}}

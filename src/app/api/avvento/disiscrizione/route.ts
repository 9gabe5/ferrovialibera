import { db,json } from '@/lib/avvento/server';
import { parseUnsubscribe } from '@/lib/avvento/reminders';
export const dynamic='force-dynamic';
export async function POST(req:Request){try{const token=new URL(req.url).searchParams.get('token')||'';const identity=parseUnsubscribe(token);if(!identity)return json({error:'Collegamento non valido.'},400);const raw=await req.text();if(raw!=='List-Unsubscribe=One-Click')return json({error:'Conferma richiesta.'},400);const {error}=await db().from('avvento_participants').update({reminders:false,preferences_updated_at:new Date().toISOString()}).eq('user_id',identity.user_id).eq('edition',identity.edition);if(error)throw error;return json({ok:true});}catch{return json({error:'Operazione non riuscita.'},503);}}

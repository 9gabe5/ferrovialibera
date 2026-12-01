import { available, EDITION, unlockAt } from '@/lib/avvento/calendar';
import { db, input, json, profile, publicStop, rateLimit, stop, ticketOwner } from '@/lib/avvento/server';
export const dynamic='force-dynamic';
export async function GET(_:Request,{params:paramsPromise}:{params:Promise<{day:string}>}){try{
  const params=await paramsPromise;
  const day=Number(params.day);
  if(!available(day,new Date()))return json({error:'Il treno non è ancora arrivato a questa fermata!',opensAt:unlockAt(day).toISOString()},423);
  if(!await ticketOwner())return json({error:'Per aprire questa fermata serve il tuo biglietto gratuito.'},401);
  const content=await stop(day);if(!content)return json({error:'Questa fermata è in preparazione. Torna tra poco.'},503);
  return json({content:publicStop(content)});
}catch{return json({error:'Fermata non disponibile.'},404);}}
export async function POST(req:Request,{params:paramsPromise}:{params:Promise<{day:string}>}){try{
  const params=await paramsPromise;
  await input(req);const day=Number(params.day);
  if(!available(day,new Date()))return json({error:'Fermata non ancora aperta.'},423);
  const userId=await ticketOwner();
  if(!userId)return json({error:'Per aprire questa fermata serve il tuo biglietto gratuito.'},401);
  if(!await stop(day))return json({error:'Contenuto non ancora pronto.'},503);
  await rateLimit(req,`visit:${userId}`,100);
  const {error}=await db().from('avvento_visits').upsert({user_id:userId,edition:EDITION,day},{onConflict:'user_id,edition,day',ignoreDuplicates:true});
  if(error)throw error;
  const p=await profile(userId);
  if(p?.visited.length===24&&!p.completed_at){const {error:e}=await db().from('avvento_participants').update({completed_at:new Date().toISOString()}).eq('user_id',userId).eq('edition',EDITION).is('completed_at',null);if(e)throw e;}
  return json({profile:await profile(userId)});
}catch{return json({error:'Salvataggio non riuscito. Riprova.'},400);}}

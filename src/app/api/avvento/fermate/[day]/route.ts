import { available, EDITION, unlockAt } from '@/lib/avvento/calendar';
import { db, input, json, profile, publicStop, rateLimit, stop, user } from '@/lib/avvento/server';
export const dynamic='force-dynamic';
export async function GET(_:Request,{params:paramsPromise}:{params:Promise<{day:string}>}){try{
  const params=await paramsPromise;
  const day=Number(params.day);
  if(!available(day,new Date()))return json({error:'Il treno non è ancora arrivato a questa fermata!',opensAt:unlockAt(day).toISOString()},423);
  const content=await stop(day);if(!content)return json({error:'Questa fermata è in preparazione. Torna tra poco.'},503);
  return json({content:publicStop(content)});
}catch{return json({error:'Fermata non disponibile.'},404);}}
export async function POST(req:Request,{params:paramsPromise}:{params:Promise<{day:string}>}){try{
  const params=await paramsPromise;
  await input(req);const day=Number(params.day);
  if(!available(day,new Date()))return json({error:'Fermata non ancora aperta.'},423);
  const u=await user();if(!u)return json({error:'Accedi per salvare il viaggio.'},401);
  if(!await profile(u.id))return json({error:'Completa prima il tuo biglietto.'},409);
  if(!await stop(day))return json({error:'Contenuto non ancora pronto.'},503);
  await rateLimit(req,`visit:${u.id}`,100);
  const {error}=await db().from('avvento_visits').upsert({user_id:u.id,edition:EDITION,day},{onConflict:'user_id,edition,day',ignoreDuplicates:true});
  if(error)throw error;
  const p=await profile(u.id);
  if(p?.visited.length===24&&!p.completed_at){const {error:e}=await db().from('avvento_participants').update({completed_at:new Date().toISOString()}).eq('user_id',u.id).eq('edition',EDITION).is('completed_at',null);if(e)throw e;}
  return json({profile:await profile(u.id)});
}catch{return json({error:'Salvataggio non riuscito. Riprova.'},400);}}

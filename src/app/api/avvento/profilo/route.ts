import { EDITION } from '@/lib/avvento/calendar';
import { clearSession, db, input, json, profile, rateLimit, user } from '@/lib/avvento/server';
export const dynamic='force-dynamic';
export async function POST(req:Request){try{
  const b=await input(req);const u=await user();if(!u)return json({error:'Verifica prima il tuo indirizzo e-mail.'},401);
  await rateLimit(req,`profile:${u.id}`,30);
  const p=await profile(u.id);
  if(b.action==='diploma'){
    if(p?.visited.length!==24)return json({error:'Completa prima tutte le fermate.'},403);
    const {error}=await db().from('avvento_participants').update({diploma_generated_at:new Date().toISOString()}).eq('user_id',u.id).eq('edition',EDITION).is('diploma_generated_at',null);
    if(error)throw error;return json({ok:true});
  }
  if(b.action==='delete'){
    // Delete only Advent data; shared Auth identity may serve other site features.
    const {error}=await db().from('avvento_participants').delete().eq('user_id',u.id).eq('edition',EDITION);
    if(error)throw error;await clearSession();return json({ok:true,message:'Il tuo profilo Avvento è stato eliminato. Per cancellare anche l’identità di accesso condivisa scrivi a info@ferrovialibera.it.'});
  }
  const name=typeof b.name==='string'?b.name.trim():p?.name;
  if(!name||name.length>60||/[\u0000-\u001f<>]/.test(name))return json({error:'Inserisci un nome di massimo 60 caratteri.'},400);
  if(!p&&b.privacyRead!==true)return json({error:'Leggi l’informativa per proseguire.'},400);
  const values={name,reminders:b.reminders===true,news:b.news===true,preferences_updated_at:new Date().toISOString()};
  const result=p?await db().from('avvento_participants').update(values).eq('user_id',u.id).eq('edition',EDITION):await db().from('avvento_participants').insert({...values,user_id:u.id,edition:EDITION,privacy_version:process.env.AVVENTO_PRIVACY_VERSION});
  if(result.error)throw result.error;return json({ok:true,profile:await profile(u.id)});
}catch{return json({error:'Non è stato possibile aggiornare il profilo.'},400);}}

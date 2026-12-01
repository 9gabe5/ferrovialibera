import { isAdmin } from '@/lib/adminAuth';
import { db,input,json,stop } from '@/lib/avvento/server';
import { EDITION } from '@/lib/avvento/calendar';
import { validContent } from '@/lib/avvento/validation';
export const dynamic='force-dynamic';
async function allowed(){return !!process.env.ADMIN_PASSWORD?.trim()&&(await isAdmin());}
export async function GET(req:Request){if(!(await allowed()))return json({error:'Accesso riservato.'},401);try{
  const day=Number(new URL(req.url).searchParams.get('day'));
  if(day>=1&&day<=24)return json({content:await stop(day,true)});
  const d=db();const [stats,content]=await Promise.all([d.rpc('avvento_stats',{p_edition:EDITION}),d.from('avvento_content').select('day,ready,updated_at').eq('edition',EDITION).order('day')]);
  if(stats.error||content.error)throw new Error('DATABASE');return json({stats:stats.data,content:content.data});
}catch{return json({error:'Database Avvento non ancora disponibile. Applicare lo schema verificato nel progetto corretto.'},503);}}
export async function POST(req:Request){if(!(await allowed()))return json({error:'Accesso riservato.'},401);try{
  const b=await input(req);const day=Number(b.day);if(!Number.isInteger(day)||day<1||day>24||!validContent(b.content,day))return json({error:'Contenuto non valido. Controlla struttura, fonti e gioco.'},400);
  const {error}=await db().from('avvento_content').upsert({edition:EDITION,day,content:b.content,ready:b.ready===true,updated_at:new Date().toISOString()},{onConflict:'edition,day'});
  if(error)throw error;return json({ok:true});
}catch{return json({error:'Salvataggio non riuscito.'},400);}}

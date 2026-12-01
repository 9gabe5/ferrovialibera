import { timingSafeEqual } from 'crypto';
import { EDITION,calendar } from '@/lib/avvento/calendar';
import { db,json,registrationEnabled,stop } from '@/lib/avvento/server';
import { ORIGIN,reminderBody,unsubscribeToken } from '@/lib/avvento/reminders';
export const dynamic='force-dynamic';
export const maxDuration=300;
export async function GET(req:Request){
 if(!registrationEnabled()||process.env.AVVENTO_REMINDERS_ENABLED!=='true')return json({enabled:false},404);
 const secret=process.env.CRON_SECRET;const supplied=req.headers.get('authorization')||'';const expected=`Bearer ${secret||''}`;
 if(!secret||Buffer.byteLength(supplied)!==Buffer.byteLength(expected)||!timingSafeEqual(Buffer.from(supplied),Buffer.from(expected)))return json({error:'Accesso riservato.'},401);
 try{
  const now=new Date(),date=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome'}).format(now),hour=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Rome',hour:'2-digit',hourCycle:'h23'}).format(now),day=calendar(now).today;
  if(!date.startsWith(`${EDITION}-12-`)||day<1||day>24||hour!=='08')return json({sent:0,reason:'outside-window'});
  if(!process.env.RESEND_API_KEY||!process.env.NOTIFICA_FROM||!process.env.AVVENTO_UNSUBSCRIBE_SECRET)throw new Error('CONFIG');
  const content=await stop(day);if(!content)return json({sent:0,reason:'content-not-ready'});
  const d=db();const cap=Math.min(80,Number(process.env.AVVENTO_DAILY_REMINDER_CAP||'0'));if(!Number.isInteger(cap)||cap<1)return json({sent:0,reason:'budget-not-configured'});
  const {count,error:countError}=await d.from('avvento_participants').select('user_id',{count:'exact',head:true}).eq('edition',EDITION).eq('reminders',true);
  if(countError||count===null)throw new Error('DB');
  if(count===0)return json({sent:0,failed:0,eligible:0});
  // Rotate bounded batches if demand exceeds the shared provider allowance.
  const start=count<=cap?0:((day-1)*cap)%count;
  const firstSize=Math.min(cap,count-start);
  const recipients=(from:number,to:number)=>d.from('avvento_participants').select('user_id,name')
    .eq('edition',EDITION).eq('reminders',true).order('user_id').range(from,to);
  const first=await recipients(start,start+firstSize-1);
  const secondSize=Math.min(count,cap)-firstSize;
  const second=secondSize>0?await recipients(0,secondSize-1):null;
  if(first.error||second?.error)throw new Error('DB');
  const people=[...new Map([...first.data,...(second?.data||[])].map(person=>[person.user_id,person])).values()];
  let sent=0,failed=0;
  for(const person of people){
   const {data:already}=await d.from('avvento_email_deliveries').select('status').eq('user_id',person.user_id).eq('edition',EDITION).eq('day',day).maybeSingle();if(already?.status==='sent')continue;
   const {data:current}=await d.from('avvento_participants').select('reminders').eq('user_id',person.user_id).eq('edition',EDITION).maybeSingle();if(!current?.reminders)continue;
   const {data:account,error:authError}=await d.auth.admin.getUserById(person.user_id);if(authError||!account.user?.email_confirmed_at||!account.user.email){failed++;continue;}
   const token=unsubscribeToken(person.user_id,EDITION),body=reminderBody(person.name,day,content.teaser,token);
   const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${process.env.RESEND_API_KEY}`,'Content-Type':'application/json','Idempotency-Key':`avvento-${EDITION}-${day}-${person.user_id}`},body:JSON.stringify({from:process.env.NOTIFICA_FROM,to:[account.user.email],...body,headers:{'List-Unsubscribe':`<${ORIGIN}/api/avvento/disiscrizione?token=${encodeURIComponent(token)}>`,'List-Unsubscribe-Post':'List-Unsubscribe=One-Click'}})});
   const {error:saveError}=await d.from('avvento_email_deliveries').upsert({user_id:person.user_id,edition:EDITION,day,status:response.ok?'sent':'failed',sent_at:response.ok?new Date().toISOString():null},{onConflict:'user_id,edition,day'});
   if(response.ok&&!saveError)sent++;else failed++;
   if(response.status===429)return json({sent,failed,eligible:count,limited:true},429);
   // Stay under the provider's default request-per-second rate.
   await new Promise(resolve=>setTimeout(resolve,600));
  }
  return json({sent,failed,eligible:count,limited:count>cap});
 }catch{return json({error:'Invio interrotto. Verificare configurazione e servizio.'},503);}
}

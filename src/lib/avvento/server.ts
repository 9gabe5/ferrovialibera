import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { createHmac } from 'crypto';
import { available, EDITION, Stop } from './calendar';

export const PRIVACY_VERSION='2026-12-01-v1';
export function registrationEnabled(){return process.env.AVVENTO_REGISTRATION_ENABLED==='true' && process.env.AVVENTO_AUTH_VERIFIED==='true' && process.env.AVVENTO_PRIVACY_VERSION===PRIVACY_VERSION;}
export function db(){ return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.SUPABASE_SERVICE_ROLE_KEY!,{auth:{persistSession:false,autoRefreshToken:false}}); }
function auth(){return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});}
export const json=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
export function sameOrigin(req:Request){
  const origin=req.headers.get('origin');
  if(!origin)return false;
  try{
    const source=new URL(origin),target=new URL(req.url);
    if(source.origin!==origin)return false;
    if(process.env.VERCEL&&source.protocol!=='https:')return false;
    // Next.js can normalize a loopback request URL to localhost.
    const host=req.headers.get('host')?.toLowerCase();
    const scheme=process.env.VERCEL?'https:':target.protocol;
    return source.protocol===scheme&&(source.host===target.host||source.host===host);
  }catch{return false;}
}
export async function input(req:Request){ if(!sameOrigin(req)) throw new Error('ORIGIN'); if(Number(req.headers.get('content-length')||0)>20000) throw new Error('INPUT'); const raw=await req.text();if(raw.length>20000) throw new Error('INPUT'); return JSON.parse(raw); }
export async function rateLimitKey(label: string, limit: number) {
  const key = createHmac('sha256', process.env.SUPABASE_SERVICE_ROLE_KEY!).update(label).digest('hex');
  const { data, error } = await db().rpc('avvento_rate_limit', { p_key: key, p_limit: limit });
  if (error || data !== true) throw new Error('RATE');
}
export async function rateLimit(req:Request,kind:string,limit=10){
  const ip=req.headers.get('x-vercel-forwarded-for')?.split(',')[0]||req.headers.get('x-forwarded-for')?.split(',')[0]||'local';
  await rateLimitKey(`${kind}:${ip}`,limit);
}
const options={httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax' as const,path:'/api/avvento'};
async function setSession(session:any){(await cookies()).set('avvento_access',session.access_token,{...options,maxAge:session.expires_in});(await cookies()).set('avvento_refresh',session.refresh_token,{...options,maxAge:60*60*24*30});}
export async function clearSession(){(await cookies()).set('avvento_access','',{...options,maxAge:0});(await cookies()).set('avvento_refresh','',{...options,maxAge:0});}
export async function user(){
  if(!registrationEnabled()) return null;
  const client=auth(); const token=(await cookies()).get('avvento_access')?.value;
  if(token){ const {data}=await client.auth.getUser(token);if(data.user?.email_confirmed_at)return data.user; }
  const refresh=(await cookies()).get('avvento_refresh')?.value;
  if(refresh){const {data,error}=await client.auth.refreshSession({refresh_token:refresh});if(!error&&data.session&&data.user?.email_confirmed_at){await setSession(data.session);return data.user;}}
  return null;
}
// A verified mailbox alone does not grant access: the edition must have issued a ticket.
export async function ticketOwner() {
  const account = await user();
  if (!account) return null;
  const { data, error } = await db().from('avvento_participants').select('ticket_id')
    .eq('user_id', account.id).eq('edition', EDITION).maybeSingle();
  if (error) throw new Error('DATABASE');
  return data?.ticket_id ? account.id : null;
}
export async function sendOtp(email:string){
  // Supabase creates and verifies the one-time code; Resend is the existing mail transport.
  if(!process.env.RESEND_API_KEY||!process.env.NOTIFICA_FROM)return {error:new Error('EMAIL_CONFIG')};
  const cap=Number(process.env.AVVENTO_DAILY_OTP_CAP||'0');
  if(!Number.isInteger(cap)||cap<1)return {error:new Error('EMAIL_BUDGET')};
  const budget=await db().rpc('avvento_reserve_email',{p_limit:cap});
  if(budget.error||budget.data!==true)return {error:new Error('EMAIL_BUDGET')};
  const {data,error}=await db().auth.admin.generateLink({type:'magiclink',email});
  if(error||!data.properties?.email_otp)return {error:error||new Error('OTP_GENERATION')};
  const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${process.env.RESEND_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({from:process.env.NOTIFICA_FROM,to:[email],subject:'Il tuo codice per salire sul Pride Express',text:`Il tuo codice di accesso è: ${data.properties.email_otp}\n\nInseriscilo nella pagina https://www.ferrovialibera.it/avvento. Non condividerlo con altre persone. Se non hai richiesto il codice, ignora questa e-mail.\n\nFerroViaLibera APS`,html:`<div style="font-family:Arial,sans-serif;background:#071d2c;color:#fffaf0;padding:32px"><img src="https://www.ferrovialibera.it/immagini/logo-fvl.png" width="72" height="72" alt="FerroViaLibera"><h1>Il tuo viaggio comincia qui.</h1><p>Inserisci questo codice nella pagina dell’Avvento:</p><p style="font-size:32px;color:#edc783;letter-spacing:6px">${data.properties.email_otp}</p><p>Non condividerlo. Se non hai richiesto l’accesso, ignora questa e-mail.</p><p>Pride Express · FerroViaLibera APS</p></div>`})});
  return {error:response.ok?null:new Error('EMAIL_DELIVERY')};
}
export async function verifyOtp(email:string,token:string){const {data,error}=await auth().auth.verifyOtp({email,token,type:'email'});if(error||!data.session||!data.user?.email_confirmed_at)throw new Error('OTP');await setSession(data.session);return data.user;}
export async function stop(day:number,preview=false):Promise<Stop|null>{
  if(!preview&&!available(day,new Date()))return null;
  const {data,error}=await db().from('avvento_content').select('content,ready').eq('edition',EDITION).eq('day',day).maybeSingle();
  if(error||!data)return null;
  return preview||data.ready?data.content: null;
}
export { publicStop } from './calendar';
export async function profile(id:string){
  const d=db();const [p,v,g]=await Promise.all([
    d.from('avvento_participants').select('name,ticket_id,reminders,news,created_at,completed_at').eq('user_id',id).eq('edition',EDITION).maybeSingle(),
    d.from('avvento_visits').select('day').eq('user_id',id).eq('edition',EDITION),
    d.from('avvento_games').select('day,completed,score').eq('user_id',id).eq('edition',EDITION),
  ]);
  if(p.error||v.error||g.error)throw new Error('DATABASE');
  return p.data?{...p.data,visited:v.data.map(x=>x.day),games:g.data}:null;
}

import { clearSession, input, json, rateLimit, rateLimitKey, registrationEnabled, sendOtp, verifyOtp } from '@/lib/avvento/server';
export const dynamic='force-dynamic';
export async function POST(req:Request){
  try{
    const body=await input(req);
    if(body.action==='logout'){await clearSession();return json({ok:true});}
    if(!registrationEnabled())return json({error:'I biglietti personali non sono ancora disponibili. Puoi già esplorare la prima fermata senza registrarti.'},503);
    await rateLimit(req,'auth',10);
    const email=typeof body.email==='string'?body.email.trim().toLowerCase():'';
    if(email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return json({error:'Controlla l’indirizzo e-mail.'},400);
    if(body.action==='verify'){
      if(typeof body.code!=='string'||!/^\d{6,10}$/.test(body.code))return json({error:'Inserisci il codice ricevuto via e-mail.'},400);
      await rateLimitKey(`otp-verify:address:${email}`,8);
      await verifyOtp(email,body.code);return json({ok:true});
    }
    if(body.action!=='send')return json({error:'Richiesta non valida.'},400);
    await rateLimit(req,'otp-send',3);
    await rateLimitKey(`otp-send:address:${email}`,2);
    const {error}=await sendOtp(email);if(error)return json({error:'Non è stato possibile inviare il codice. Attendi qualche minuto e riprova.'},429);
    return json({ok:true,message:'Controlla la tua casella e-mail e inserisci il codice di accesso.'});
  }catch(e){const message=e instanceof Error?e.message:'';if(message==='RATE')return json({error:'Hai effettuato troppi tentativi. Attendi dieci minuti e riprova.'},429);return json({error:message==='OTP'?'Codice non valido o scaduto. Richiedine uno nuovo.':'Richiesta non riuscita. Attendi qualche minuto e riprova.'},400);}
}

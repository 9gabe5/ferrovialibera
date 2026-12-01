import { available, EDITION } from '@/lib/avvento/calendar';
import { db, json, stop, ticketOwner } from '@/lib/avvento/server';
export const dynamic='force-dynamic';
export async function GET(_:Request,{params:paramsPromise}:{params:Promise<{day:string;key:string}>}){try{
  const params=await paramsPromise;
  const day=Number(params.day);if(!available(day,new Date()))return json({error:'Fermata chiusa.'},423);
  if(!await ticketOwner())return json({error:'Per aprire questa risorsa serve il tuo biglietto.'},401);
  if(!/^[a-z0-9-]{1,60}$/.test(params.key)||!await stop(day))return json({error:'Risorsa non disponibile.'},404);
  const d=db();const {data,error}=await d.from('avvento_assets').select('path,mime').eq('edition',EDITION).eq('day',day).eq('key',params.key).single();
  if(error)throw error;
  let body: ArrayBuffer;
  if(data.path.startsWith('database/')){
    const {data:media,error:mediaError}=await d.from('avvento_media').select('payload').eq('edition',EDITION).eq('day',day).eq('key',params.key).single();
    if(mediaError||!media?.payload)throw new Error('MEDIA');
    const bytes=Buffer.from(media.payload,'base64');
    body=new ArrayBuffer(bytes.length);
    new Uint8Array(body).set(bytes);
  }else{
    const result=await d.storage.from('avvento-private').download(data.path);
    if(result.error)throw result.error;
    body=await result.data.arrayBuffer();
  }
  return new Response(body,{headers:{'Content-Type':data.mime,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Disposition':`inline; filename="${params.key}.${data.mime==='image/png'?'png':data.mime==='image/webp'?'webp':'jpg'}"`}});
}catch{return json({error:'Risorsa non disponibile.'},404);}}

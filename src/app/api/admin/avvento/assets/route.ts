import { isAdmin } from '@/lib/adminAuth';
import { db,json,sameOrigin } from '@/lib/avvento/server';
import { EDITION } from '@/lib/avvento/calendar';
export const dynamic='force-dynamic';
export async function POST(req:Request){if(!process.env.ADMIN_PASSWORD?.trim()||!(await isAdmin()))return json({error:'Accesso riservato.'},401);if(!sameOrigin(req))return json({error:'Origine non valida.'},403);try{
  if(Number(req.headers.get('content-length'))>8500000)return json({error:'Immagine troppo grande.'},413);
  const form=await req.formData();const day=Number(form.get('day')),key=String(form.get('key')||''),file=form.get('file');
  if(day<1||day>24||!Number.isInteger(day)||!/^[a-z0-9-]{1,60}$/.test(key)||!(file instanceof File)||file.size>8388608)return json({error:'File o identificativo non valido.'},400);
  const bytes=new Uint8Array(await file.arrayBuffer());
  const mime=bytes[0]===137&&bytes[1]===80&&bytes[2]===78?'image/png':bytes[0]===255&&bytes[1]===216?'image/jpeg':new TextDecoder().decode(bytes.slice(0,4))==='RIFF'&&new TextDecoder().decode(bytes.slice(8,12))==='WEBP'?'image/webp':null;
  if(!mime||mime!==file.type)return json({error:'Usa un’immagine PNG, JPEG o WebP valida.'},400);
  const path=`${EDITION}/${day}/${key}-${crypto.randomUUID()}`;const d=db();const upload=await d.storage.from('avvento-private').upload(path,bytes,{contentType:mime,upsert:false});if(upload.error)throw upload.error;
  const saved=await d.from('avvento_assets').upsert({edition:EDITION,day,key,path,mime},{onConflict:'edition,day,key'});if(saved.error){await d.storage.from('avvento-private').remove([path]);throw saved.error;}
  return json({ok:true,key,url:`/api/avvento/assets/${day}/${key}`});
}catch{return json({error:'Caricamento non riuscito.'},400);}}

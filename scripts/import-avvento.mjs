// Run only with an approved private dossier and the existing project's server credentials.
// This script never embeds content or credentials in the public repository.
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {createClient} from '@supabase/supabase-js';
const root=process.env.AVVENTO_PRIVATE_DOSSIER;
const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
if(!root||!url||!key)throw new Error('Set AVVENTO_PRIVATE_DOSSIER and the existing Supabase environment securely.');
const stops=JSON.parse(await readFile(path.join(root,'fermate.json'),'utf8'));
const assets=JSON.parse(await readFile(path.join(root,'assets/manifest.json'),'utf8'));
const db=createClient(url,key,{auth:{persistSession:false}});
if(stops.length!==24||new Set(stops.map(x=>x.day)).size!==24)throw new Error('Expected all 24 unique stops.');
for(const a of assets){
 if(!Number.isInteger(a.day)||a.day<1||a.day>24||!/^[a-z0-9-]{1,60}$/.test(a.key)||path.basename(a.file)!==a.file)throw new Error('Invalid asset metadata.');
 const bytes=await readFile(path.join(root,'assets',a.file));const storagePath=`2026/${a.day}/${a.key}-${crypto.randomUUID()}`;
 const upload=await db.storage.from('avvento-private').upload(storagePath,bytes,{contentType:a.mime});if(upload.error)throw new Error('Asset upload failed; no contents published.');
 const saved=await db.from('avvento_assets').upsert({edition:2026,day:a.day,key:a.key,path:storagePath,mime:a.mime},{onConflict:'edition,day,key'});if(saved.error)throw new Error('Asset index failed; review private storage.');
}
for(const content of stops){
 for(const a of content.images||[])if(!assets.some(x=>x.day===content.day&&x.key===a.key))throw new Error(`Missing asset on stop ${content.day}.`);
 const result=await db.from('avvento_content').upsert({edition:2026,day:content.day,content,ready:content.ready===true,updated_at:new Date().toISOString()},{onConflict:'edition,day'});
 if(result.error)throw new Error(`Import failed on stop ${content.day}.`);
}
console.log(`Imported ${stops.length} stops and ${assets.length} private assets. Registration and email settings unchanged.`);

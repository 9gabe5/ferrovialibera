export function validContent(v:any,day:number):boolean{
  if(!v||v.day!==day||typeof v.title!=='string'||v.title.length>160||typeof v.category!=='string'||typeof v.teaser!=='string'||v.teaser.length>250||!Array.isArray(v.paragraphs)||v.paragraphs.length>20||v.paragraphs.some((p:any)=>typeof p!=='string'||p.length>5000)||!Array.isArray(v.sources)||v.sources.some((s:any)=>typeof s.title!=='string'||typeof s.url!=='string'||!/^https:\/\//.test(s.url)))return false;
  if(v.images&&(!Array.isArray(v.images)||v.images.some((i:any)=>!i||!/^[a-z0-9-]{1,60}$/.test(i.key)||typeof i.alt!=='string')))return false;
  if(v.cta&&(typeof v.cta.label!=='string'||typeof v.cta.url!=='string'||!/^https:\/\//.test(v.cta.url)))return false;
  if(v.imageCredits&&(!Array.isArray(v.imageCredits)||v.imageCredits.some((c:any)=>typeof c.credit!=='string'||!/^https:\/\//.test(c.licenseUrl)||!/^https:\/\//.test(c.sourceUrl))))return false;
  const g=v.game;if(!g)return true;
  if(g.type==='word')return /^[A-Z]{5}$/.test(g.solution)&&Array.isArray(g.dictionary)&&g.dictionary.includes(g.solution)&&g.dictionary.every((w:any)=>typeof w==='string'&&/^[A-Z]{5}$/.test(w));
  if(g.type==='quiz')return Array.isArray(g.questions)&&g.questions.length>0&&g.questions.length<=20&&g.questions.every((q:any)=>typeof q.question==='string'&&(!q.image||new RegExp(`^/api/avvento/assets/${day}/[a-z0-9-]+$`).test(q.image))&&Array.isArray(q.options)&&q.options.length===4&&q.options.every((s:any)=>typeof s==='string')&&Number.isInteger(q.correctIndex)&&q.correctIndex>=0&&q.correctIndex<4&&typeof q.explanation==='string');
  if(g.type==='personality')return Array.isArray(g.questions)&&g.questions.length>=7&&Array.isArray(g.results)&&g.results.length===7&&g.results.every((r:any)=>typeof r.name==='string'&&typeof r.description==='string')&&g.questions.every((q:any)=>typeof q.question==='string'&&Array.isArray(q.options)&&q.options.length===7&&q.options.every((o:any)=>typeof o==='string'));
  if(g.type==='bingo')return Array.isArray(g.items)&&g.items.length===16&&g.items.every((s:any)=>typeof s==='string');
  return g.type==='puzzle';
}

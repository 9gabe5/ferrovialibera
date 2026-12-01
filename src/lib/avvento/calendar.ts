export const EDITION = 2026;
export const ORDER = [17,3,21,8,12,24,1,15,6,19,10,4,23,14,9,2,18,5,22,11,7,20,13,16];
export const BADGES = [
  { count:1, title:'Prima partenza', text:'Il tuo viaggio è appena cominciato!' },
  { count:5, title:'Viaggiatore Regionale', text:'Ogni fermata nasconde qualcosa di speciale.' },
  { count:10, title:'Viaggiatore Intercity', text:'Hai già percorso un bel tratto di strada.' },
  { count:15, title:'Viaggiatore Alta Velocità', text:'Ormai viaggi verso Natale a tutta velocità!' },
  { count:20, title:'Viaggiatore Pride Express', text:'Il Natale è sempre più vicino. Nessuno resta a terra!' },
  { count:24, title:'Capotreno del Natale', text:'Hai accompagnato il Pride Express fino alla sua destinazione finale.' },
];
// December in Europe/Rome is UTC+01:00. No client-controlled date is accepted by API routes.
export function unlockAt(day:number, year=EDITION) {
  if (!Number.isInteger(day) || day<1 || day>24) throw new Error('Fermata non valida');
  return new Date(`${year}-12-${String(day).padStart(2,'0')}T00:00:00+01:00`);
}
export function available(day:number, now:Date, year=EDITION) { return now.getTime() >= unlockAt(day,year).getTime(); }
export function calendar(now:Date, year=EDITION) {
  const date = new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
  const today = date.startsWith(`${year}-12-`) ? Number(date.slice(-2)) : 0;
  const days = ORDER.map(day=>({day, available:available(day,now,year),today:day===today,opensAt:unlockAt(day,year).toISOString()}));
  return {year,serverNow:now.toISOString(),today,days,nextUnlock:days.filter(d=>!d.available).sort((a,b)=>a.day-b.day)[0]?.opensAt??null};
}
export function wordFeedback(guess:string, solution:string) {
  const result=Array(5).fill('absent'); const rest=solution.split('');
  for(let i=0;i<5;i++) if(guess[i]===rest[i]) {result[i]='correct';rest[i]='';}
  for(let i=0;i<5;i++) if(result[i]!=='correct') {const at=rest.indexOf(guess[i]);if(at>=0){result[i]='present';rest[at]='';}}
  return result;
}
export type Stop = {day:number;title:string;category:string;teaser:string;paragraphs:string[];sources:{title:string;url:string}[];ready:boolean;game?:any;images?:{key:string;alt:string}[];imageCredits?:any[];cta?:{label:string;url:string};share?:any;eventGallery?:any};
export const WELCOME:Stop={day:1,title:'Si parte!',category:'Benvenuto a bordo',teaser:'C’è un posto anche per te.',ready:true,sources:[],paragraphs:[
  'Ogni viaggio comincia con una partenza. Il nostro parte oggi e ci accompagnerà fino a Natale, attraverso 24 fermate dedicate a ciò che amiamo: le ferrovie, le persone e la libertà di essere noi stessi.',
  'Benvenuti sul Pride Express di FerroViaLibera APS. Qui si incontrano chi conosce ogni rotabile e chi ama semplicemente guardare il paesaggio dal finestrino. Non serve essere ferrovieri, soci o persone LGBTQIA+: questo viaggio è aperto a tutti.',
  'Ogni giorno, a mezzanotte italiana, si apre una nuova fermata. Ci saranno storie, giochi, curiosità e piccoli regali digitali. Hai saltato un giorno? Le fermate precedenti ti aspettano: ognuno viaggia con il proprio ritmo.',
  'Il primo gesto è semplice: manda questo calendario a una persona con cui vorresti condividere il viaggio. A bordo c’è posto. Nessuno resta a terra. Buon Avvento da FerroViaLibera APS!',
]};

export function publicStop(content:Stop){
  const safe:Stop={day:content.day,title:content.title,category:content.category,teaser:content.teaser,paragraphs:content.paragraphs,sources:content.sources,ready:true,images:content.images,imageCredits:content.imageCredits,cta:content.cta,share:content.share,eventGallery:content.eventGallery};
  if(!content.game)return safe;
  const g=content.game;
  const game=g.type==='quiz'?{type:g.type,image:g.image,imageAlt:g.imageAlt,questions:g.questions.map((q:any)=>({question:q.question,options:q.options,image:q.image}))}:
    g.type==='word'?{type:g.type}:g;
  return {...safe,game};
}

import { available, EDITION, wordFeedback } from '@/lib/avvento/calendar';
import { db, input, json, rateLimit, stop, ticketOwner } from '@/lib/avvento/server';
export const dynamic='force-dynamic';
export async function GET(_:Request,{params:paramsPromise}:{params:Promise<{day:string}>}){try{
  const params=await paramsPromise;
  const day=Number(params.day);if(!available(day,new Date()))return json({error:'Fermata chiusa.'},423);
  const userId=await ticketOwner();if(!userId)return json({error:'Accedi per giocare e salvare i progressi.'},401);
  const {data,error}=await db().from('avvento_games').select('state,completed,score').eq('user_id',userId).eq('edition',EDITION).eq('day',day).maybeSingle();
  if(error)throw error;return json(data||{state:{},completed:false,score:null});
}catch{return json({error:'Partita non disponibile.'},503);}}
export async function POST(req:Request,{params:paramsPromise}:{params:Promise<{day:string}>}){try{
  const params=await paramsPromise;
  const b=await input(req);const day=Number(params.day);if(!available(day,new Date()))return json({error:'Fermata chiusa.'},423);
  const userId=await ticketOwner();if(!userId)return json({error:'Accedi con il tuo biglietto per giocare.'},401);
  await rateLimit(req,`game:${userId}`,120);
  const content=await stop(day);const game=content?.game;if(!game)return json({error:'Gioco non disponibile.'},404);
  const d=db();const {data:old,error:readError}=await d.from('avvento_games').select('*').eq('user_id',userId).eq('edition',EDITION).eq('day',day).maybeSingle();
  if(readError)throw readError;
  let state:any={},score:number|null=null,completed=false;
  if(game.type==='word'){
    if(old?.completed)return json({state:old.state,score:old.score,completed:true});
    const guess=String(b.guess||'').trim().toUpperCase();
    if(!/^[A-Z]{5}$/.test(guess)||!game.dictionary.includes(guess))return json({error:'Parola non presente nel dizionario del gioco.'},400);
    const guesses=[...(old?.state?.guesses||[]),guess];if(guesses.length>6)return json({error:'Hai terminato i tentativi.'},409);
    completed=guess===game.solution||guesses.length===6;score=guess===game.solution?7-guesses.length:0;
    state={guesses,feedback:guesses.map((g:string)=>wordFeedback(g,game.solution)),...(completed?{solution:game.solution}:{})};
  }else if(game.type==='quiz'){
    if(!Array.isArray(b.answers)||b.answers.length!==game.questions.length||b.answers.some((a:any,i:number)=>!Number.isInteger(a)||a<0||a>=game.questions[i].options.length))return json({error:'Rispondi a tutte le domande.'},400);
    score=game.questions.reduce((s:number,q:any,i:number)=>s+(b.answers[i]===q.correctIndex?1:0),0);completed=true;
    state={explanations:game.questions.map((q:any)=>({answer:q.options[q.correctIndex],explanation:q.explanation}))};
  }else if(game.type==='puzzle'){
    const pieces=b.pieces;if(!Array.isArray(pieces)||pieces.length!==9||new Set(pieces).size!==9||pieces.some((x:any)=>!Number.isInteger(x)||x<0||x>8))return json({error:'Mossa non valida.'},400);
    state={pieces};completed=pieces.every((x:number,i:number)=>x===i);
  }else if(game.type==='personality'||game.type==='bingo'){
    // Personal answers, personality result and selected bingo cells never leave the browser.
    completed=true;state={};
  }else return json({error:'Gioco non riconosciuto.'},400);
  const record={user_id:userId,edition:EDITION,day,state,score,completed,version:(old?.version||0)+1};
  const result=old?await d.from('avvento_games').update(record).eq('user_id',userId).eq('edition',EDITION).eq('day',day).eq('version',old.version).select('day'):await d.from('avvento_games').insert(record).select('day');
  if(result.error||!result.data?.length)return json({error:'La partita è cambiata su un altro dispositivo. Riapri la fermata.'},409);
  return json({state,score,completed});
}catch{return json({error:'Non è stato possibile salvare la partita.'},400);}}

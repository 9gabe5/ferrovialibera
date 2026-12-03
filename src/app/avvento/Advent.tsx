'use client';
import { useEffect, useRef, useState } from 'react';
import { BADGES, Stop } from '@/lib/avvento/calendar';
import Games from './Games';
import { exportDiplomaStory, exportDiplomaPdf } from './diploma-export';

class AdventApiError extends Error {
  constructor(message: string, readonly status: number, readonly opensAt?: string) { super(message); }
}
export async function api(path:string,body?:unknown){
  const response=await fetch('/api/avvento'+path,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json'}:undefined,body:body?JSON.stringify(body):undefined,cache:'no-store'});
  const data=await response.json();
  if(!response.ok)throw new AdventApiError(data.error||'Servizio momentaneamente non disponibile.',response.status,data.opensAt);
  return data;
}
function openingDate(date: string) {
  return new Date(date).toLocaleDateString('it-IT',{timeZone:'Europe/Rome',day:'numeric',month:'long',year:'numeric'});
}
export async function share(title:string,day?:number){const url=`https://www.ferrovialibera.it/avvento${day?`?fermata=${day}`:''}`;if(navigator.share){try{await navigator.share({title,url});return 'Condivisione aperta.';}catch(e){if(e instanceof Error&&e.name==='AbortError')return '';}}try{await navigator.clipboard.writeText(url);return 'Collegamento copiato.';}catch{return `Copia questo collegamento: ${url}`;}}
async function renderPng(node:HTMLElement) {
  await document.fonts.ready;
  const {toPng}=await import('html-to-image');
  return toPng(node,{pixelRatio:3,cacheBust:false,filter:n=>!(n instanceof HTMLElement&&n.dataset.export==='exclude')});
}
export async function download(node:HTMLElement|null,name:string){
  if(!node)return;
  const a=document.createElement('a');
  a.href=await renderPng(node);
  a.download=name+'.png';
  a.click();
}
function ExportImage({getNode,filename,label,buttonClass}:{getNode:(button:HTMLButtonElement)=>HTMLElement|null;filename:string;label:string;buttonClass:string}){
  const [preview,setPreview]=useState<{url:string;file:File;canShare:boolean}|null>(null);
  const [loading,setLoading]=useState(false),[message,setMessage]=useState('');
  useEffect(()=>{
    if(!preview)return;
    return()=>URL.revokeObjectURL(preview.url);
  },[preview]);
  async function prepare(button:HTMLButtonElement){
    const node=getNode(button);
    if(!node)return;
    setLoading(true);
    setMessage('');
    try{
      const data=await renderPng(node);
      const blob=await (await fetch(data)).blob();
      if(!blob.size||blob.type!=='image/png')throw new Error('Empty image');
      const file=new File([blob],filename+'.png',{type:'image/png'});
      let canShare=false;
      try{canShare=Boolean(navigator.share&&navigator.canShare?.({files:[file]}));}catch{/* The preview and download remain available. */}
      setPreview({url:URL.createObjectURL(blob),file,canShare});
    }catch{
      setMessage('Non sono riuscito a preparare l’immagine. Riprova.');
    }finally{
      setLoading(false);
    }
  }
  function save(){
    if(!preview)return;
    setMessage('');
    // Call share directly from the second tap, with the file already prepared.
    void navigator.share({files:[preview.file]}).catch((error:unknown)=>{
      if(!(error instanceof Error)||error.name!=='AbortError'){
        setMessage('Condivisione non disponibile. Tieni premuta l’immagine per salvarla.');
      }
    });
  }
  return <div data-export="exclude">
    {!preview&&<button type="button" className={buttonClass} disabled={loading} onClick={e=>void prepare(e.currentTarget)}>{loading?'Preparazione…':label}</button>}
    {preview&&<>
      <img src={preview.url} alt="Anteprima dell’immagine da salvare" style={{display:'block',maxWidth:'100%',height:'auto',marginTop:8}}/>
      {preview.canShare&&<button type="button" className={buttonClass} onClick={save}>Condividi o salva</button>}
      <a className="av-link" href={preview.url} download={preview.file.name}>Scarica PNG</a>{' '}
      <button type="button" className="av-link" onClick={()=>{setPreview(null);setMessage('');}}>Chiudi anteprima</button>
      <p className="av-small">Su iPhone puoi anche tenere premuta l’immagine per salvarla in Foto.</p>
    </>}
    {message&&<p role="status" className="av-small">{message}</p>}
  </div>;
}
const Logo=()=> <img className="av-logo" src="/immagini/logo-fvl.png" alt="FerroViaLibera" width="84" height="84"/>;
export default function Advent({initial}:{initial:any}){
  const [data,setData]=useState(initial),[notice,setNotice]=useState(''),[content,setContent]=useState<Stop|null>(null),[busy,setBusy]=useState(false),[countdown,setCountdown]=useState(''),[authMode,setAuthMode]=useState(false),[sent,setSent]=useState(false),[email,setEmail]=useState(''),[code,setCode]=useState(''),[name,setName]=useState(''),[reminders,setReminders]=useState(false),[news,setNews]=useState(false),[privacyRead,setPrivacyRead]=useState(false),[celebrate,setCelebrate]=useState(''),[deleting,setDeleting]=useState(false);
  const dialog=useRef<HTMLDialogElement>(null),ticket=useRef<HTMLDivElement>(null),diploma=useRef<HTMLDivElement>(null),anchor=useRef({server:Date.parse(initial.serverNow),local:0}),lastFocus=useRef<HTMLElement|null>(null);
  const p=data.profile;const visited:number[]=p?.visited||[];
  const [requestedStop,setRequestedStop]=useState<number|null>(null);
  const pendingStop=useRef<number|null>(null);
  const ticketHeading=useRef<HTMLHeadingElement>(null);
  function updateStatus(next:any){
    setData(next);
    anchor.current={server:Date.parse(next.serverNow),local:performance.now()};
  }
  async function refresh(){
    try{const next=await api('');updateStatus(next);return next;}
    catch(e){setNotice((e as Error).message);return null;}
  }
  useEffect(()=>{
    anchor.current.local=performance.now();
    const day=Number(new URLSearchParams(location.search).get('fermata'));
    const hasStop=Number.isInteger(day)&&day>=1&&day<=24;
    refresh().then(next=>{if(hasStop)void openStop(day,next||initial);});
    const id=setInterval(refresh,60000);
    const vis=()=>{if(document.visibilityState==='visible')void refresh();};
    document.addEventListener('visibilitychange',vis);
    return()=>{clearInterval(id);document.removeEventListener('visibilitychange',vis);};
  },[]);
  useEffect(()=>{if(!data.nextUnlock){setCountdown('Tutte le fermate sono arrivate. Buon Natale!');return;}const tick=()=>{const left=Date.parse(data.nextUnlock)-anchor.current.server-(performance.now()-anchor.current.local);if(left<=0){setCountdown('La prossima fermata sta aprendo…');return;}const s=Math.floor(left/1000);setCountdown(`${String(Math.floor(s/3600)).padStart(2,'0')} : ${String(Math.floor(s/60)%60).padStart(2,'0')} : ${String(s%60).padStart(2,'0')}`);};tick();const id=setInterval(tick,1000);return()=>clearInterval(id);},[data.nextUnlock]);
  useEffect(()=>{if(!data.nextUnlock)return;const remaining=Date.parse(data.nextUnlock)-anchor.current.server-(performance.now()-anchor.current.local);const timer=setTimeout(refresh,Math.max(500,Math.min(remaining+500,86400000)));return()=>clearTimeout(timer);},[data.nextUnlock]);
  useEffect(()=>{if(content&&!dialog.current?.open)dialog.current?.showModal();},[content]);
  useEffect(()=>{
    const day=pendingStop.current;
    if(p&&day!==null){
      pendingStop.current=null;
      setRequestedStop(null);
      void openStop(day);
    }
  },[p?.ticket_id]);
  function askForTicket(day:number){
    pendingStop.current=day;
    setRequestedStop(day);
    history.replaceState(null,'',`?fermata=${day}#biglietto`);
    ticketHeading.current?.focus();
  }
  async function openStop(day:number,current=data){
    setNotice('');
    if(!current.profile){askForTicket(day);return;}
    setBusy(true);
    lastFocus.current=document.getElementById(`av-door-${day}`);
    try{
      const stop=await api(`/fermate/${day}`);
      setContent(stop.content);
      history.replaceState(null,'',`?fermata=${day}`);
      const saved=await api(`/fermate/${day}`,{});
      const previousCount=current.profile.visited.length;
      const badge=BADGES.find(b=>b.count>previousCount&&b.count<=saved.profile.visited.length);
      if(badge)setCelebrate(badge.title);
      setData((old:any)=>({...old,profile:saved.profile}));
    }catch(error){
      if(error instanceof AdventApiError&&error.status===401){
        dialog.current?.close();
        setContent(null);
        await refresh();
        askForTicket(day);
        return;
      }
      const opensAt=error instanceof AdventApiError?error.opensAt:undefined;
      setNotice((error as Error).message+(opensAt?` Apre il ${openingDate(opensAt)} alle 00:00 (ora italiana).`:''));
      if(opensAt)document.getElementById('av-notice')?.focus();
    }finally{setBusy(false);}
  }
  function close(){dialog.current?.close();setContent(null);history.replaceState(null,'','/avvento');lastFocus.current?.focus();}
  async function action(fn:()=>Promise<any>){setBusy(true);setNotice('');try{await fn();}catch(e){setNotice((e as Error).message);}finally{setBusy(false);}}
  async function continueWithTicket(next:any,message:string){
    updateStatus(next);
    const day=pendingStop.current;
    pendingStop.current=null;
    setRequestedStop(null);
    if(day!==null){await openStop(day,next);return;}
    setNotice(message);
  }
  async function saveProfile(){
    await api('/profilo',{name,reminders,news,privacyRead});
    await continueWithTicket(await api(''),'Il tuo biglietto è pronto. Buon viaggio!');
  }
  async function submitTicket(){
    if(data.authenticated){await saveProfile();return;}
    if(!sent){
      await api('/auth',{action:'send',email});
      setSent(true);
      setNotice('Ti abbiamo inviato un codice. Controlla anche la cartella spam.');
      return;
    }
    await api('/auth',{action:'verify',email,code});
    setSent(false);
    setCode('');
    const next=await api('');
    if(next.profile){await continueWithTicket(next,'Biglietto recuperato. Buon viaggio!');return;}
    updateStatus(next);
    if(!authMode){await saveProfile();return;}
    setNotice('Scegli il nome sul biglietto per completare il profilo.');
  }
  const requestedInfo=data.days.find((day:any)=>day.day===requestedStop);
  const stopAction=content?.cta;
  const hasStopAction=stopAction&&!/^https:\/\/(?:www\.)?ferrovialibera\.it\/avvento\/?$/i.test(stopAction.url);
  return <div className="av-app">
    <a className="av-skip" href="#fermate">Vai alle 24 fermate</a>
    <section className="av-hero" aria-labelledby="av-title">
      <img className="av-scenery" src="/avvento/2026/stazione.webp" alt="Illustrazione originale: il Pride Express illuminato in una stazione italiana immaginaria, tra neve, abeti e montagne." fetchPriority="high" width="1536" height="1024"/>
      <div className="av-snow" aria-hidden="true">✦<span>·</span><i>·</i></div>
      <div className="av-hero-copy"><p className="av-eyebrow">FerroViaLibera APS · Natale 2026</p><h1 id="av-title">L’Avvento<br/>sui <em>binari.</em></h1><p className="av-slogan">24 fermate. 24 sorprese.<br/>Un viaggio in cui nessuno resta a terra.</p><a className="av-button gold" href={p?'#fermate':'#biglietto'}>{p?'Continua il viaggio':'Sali sul Pride Express'}</a><p className="av-small">Un viaggio gratuito, aperto a tutte le persone.</p></div>
      <div className="av-route-label"><span>PRIDE EXPRESS</span><span>01 DICEMBRE — NATALE 2026</span></div>
    </section>
    <div className="av-container">
      <section id="biglietto" className="av-welcome">
        <div><p className="av-eyebrow">Il tuo posto è qui</p><h2 ref={ticketHeading} tabIndex={-1}>{p?`Bentornato, ${p.name}!`:'Il tuo viaggio verso Natale comincia qui.'}</h2>{!p&&requestedInfo&&<p role="status">Per aprire la fermata {requestedInfo.day}, ottieni o recupera il tuo biglietto gratuito.{!requestedInfo.available&&` La casella apre il ${openingDate(requestedInfo.opensAt)} alle 00:00 (ora italiana).`}</p>}<p>{p?'Il tuo viaggio verso Natale continua. Ogni fermata ti aspetta, anche se arrivi qualche giorno dopo.':'Sali a bordo del Pride Express! Ti aspettano 24 fermate tra treni, curiosità, giochi, diritti e sorprese. Ottieni il tuo biglietto gratuito e vivi insieme a noi il viaggio verso Natale.'}</p><p className="av-muted">Non serve conoscere tutte le locomotive. Basta la voglia di viaggiare insieme.</p></div>
        <div className="av-ticket-wrap">
          <div className="av-ticket" ref={ticket}><div className="av-ticket-head"><div><p className="av-eyebrow">Titolo di viaggio · Natale 2026</p><h3>Pride Express</h3></div><Logo/></div><div className="av-ticket-name">{p?.name||'Un posto per te'}</div><div className="av-ticket-details"><div><small>PARTENZA</small><strong>1 dicembre 2026</strong></div><div><small>DESTINAZIONE</small><strong>Natale 2026</strong></div><div><small>CLASSE</small><strong>Pride Express</strong></div><div><small>FERMATE / PREZZO</small><strong>24 / Gratuito</strong></div></div><div className="av-ticket-bottom"><div><div className="av-barcode" aria-hidden="true"/><small>{p?.ticket_id||'IL TUO BIGLIETTO TI ASPETTA'}</small></div><span>Un viaggio in cui<br/>nessuno resta a terra.</span></div><p className="av-ticket-url">ferrovialibera.it/avvento</p></div>
          {p?<ExportImage key={p.ticket_id} getNode={()=>ticket.current} filename="pride-express-biglietto" label="Apri immagine del biglietto" buttonClass="av-button"/>:!data.registrationEnabled?<div className="av-launch-note"><strong>Biglietti momentaneamente indisponibili.</strong><p>Puoi consultare il tabellone. Per aprire le fermate, torna quando sarà possibile ottenere o recuperare il tuo biglietto.</p><a href="#fermate">Vedi il tabellone</a></div>:<form className="av-form" onSubmit={e=>{e.preventDefault();void action(submitTicket);}}>
            {(!authMode||data.authenticated)&&<label>Nome sul biglietto<input autoComplete="given-name" maxLength={60} required value={name} onChange={e=>setName(e.target.value)}/></label>}
            {!data.authenticated&&<label>Indirizzo e-mail<input autoComplete="email" type="email" maxLength={254} required value={email} onChange={e=>setEmail(e.target.value)} readOnly={sent}/></label>}
            {!data.authenticated&&<p className="av-small av-muted">Usiamo l’indirizzo per verificare l’accesso. <a href="/avvento/privacy" target="_blank" rel="noreferrer">Informativa privacy</a>.</p>}
            {sent&&!data.authenticated&&<label>Codice ricevuto via e-mail<input autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6,10}" required value={code} onChange={e=>setCode(e.target.value)}/></label>}
            {(!authMode||data.authenticated)&&<><label className="av-check"><input type="checkbox" required checked={privacyRead} onChange={e=>setPrivacyRead(e.target.checked)}/><span>Ho letto l’<a href="/avvento/privacy" target="_blank" rel="noreferrer">informativa privacy</a>.</span></label><label className="av-check"><input type="checkbox" checked={reminders} onChange={e=>setReminders(e.target.checked)}/><span>Avvisami via e-mail quando si apre una nuova fermata del calendario dell’Avvento.</span></label><label className="av-check"><input type="checkbox" checked={news} onChange={e=>setNews(e.target.checked)}/><span>Desidero ricevere notizie sulle future iniziative di FerroViaLibera APS.</span></label></>}
            <button disabled={busy} className="av-button">{data.authenticated?'Crea il biglietto':sent?'Verifica il codice':'Ottieni il tuo biglietto'}</button><button type="button" className="av-link" onClick={()=>{setAuthMode(!authMode);setSent(false);}}>{authMode?'È la tua prima volta? Sali a bordo.':'Hai già un biglietto? Riprendi il tuo viaggio.'}</button>
          </form>}
        </div>
      </section>
      <div id="av-notice" tabIndex={-1} className="av-notice" role="status" aria-live="polite">{busy?'Un momento, il capotreno è al lavoro…':notice}</div>
      {celebrate&&<div className="av-celebrate" role="status"><span aria-hidden="true">✦</span> Nuovo badge: <strong>{celebrate}</strong><button onClick={()=>setCelebrate('')} aria-label="Chiudi annuncio badge">×</button></div>}
      <section id="fermate" className="av-calendar" aria-labelledby="av-stops"><div className="av-section-top"><div><p className="av-eyebrow">Dal 1° al 24 dicembre</p><h2 id="av-stops">Una finestra,<br/>una sorpresa.</h2></div><div className="av-countdown"><span>{data.nextUnlock?'PROSSIMA FERMATA TRA':'DESTINAZIONE RAGGIUNTA'}</span><strong aria-live="off">{countdown}</strong><small>Ogni giorno alle 00:00 · ora italiana</small></div></div>
        <p className="av-muted">{p?'Scegli una casella disponibile e scopri dove ci porta il viaggio.':'Scegli una fermata per ottenere o recuperare il biglietto gratuito.'}</p>
        <div className="av-grid">{data.days.map((d:any)=><button key={d.day} id={`av-door-${d.day}`} className={`av-door ${d.available?'available':'locked'} ${d.today?'today':''} ${visited.includes(d.day)?'visited':''}`} onClick={()=>openStop(d.day)} disabled={busy} aria-label={`Fermata ${d.day}, ${visited.includes(d.day)?'già visitata':d.available?'disponibile':`apre il ${d.day} dicembre alle 00:00`}${d.today?', oggi':''}`}><span className="av-door-top">{d.today?'OGGI':visited.includes(d.day)?'VISITATA':d.available?'SALI A BORDO':'DICEMBRE'}</span><span className="av-number">{String(d.day).padStart(2,'0')}</span><span className="av-door-bottom">{visited.includes(d.day)?'✓':d.available?(p?'Apri':'Con biglietto'):<svg width="14" height="16" viewBox="0 0 16 18" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><rect x="3" y="8" width="10" height="8" rx="2"/><path d="M5 8V5a3 3 0 016 0v3"/></svg>}{p?.games?.some((g:any)=>g.day===d.day&&g.completed)?' · Gioco completato':''}</span></button>)}</div>
        <p className="av-small av-center">Le fermate precedenti restano aperte. Qui nessuno perde il treno.</p>
      </section>
      <section id="viaggio" className="av-profile" aria-labelledby="viaggio-title"><div className="av-section-top"><div><p className="av-eyebrow">Il viaggio conta, ogni fermata anche</p><h2 id="viaggio-title">Piccole conquiste.<br/>Grandi sorrisi.</h2></div>{p&&<strong>Hai visitato {visited.length} fermate su 24.</strong>}</div>
        {p&&<><progress max={24} value={visited.length} aria-label={`${visited.length} fermate visitate su 24`}/><p>{p.games.filter((g:any)=>g.completed).length} giochi completati · Prossimo riconoscimento: {BADGES.find(b=>b.count>visited.length)?.title||'Hai conquistato tutti i badge!'}</p></>}
        <div className="av-badges">{BADGES.map((b,i)=><div key={b.count} className={`av-badge ${visited.length>=b.count?'earned':''}`}><div aria-hidden="true">{['Ⅰ','Ⅴ','Ⅹ','ⅩⅤ','ⅩⅩ','★'][i]}</div><h3>{b.title}</h3><p>{b.text}</p><small>{visited.length>=b.count?'✓ Conquistato':`${b.count} ${b.count===1?'fermata':'fermate'}`}</small>{visited.length>=b.count&&<ExportImage getNode={button=>button.closest<HTMLElement>('.av-badge')} filename={`badge-${b.count}`} label="Apri immagine del badge" buttonClass="av-link"/>}<span className="av-badge-brand"><img src="/immagini/logo-fvl.png" width="28" height="28" alt=""/>ferrovialibera.it/avvento</span></div>)}</div>
      </section>
      {p&&visited.length===24&&<section><div ref={diploma} className="av-diploma"><Logo/><p className="av-eyebrow">Pride Express · Edizione Natale 2026</p><h2>Diploma ufficiale di<br/>Capotreno del Natale 2026</h2><h3>{p.name}</h3><p>FerroViaLibera APS conferisce a {p.name} il titolo simbolico di Capotreno del Natale 2026, per aver accompagnato il Pride Express attraverso tutte le sue 24 fermate, condividendo un viaggio fatto di cultura ferroviaria, curiosità, inclusione e solidarietà.</p><img src="/avvento/2026/stazione.webp" alt="Illustrazione del Pride Express in una stazione innevata"/><p>{new Date(p.completed_at).toLocaleDateString('it-IT',{timeZone:'Europe/Rome'})} · Un viaggio in cui nessuno resta a terra.</p><strong>Riconoscimento ludico e simbolico: non costituisce una qualifica professionale.</strong><p>ferrovialibera.it/avvento</p></div><button className="av-button" onClick={()=>action(async()=>{await download(diploma.current,'diploma-capotreno-natale-2026');await api('/profilo',{action:'diploma'});})}>Scarica il diploma</button> <button className="av-button" onClick={()=>action(async()=>{await exportDiplomaStory(p.name,p.completed_at);await api('/profilo',{action:'diploma'});})}>Versione Storie Instagram</button> <button className="av-button" onClick={()=>action(async()=>{if(diploma.current)await exportDiplomaPdf(diploma.current);await api('/profilo',{action:'diploma'});})}>Scarica PDF</button></section>}
      {p&&<section className="av-preferences"><h2>Il tuo viaggio, le tue scelte.</h2><label className="av-check"><input type="checkbox" checked={p.reminders} onChange={e=>action(async()=>{await api('/profilo',{name:p.name,reminders:e.target.checked,news:p.news});await refresh();})}/>Promemoria quotidiani dell’Avvento</label><label className="av-check"><input type="checkbox" checked={p.news} onChange={e=>action(async()=>{await api('/profilo',{name:p.name,reminders:p.reminders,news:e.target.checked});await refresh();})}/>Notizie sulle future iniziative associative</label><button className="av-link" onClick={()=>action(async()=>{await api('/auth',{action:'logout'});await refresh();})}>Esci dal tuo viaggio</button><button className="av-link" onClick={()=>setDeleting(true)}>Elimina il profilo Avvento</button>{deleting&&<div><p>Eliminare biglietto, progressi e preferenze Avvento? L’operazione è definitiva.</p><button className="av-button" onClick={()=>action(async()=>{const r=await api('/profilo',{action:'delete'});await refresh();setDeleting(false);setNotice(r.message);})}>Conferma eliminazione</button><button className="av-link" onClick={()=>setDeleting(false)}>Annulla</button></div>}</section>}
      <section className="av-outro"><p className="av-eyebrow">Il Natale è più bello, insieme</p><h2>C’è posto anche<br/>per chi vuoi tu.</h2><p>Invita una persona a salire sul Pride Express.</p><button className="av-button gold" onClick={()=>action(async()=>setNotice(await share('L’Avvento sui binari')))}>Condividi il viaggio</button><a href="https://www.instagram.com/ferrovialibera/" target="_blank" rel="noreferrer" className="av-link">Segui FerroViaLibera su Instagram</a><p><a href="/avvento/privacy">Privacy dell’iniziativa</a> · <a href="/negozio/calendario-2027">Scopri I Binari del Tempo 2027</a></p></section>
    </div>
    <dialog ref={dialog} aria-labelledby="av-dialog-title" className="av-dialog" onCancel={e=>{e.preventDefault();close();}} onClick={e=>{if(e.target===e.currentTarget)close();}}><div className="av-dialog-inner"><button autoFocus className="av-close" onClick={close} aria-label="Chiudi fermata">×</button>{content&&<><p className="av-eyebrow">Fermata {content.day} · {content.category}</p><h2 id="av-dialog-title">{content.title}</h2>{content.paragraphs.map((t,i)=><p key={i}>{t}</p>)}{!content.game&&content.images?.map(im=><a key={im.key} href={`/api/avvento/assets/${content.day}/${im.key}`} download><img src={`/api/avvento/assets/${content.day}/${im.key}`} alt={im.alt}/><span>Scarica l’immagine</span></a>)}{content.imageCredits?.map((credit:any)=><p key={credit.key} className="av-small">{credit.credit} <a href={credit.licenseUrl} target="_blank" rel="noreferrer">Licenza</a> · <a href={credit.sourceUrl} target="_blank" rel="noreferrer">Fonte originale</a></p>)}{content.game&&<Games key={content.day} day={content.day} game={{...content.game,credits:content.imageCredits}} authenticated={!!p} onSaved={refresh}/>}<div className="av-dialog-actions">
      {hasStopAction&&<a className="av-button" href={stopAction.url}>{stopAction.label}</a>}
      <button className="av-button" onClick={()=>action(async()=>setNotice(await share(content.title,content.day)))}>Condividi questa fermata</button>
    </div>{content.sources.length>0&&<div className="av-sources"><h3>Fonti e approfondimenti</h3><ul>{content.sources.map(s=><li key={s.url}><a href={s.url} target="_blank" rel="noreferrer">{s.title}</a></li>)}</ul></div>}<p role="status" aria-live="polite">{notice}</p>{celebrate&&<p role="status">✦ Nuovo badge: <strong>{celebrate}</strong></p>}<p className="av-small">FerroViaLibera APS · ferrovialibera.it/avvento</p></>}</div></dialog>
  </div>;
}

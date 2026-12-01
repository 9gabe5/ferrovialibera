import { registrationEnabled } from '@/lib/avvento/server';

export const metadata = { title: 'Privacy dell’Avvento | FerroViaLibera' };
export const dynamic = 'force-dynamic';

export default function Privacy() {
  return <article className="mx-auto max-w-3xl space-y-5 px-5 py-12 leading-relaxed [&_a]:underline [&_h2]:text-2xl [&_h2]:font-bold">
    <a href="/avvento" className="text-accento">Torna al Pride Express</a>
    <h1 className="text-4xl font-bold">Informativa privacy dell’Avvento</h1>
    <p className="text-sm">Versione del 1° dicembre 2026</p>
    {!registrationEnabled() && <p className="border border-accento p-4">Il tabellone resta consultabile. I biglietti personali sono momentaneamente indisponibili.</p>}
    <h2>Chi tratta i tuoi dati</h2>
    <p>Il titolare del trattamento è FerroViaLibera APS. Per qualsiasi richiesta puoi scrivere a <a href="mailto:info@ferrovialibera.it">info@ferrovialibera.it</a>. Questa informativa riguarda «L’Avvento sui binari 2026» e integra l’<a href="/privacy">informativa generale del sito</a>.</p>
    <h2>Dati, finalità e basi giuridiche</h2>
    <ul className="list-disc space-y-3 pl-6">
      <li><strong>Biglietto e calendario personale.</strong> Usiamo il nome scelto, l’e-mail verificata, gli identificativi casuali di account e biglietto, la data di registrazione e i progressi. Fermate aperte, partite, punteggi dei quiz ferroviari e riconoscimenti servono a riprendere il viaggio su altri dispositivi. La base giuridica è l’erogazione del servizio richiesto, art. 6, par. 1, lett. b del GDPR.</li>
      <li><strong>Sicurezza.</strong> Usiamo informazioni tecniche di connessione e registrazioni degli eventi strettamente necessarie a limitare abusi e a proteggere il servizio. La base giuridica è il legittimo interesse alla sicurezza, art. 6, par. 1, lett. f.</li>
      <li><strong>Comunicazioni facoltative.</strong> Per promemoria e notizie future usiamo nome, e-mail, preferenza e data della scelta o della revoca. Registriamo gli esiti tecnici necessari agli invii. La base giuridica è il consenso specifico e separato, art. 6, par. 1, lett. a.</li>
    </ul>
    <p>Puoi consultare il tabellone e gli orari senza fornire nome o e-mail. Per aprire le fermate serve un biglietto gratuito. Per ottenerlo scegli un nome e verifichi il tuo indirizzo e-mail, che ti permette anche di recuperarlo. L’e-mail resta nel sistema di accesso. Le risposte del test «Quale treno sei?» e le selezioni del bingo restano nel browser. La partecipazione non comporta adesione all’associazione o alla newsletter. Non chiediamo né deduciamo dati sull’orientamento sessuale, sull’identità di genere o altre caratteristiche sensibili.</p>
    <h2>Le tue preferenze</h2>
    <p>Le caselle per i promemoria e per le notizie future sono distinte e partono vuote. I promemoria sono programmati alle 8:00, ora italiana, sino al 24 dicembre 2026. Gli orari effettivi e la frequenza possono variare in base alla capacità del servizio e-mail. Puoi cambiare scelta dall’area personale e disattivare ogni promemoria dal collegamento nelle e-mail. La revoca ha effetto sugli invii futuri e lascia disponibile il biglietto. Le notizie future richiedono un’adesione separata.</p>
    <h2>Condivisione</h2>
    <p>I biglietti, i badge, i risultati e i diplomi che scegli di condividere possono mostrare il nome scelto, un riconoscimento o un identificativo casuale del biglietto. Non includono l’e-mail, credenziali o token. Chi riceve un’immagine può salvarla. Il diploma è un riconoscimento ludico e simbolico.</p>
    <h2>Accessi e fornitori</h2>
    <p>Accedono ai dati le persone autorizzate da FerroViaLibera APS e i fornitori necessari al servizio. Usiamo Supabase per accesso e database (regione UE, Irlanda), Vercel per l’hosting e Resend per il recapito dei messaggi. Le statistiche dell’Avvento sono aggregate. Non pubblichiamo classifiche individuali.</p>
    <p>I fornitori possono trattare dati fuori dallo Spazio economico europeo secondo i rispettivi accordi e meccanismi di trasferimento. Per conoscere le garanzie applicabili e chiederne copia, scrivi a <a href="mailto:info@ferrovialibera.it">info@ferrovialibera.it</a>. Consulta gli accordi pubblici di <a href="https://supabase.com/legal/customer-resources/data-processing-addendum">Supabase</a>, <a href="https://vercel.com/legal/dpa">Vercel</a> e <a href="https://resend.com/legal/dpa">Resend</a>.</p>
    <h2>Conservazione</h2>
    <p>Il calendario personale e i progressi dell’edizione 2026 restano disponibili fino al 31 gennaio 2027, per permettere di completare il viaggio e scaricare il diploma. Dopo quella data l’associazione cancella o anonimizza questi dati. I contenuti editoriali possono essere riproposti senza mantenere i dati del tuo profilo.</p>
    <p>Per le richieste di accesso non completate i dati applicativi sono cancellati entro sette giorni. I log tecnici dell’Avvento sono conservati fino a 30 giorni, salvo necessità documentate in caso di incidente. Conserviamo l’eventuale adesione alle notizie future fino a 24 mesi e la prova minima delle scelte fino a 24 mesi dalla cessazione. Le copie di sicurezza scadono secondo il ciclo dei fornitori e sono riservate ai ripristini. L’associazione applica nuovamente le cancellazioni dopo un ripristino.</p>
    <h2>I tuoi diritti</h2>
    <p>Puoi eliminare il profilo dell’Avvento nell’area personale. Per accesso, rettifica, cancellazione, limitazione e, quando applicabili, portabilità e opposizione, scrivi a <a href="mailto:info@ferrovialibera.it">info@ferrovialibera.it</a>. Puoi anche proporre reclamo al <a href="https://www.garanteprivacy.it/home/diritti/come-agire-per-tutelare-i-nostri-dati-personali">Garante per la protezione dei dati personali</a>. Non adottiamo decisioni automatizzate con effetti giuridici o analogamente significativi.</p>
    <h2>Sessioni e cookie</h2>
    <p>Usiamo cookie tecnici riservati all’API dell’Avvento, trasmessi su HTTPS e accessibili al server. <code>avvento_access</code> dura per il tempo di validità del token e <code>avvento_refresh</code> dura 30 giorni. L’uscita rimuove i cookie di questo browser. L’Avvento non aggiunge tracciamento pubblicitario o pixel nelle e-mail. Consulta la <a href="/cookie">Cookie Policy</a>.</p>
  </article>;
}

# L’Avvento sui binari 2026

La pagina `/avvento` usa il sito Next.js esistente. I testi delle 24 fermate e le soluzioni dei giochi vivono in Supabase. Il browser riceve i contenuti di una fermata dopo le 00:00 in Europe/Rome e solo con un biglietto valido per l’edizione. Il tabellone e il conto alla rovescia sono visibili senza biglietto. Le API rispondono senza cache e controllano data e autorizzazioni prima di leggere il contenuto. Le sole immagini pubbliche dell’iniziativa sono il marchio originale e l’illustrazione della pagina.

## Gestire le fermate

1. Accedi al pannello del sito in `/admin`, quindi apri **Avvento 2026**.
2. Scegli la fermata. Puoi cambiare il testo, l’indizio breve e altre informazioni nella scheda JSON. `paragraphs` è l’elenco dei paragrafi, `teaser` è l’indizio e `sources` raccoglie i collegamenti alle fonti. Ogni fonte contiene `title` e `url`.
3. Per aggiungere una fotografia, caricala dalla scheda della fermata e inserisci chiave e testo alternativo in `images`. Aggiungi attribuzione e licenza se necessarie. Per le fotografie della community usa solo materiale autorizzato.
4. Usa l’anteprima riservata e scegli **Pronta per la pubblicazione**. L’indicatore non anticipa la data. Il contenuto rimane accessibile dopo Natale.
5. La schermata iniziale raccoglie statistiche aggregate. I progressi individuali non sono visibili al pubblico. Per richieste sui dati usa il canale privacy dell’associazione e verifica la persona prima di procedere. La cancellazione autonoma rimuove i dati dell’Avvento. La rimozione dell’identità Supabase richiede una verifica delle altre funzionalità eventualmente collegate.

## Configurazione e lancio

Usare lo stesso progetto Supabase e Vercel del sito. La migrazione `supabase/avvento-schema.sql` si limita alle tabelle e alle risorse dell’Avvento. Il dossier editoriale si conserva fuori da Git. Per un’importazione da una postazione autorizzata usare `node scripts/import-avvento.mjs` con `AVVENTO_PRIVATE_DOSSIER` impostata sul percorso della cartella privata, `NEXT_PUBLIC_SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` già provisionate in un ambiente sicuro. Il caricamento salva le immagini nel bucket privato, poi l’indice e i contenuti. Le immagini del dossier 2026 possono essere caricate anche come WebP con `supabase/avvento-media.sql` e i file riservati di importazione. Entrambi i percorsi applicano lo sblocco lato server. Non copiare il dossier in `public/` o in un repository pubblico.

| Impostazione | Scopo |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Connessione esistente e verifica codici Supabase Auth |
| `SUPABASE_SERVICE_ROLE_KEY` | Accesso esclusivo del server a contenuti e dati dell’Avvento |
| `ADMIN_PASSWORD` | Accesso al pannello amministrativo esistente |
| `RESEND_API_KEY`, `NOTIFICA_FROM` | Invio dei codici e, se approvati, dei promemoria |
| `AVVENTO_REGISTRATION_ENABLED`, `AVVENTO_AUTH_VERIFIED`, `AVVENTO_PRIVACY_VERSION` | Abilitazione dei biglietti dopo test e approvazione |
| `AVVENTO_DAILY_OTP_CAP` | Limite giornaliero globale dei codici, predefinito a zero |
| `AVVENTO_REMINDERS_ENABLED`, `AVVENTO_DAILY_REMINDER_CAP` | Attivazione e limite approvato dei promemoria, predefinito a zero |
| `CRON_SECRET`, `AVVENTO_UNSUBSCRIBE_SECRET` | Segreti del processo di invio e dei collegamenti di revoca |

Per attivare i biglietti, pubblicare l’informativa completa approvata dall’associazione e aggiornare nello stesso intervento la versione impostata in `src/lib/avvento/server.ts`. Verificare su ambiente protetto il recapito del codice, la sessione e il recupero su un altro dispositivo. Usare due identità di test per verificare l’isolamento dei progressi, revoca dei consensi, cancellazione e recupero dei badge. Impostare poi i tre interruttori della registrazione e il limite dei codici in base alla quota concordata. Applicare le regole di conservazione approvate, anche all’identità Auth quando non serve ad altre funzionalità.

Attivare i promemoria solo dopo approvazione e verifica del recapito, delle quote condivise con il sito, della disiscrizione e del piano Vercel. Il percorso `/api/avvento/promemoria` accetta il segreto del processo pianificato e invia solo tra le 08:00 e le 08:59 in Italia dal 1° al 24 dicembre 2026. La pianificazione proposta è `0 7 1-24 12 *` in UTC. Il codice impone un tetto operativo di 80 invii a esecuzione. La pianificazione è definita in `vercel.json`. A dicembre l’orario effettivo può essere entro le 08:59, secondo la precisione del piano Vercel. Il tetto di produzione riserva 40 invii per i codici e 30 per i promemoria, mantenendo margine per il negozio. Se le adesioni superano il tetto, il gruppo di destinatari ruota. Le notizie future rimangono un consenso separato, senza integrazione automatica con una newsletter.

## Verifiche e riuso

Avviare `node scripts/test-avvento.cjs` per le date, il contenuto pubblico e le regole dei giochi. Impostando `AVVENTO_PRIVATE_DOSSIER` si validano anche tutte le schede e i file. Per verificare la compilazione usare `npm run build`. Le simulazioni temporali sono nei test. Il server pubblico usa l’orologio del server.

Per il 2027, conservare le righe dell’edizione 2026 secondo le regole concordate. Creare le nuove schede con `edition=2027` e un prefisso 2027 per le immagini. Aggiornare anno, testi, badge e calendario in `src/lib/avvento/calendar.ts`, i testi e le immagini in `src/app/avvento`, banner, metadati, export, testi e-mail e materiali social. Se entrambe le edizioni devono restare navigabili, esporre un percorso archivio distinto e scegliere l’edizione dal percorso mediante un elenco server esplicito. Oggi il percorso pubblico mostra una sola edizione alla volta.

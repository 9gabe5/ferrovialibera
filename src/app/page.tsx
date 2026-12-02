import { ANNO_TESSERAMENTO } from "@/app/tesseramento/anno";
import Image from "next/image";
import Link from "next/link";
import { supabasePublic } from "@/lib/supabase";
import Tabellone from "@/components/Tabellone";

export const revalidate = 300;

async function prossimiEventi() {
  try {
    const { data } = await supabasePublic
      .from("eventi")
      .select("id, titolo, data_inizio, luogo, binario, registrazione_aperta")
      .eq("pubblicato", true)
      .gte("data_inizio", new Date().toISOString())
      .order("data_inizio", { ascending: true });
    return data ?? [];
  } catch {
    return [];
  }
}

export default async function Home() {
  const eventi = await prossimiEventi();
  const avventoConcluso = new Date() >= new Date("2026-12-25T00:00:00+01:00");

  return (
    <div className="home-shell">
      <section className="home-advent" aria-labelledby="avvento-in-home">
        <div className="home-advent-copy">
          <h2 id="avvento-in-home">L’Avvento sui binari</h2>
          <p>{avventoConcluso
            ? "Il Pride Express è arrivato a Natale. Recupera tutte le 24 fermate."
            : "24 fermate, 24 sorprese. Scopri la fermata di oggi."}</p>
        </div>
        <Link href="/avvento" className="btn btn-accento">Apri il calendario</Link>
        <div className="home-advent-art">
          <Image src="/avvento/2026/stazione.webp" alt="" fill sizes="(min-width: 860px) 202px, 30vw" />
        </div>
      </section>

      <section className="home-calendar" aria-labelledby="calendario-in-home">
        <div>
          <p className="home-kicker">Calendario 2027 di FerroViaLibera APS</p>
          <h2 id="calendario-in-home">I Binari del Tempo</h2>
          <p className="home-intro">Dodici stazioni italiane, ieri e oggi. Il ricavato sostiene FerroViaLibera APS.</p>
          <p className="home-price">A3 da parete · 10 € <span aria-hidden="true">/</span> A5 da tavolo · 5 €</p>
          <div className="home-actions">
            <Link href="/negozio/calendario-2027#preordina" className="btn btn-accento">Preordina il calendario</Link>
            <Link href="/negozio" className="btn btn-bordo">Negozio</Link>
          </div>
        </div>
        <Link href="/negozio/calendario-2027" className="home-calendar-cover">
          <Image src="/immagini/calendario-2027/copertina.webp" width={1000} height={1250}
            sizes="(min-width: 640px) 174px, 112px"
            alt="Scopri il calendario I Binari del Tempo 2027" className="h-auto w-full" />
        </Link>
      </section>

      <section className="home-renewal" aria-labelledby="rinnovo-in-home">
        <div>
          <h2 id="rinnovo-in-home">Rinnova la tua tessera</h2>
          <p className="home-intro">Sei già socio o socia? Continua il viaggio con FerroViaLibera.</p>
        </div>
        <Link href="/rinnovo" className="btn btn-accento">Vai al rinnovo</Link>
      </section>

      <section className="home-hero" aria-labelledby="titolo-home">
        <div className="home-hero-copy">
          <p className="home-kicker">Associazione di personale ferroviario</p>
          <h1 id="titolo-home">Per una ferrovia <em>libera da discriminazioni.</em></h1>
          <p className="home-intro">Lavoriamo per un settore ferroviario pienamente inclusivo, dove ogni persona possa essere sé stessa, in cabina, in officina e in stazione.</p>
          <div className="home-actions">
            <Link href="/tesseramento" className="btn btn-accento">Unisciti a noi</Link>
            <Link href="/eventi" className="btn btn-bordo">Prossimi eventi</Link>
          </div>
        </div>
        <div className="home-hero-photo">
          <Image
            src="https://static.wixstatic.com/media/a7f111_6807dc9654da477caad3dff6c3019ddd~mv2.jpeg"
            alt="Il gruppo di FerroViaLibera a Firenze"
            fill priority sizes="(min-width: 1200px) 550px, (min-width: 860px) 48vw, 100vw"
            className="home-hero-image"
          />
        </div>
      </section>

      <section className="home-story" aria-labelledby="chi-siamo">
        <div>
          <h2 id="chi-siamo">Chi siamo</h2>
          <p className="home-intro">
            Nel giugno del 2023, durante il Pride Month, FerroViaLibera è nata con l&apos;obiettivo
            di promuovere l&apos;uguaglianza e i diritti LGBTQ+ nel settore ferroviario. Attraverso
            incontri, campagne di sensibilizzazione e collaborazioni con aziende del settore,
            l&apos;associazione lavora per garantire un ambiente di lavoro libero da discriminazioni
            e pienamente inclusivo.
          </p>
          <div className="home-actions">
            <Link href="/su-di-noi" className="btn btn-bordo">La nostra storia</Link>
            <Link href="/statuto" className="btn btn-bordo">Lo Statuto</Link>
          </div>
        </div>
        <dl className="home-stats">
          {[
            { n: "dal 2023", t: "In viaggio insieme" },
            { n: "120+", t: "Persone tesserate" },
            { n: "6", t: "Progetti attivi" },
            { n: "Tutta Italia", t: "Da nord a sud" },
          ].map(({ n, t }) => (
            <div key={t}>
              <dt>{t}</dt>
              <dd>{n}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="home-departures" aria-labelledby="prossime-partenze">
        <div className="home-departures-head">
          <h2 id="prossime-partenze">Prossime partenze</h2>
          <Link href="/eventi" className="btn btn-bordo">Tutti gli eventi</Link>
        </div>
        {eventi.length === 0 ? (
          <p className="home-intro">Nessuna partenza in programma. Torna presto!</p>
        ) : (
          <Tabellone eventi={eventi} />
        )}
      </section>

      <section className="home-join" aria-labelledby="unisciti">
        <h2 id="unisciti">Unisciti alla nostra causa</h2>
        <p className="home-intro">Cambiare il mondo in un luogo migliore inizia da noi stessi.</p>
        <div className="home-actions">
          <Link href="/tesseramento" className="btn btn-accento">Tesseramento {ANNO_TESSERAMENTO}</Link>
          <Link href="/rinnovo" className="btn btn-bordo">Rinnova la tessera</Link>
        </div>
        <p className="mt-5 text-pietrisco">
          Sei già tesseratə? <Link href="/tessera" className="text-accento underline font-semibold">Scarica la tua tessera digitale</Link>
        </p>
      </section>
    </div>
  );
}

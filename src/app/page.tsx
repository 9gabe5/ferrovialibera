import Image from "next/image";
import Link from "next/link";
import { supabasePublic } from "@/lib/supabase";

export const revalidate = 300;

async function prossimiEventi() {
  try {
    const { data } = await supabasePublic
      .from("eventi")
      .select("id, titolo, data_inizio, luogo, binario")
      .eq("pubblicato", true)
      .gte("data_inizio", new Date().toISOString())
      .order("data_inizio", { ascending: true })
      .limit(4);
    return data ?? [];
  } catch {
    return [];
  }
}

export default async function Home() {
  const eventi = await prossimiEventi();

  return (
    <>
      <section className="bg-[#103d39] text-white" aria-label="Calendario dell’Avvento">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-5">
          <p className="font-display font-semibold">{new Date() >= new Date("2026-12-25T00:00:00+01:00") ? "Il Pride Express è arrivato a Natale. Recupera tutte le 24 fermate." : "Il treno dell’Avvento è partito! 24 fermate, 24 sorprese. Scopri quella di oggi."}</p>
          <Link href="/avvento" className="rounded bg-[#edc783] px-5 py-3 font-bold text-[#103d39]">Apri il calendario</Link>
        </div>
      </section>
      <section className="bg-pastello" aria-labelledby="calendario-in-home">
        <div className="mx-auto grid max-w-6xl items-center gap-6 px-4 py-8 sm:grid-cols-[1fr_9rem] md:grid-cols-[1fr_13rem] md:gap-10 md:py-10">
          <div>
            <p className="font-display text-sm font-bold uppercase tracking-wide text-accento">Calendario 2027 di FerroViaLibera APS</p>
            <h1 id="calendario-in-home" className="mt-2 font-display text-4xl font-black leading-tight md:text-5xl">I Binari del Tempo</h1>
            <p className="mt-3 max-w-xl text-lg">Dodici stazioni italiane, ieri e oggi. Il ricavato sostiene FerroViaLibera APS.</p>
            <p className="mt-3 font-semibold">A3 da parete · 10 € <span aria-hidden="true"> / </span> A5 da tavolo · 5 €</p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link href="/negozio/calendario-2027#preordina" className="btn btn-accento">Preordina il calendario</Link>
              <Link href="/negozio" className="btn btn-bordo">Negozio</Link>
            </div>
          </div>
          <Link href="/negozio/calendario-2027" aria-label="Scopri il calendario I Binari del Tempo" className="w-full max-w-[12rem] sm:justify-self-end md:max-w-none">
            <Image src="/immagini/calendario-2027/copertina.webp" width={1000} height={1250} sizes="(min-width: 768px) 208px, (min-width: 640px) 144px, 192px" priority alt="Copertina del calendario I Binari del Tempo 2027" className="h-auto w-full border border-accento/20" />
          </Link>
        </div>
        <div className="filetto" aria-hidden="true" />
      </section>

      {/* HERO: cartello di stazione */}
      <section className="cartello">
        <div className="max-w-6xl mx-auto px-4 py-20 md:py-28">
          <p className="font-mono text-sm normal-case tracking-normal text-antracite/60 mb-4">
            Associazione di personale ferroviario · fondata nel 2023
          </p>
          <h2 className="text-4xl md:text-6xl leading-tight">
            Per una ferrovia<br />libera da discriminazioni.
          </h2>
          <p className="mt-6 max-w-2xl normal-case tracking-normal font-body font-normal text-antracite/70 text-lg">
            Lavoriamo per un settore ferroviario pienamente inclusivo, dove ogni persona
            possa essere sé stessa — in cabina, in officina, in stazione e ovunque corra un binario.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/tesseramento" className="btn btn-accento">
              Unisciti a noi
            </Link>
            <Link href="/eventi" className="btn btn-bordo">
              Prossimi eventi
            </Link>
          </div>
        </div>
        <div className="filetto" aria-hidden="true" />
      </section>

      {/* CHI SIAMO */}
      <section className="max-w-6xl mx-auto px-4 py-16 grid gap-10 md:grid-cols-2 items-center">
        <div>
          <h2 className="font-display font-black text-3xl text-accento mb-4">👋 Chi siamo</h2>
          <p className="text-lg leading-relaxed">
            Nel giugno del 2023, durante il Pride Month, FerroViaLibera è nata con l&apos;obiettivo
            di promuovere l&apos;uguaglianza e i diritti LGBTQ+ nel settore ferroviario. Attraverso
            incontri, campagne di sensibilizzazione e collaborazioni con aziende del settore,
            l&apos;associazione lavora per garantire un ambiente di lavoro libero da discriminazioni
            e pienamente inclusivo.
          </p>
          <div className="mt-6 flex gap-3">
            <Link href="/su-di-noi" className="btn btn-bordo">La nostra storia</Link>
            <Link href="/statuto" className="btn btn-bordo">Lo Statuto</Link>
          </div>
        </div>
        <img
          src="https://static.wixstatic.com/media/a7f111_6807dc9654da477caad3dff6c3019ddd~mv2.jpeg"
          alt="Il gruppo di FerroViaLibera in stazione con la bandiera arcobaleno"
          className="w-full object-cover border-4 border-accento"
        />
      </section>

      {/* NUMERI */}
      <section className="bg-pastello">
        <div className="filetto-sottile" aria-hidden="true" />
        <div className="max-w-6xl mx-auto px-4 py-10 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          {[
            { e: "🌈", n: "dal 2023", t: "in viaggio insieme" },
            { e: "🎫", n: "120+", t: "persone tesserate" },
            { e: "🚂", n: "6", t: "progetti attivi" },
            { e: "🗺️", n: "tutta Italia", t: "da nord a sud" },
          ].map((x) => (
            <div key={x.t}>
              <div className="text-3xl" aria-hidden="true">{x.e}</div>
              <div className="font-display font-black text-xl text-accento mt-1">{x.n}</div>
              <div className="text-sm text-antracite/70">{x.t}</div>
            </div>
          ))}
        </div>
        <div className="filetto-sottile" aria-hidden="true" />
      </section>

      {/* TABELLONE PARTENZE */}
      <section className="bg-antracite text-white py-16">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-1 mb-6">
            <h2 className="font-display font-black text-3xl">
              🚉 Prossime partenze
            </h2>
            <Link href="/eventi" className="font-mono text-sm text-yellow-400 hover:underline">
              Tabellone completo →
            </Link>
          </div>
          {eventi.length === 0 ? (
            <p className="font-mono text-gray-400">Nessuna partenza in programma. Torna presto!</p>
          ) : (
            <ul className="font-mono divide-y divide-gray-700 border-y border-gray-700">
              {eventi.map((e) => (
                <li key={e.id}>
                  <Link href={`/eventi/${e.id}`} className="grid grid-cols-[auto_1fr_auto] gap-4 py-4 items-center hover:bg-gray-800 px-2 -mx-2">
                    <span className="text-yellow-400 font-semibold whitespace-nowrap">
                      {new Date(e.data_inizio).toLocaleDateString("it-IT", { day: "2-digit", month: "short" })}
                    </span>
                    <span className="uppercase tracking-wide truncate">{e.titolo}</span>
                    <span className="text-gray-400 text-sm hidden sm:block">{e.luogo}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* CTA TESSERAMENTO */}
      <section className="max-w-6xl mx-auto px-4 py-16 text-center">
        <h2 className="font-display font-black text-3xl md:text-4xl text-accento">
          💪 Unisciti alla nostra causa
        </h2>
        <p className="mt-3 text-lg text-pietrisco max-w-xl mx-auto">
          Cambiare il mondo in un luogo migliore inizia da noi stessi.
        </p>
        <div className="mt-6 flex justify-center gap-3 flex-wrap">
          <Link href="/tesseramento" className="btn btn-accento">Tesseramento 2026</Link>
          <Link href="/rinnovo" className="btn btn-bordo">Rinnova la tessera</Link>
        </div>
        <p className="mt-5 text-sm text-pietrisco">
          Sei già tesseratə? <Link href="/tessera" className="text-accento underline font-semibold">Scarica la tua tessera digitale 🎫</Link>
        </p>
      </section>
    </>
  );
}

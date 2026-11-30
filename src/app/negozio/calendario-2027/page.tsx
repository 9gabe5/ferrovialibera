import Image from "next/image";
import Link from "next/link";
import FormPreordine from "./FormPreordine";

const percorso = "/negozio/calendario-2027";
const immagini = "/immagini/calendario-2027";

export const metadata = {
  title: "I Binari del Tempo — Calendario 2027 | FerroViaLibera",
  description: "Preordina il calendario 2027 di FerroViaLibera APS, da parete o da tavolo. Consegna a mano gratuita a Roma o spedizione tracciata in Italia.",
  alternates: { canonical: percorso },
  openGraph: { images: [{ url: `${immagini}/copertina.webp`, width: 1000, height: 1250 }] },
};

const mockup = [
  { file: "copertina", alt: "Copertina del calendario A3 I Binari del Tempo 2027", didascalia: "A3 da parete · Copertina" },
  { file: "gennaio", alt: "Calendario A3 aperto a gennaio 2027 con Milano Centrale", didascalia: "A3 da parete · Gennaio, Milano Centrale" },
  { file: "tavolo", alt: "Calendario A5 da tavolo con il lato delle date e il lato illustrato", didascalia: "A5 da tavolo · Lato con le date e lato illustrato" },
];

export default function Calendario2027() {
  return (
    <>
      <section className="bg-pastello">
        <div className="mx-auto max-w-6xl px-4 py-9 sm:py-14">
          <Link href="/negozio" className="text-sm font-semibold text-accento underline">Negozio</Link>
          <p className="mt-4 font-display text-sm font-bold uppercase tracking-wide text-accento">Calendario 2027 di FerroViaLibera APS</p>
          <h1 className="mt-2 font-display text-4xl font-bold sm:text-6xl">I Binari del Tempo</h1>
          <p className="mt-3 max-w-xl text-lg">Dodici mesi, dodici stazioni italiane. Un viaggio tra ieri e oggi, da appendere alla parete o tenere sulla scrivania.</p>
          <a href="#preordina" className="btn btn-accento mt-5">Preordina il calendario</a>
        </div>
        <div className="filetto" aria-hidden="true" />
      </section>
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-7 lg:grid-cols-2 lg:items-start lg:py-12">
        <section aria-label="Anteprime del calendario" className="grid grid-cols-2 gap-3 sm:gap-4">
          {mockup.map(({ file, alt, didascalia }, indice) => (
            <figure key={file} className={indice === 0 ? "col-span-2 mx-auto w-full max-w-sm" : ""}>
              <Image
                src={`${immagini}/${file}.webp`}
                alt={alt}
                width={1000}
                height={1250}
                priority={indice === 0}
                sizes={indice === 0 ? "(max-width: 416px) calc(100vw - 32px), 384px" : "(max-width: 1023px) 48vw, 270px"}
                className="h-auto w-full border border-gray-200 bg-white"
              />
              <figcaption className="mt-1 text-sm text-pietrisco">{didascalia}</figcaption>
            </figure>
          ))}
        </section>
        <section id="preordina" className="scroll-mt-24 border border-gray-200 bg-white p-4 sm:p-7">
          <h2 className="font-display text-2xl font-bold text-accento sm:text-3xl">Preordina il calendario</h2>
          <p className="mt-2 text-pietrisco">Scegli anche entrambi i formati in un unico preordine. Puoi pagare con bonifico o, per la consegna a mano a Roma, in contanti. Trovi le coordinate del bonifico dopo la conferma.</p>
          <FormPreordine />
        </section>
      </div>
    </>
  );
}

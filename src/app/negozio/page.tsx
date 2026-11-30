import Link from "next/link";

export const metadata = { title: "Negozio | FerroViaLibera" };

export default function Negozio() {
  return (
    <>
      <section className="cartello">
        <div className="max-w-6xl mx-auto px-4 py-12">
          <h1 className="text-4xl md:text-5xl">Negozio</h1>
        </div>
        <div className="filetto" aria-hidden="true" />
      </section>
      <section className="max-w-3xl mx-auto px-4 py-14 text-center">
        <h2 className="font-display text-3xl font-bold text-accento">I Binari del Tempo</h2>
        <p className="mt-3 text-pietrisco">Il calendario 2027 di FerroViaLibera APS, da parete o da tavolo.</p>
        <Link href="/negozio/calendario-2027" className="btn btn-accento mt-6">Preordina il calendario</Link>
      </section>
    </>
  );
}

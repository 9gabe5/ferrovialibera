import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/adminAuth";
import { importo, type Richiesta } from "@/lib/calendario2027";
import { supabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export default async function AdminCalendario() {
  if (!process.env.ADMIN_PASSWORD?.trim() || !(await isAdmin())) redirect("/admin");

  const db = supabaseAdmin();
  const [richieste, stock] = await Promise.all([
    db.from("calendario_2027_richieste").select("*").order("creata_il", { ascending: false })
      .returns<(Richiesta & { creata_il: string })[]>(),
    db.from("calendario_2027_disponibilita").select("a3,a5").eq("id", true).single(),
  ]);

  return (
    <section className="mx-auto max-w-5xl px-4 py-10">
      <Link href="/admin" className="text-accento underline">Cabina di guida</Link>
      <h1 className="mt-4 font-display text-3xl font-bold text-accento">Preordini del calendario 2027</h1>
      {stock.data?.a3 != null && stock.data?.a5 != null && (
        <p className="mt-2">Disponibilità residua · A3: {stock.data.a3} · A5: {stock.data.a5}</p>
      )}
      {richieste.error || stock.error ? <p className="mt-4">Dati dei preordini momentaneamente non disponibili.</p> : (
        <ul className="mt-5 grid gap-4 sm:grid-cols-2">
          {richieste.data.map(r => (
            <li key={r.id} className="space-y-2 border border-gray-200 bg-white p-4">
              <p className="font-display font-bold">{r.nome} · {r.id.slice(0, 8).toUpperCase()}</p>
              <p><a href={`mailto:${encodeURIComponent(r.email)}`} className="break-all text-accento underline">{r.email}</a></p>
              <p>A3 × {r.a3} · A5 × {r.a5} · {r.totale === null ? "Totale da concordare" : importo(r.totale)}</p>
              <p>{r.modalita === "roma" ? "Consegna a mano a Roma" : r.modalita === "spedizione" ? "Spedizione" : "Preventivo di spedizione"}{r.annullato && " · Annullato"}</p>
              {r.indirizzo && <p>{r.indirizzo.via}, {r.indirizzo.cap} {r.indirizzo.comune} ({r.indirizzo.provincia})</p>}
              <p className="text-sm text-pietrisco">{new Date(r.creata_il).toLocaleString("it-IT", { timeZone: "Europe/Rome" })}{!r.email_cliente && " · Email di conferma da verificare"}</p>
            </li>
          ))}
          {!richieste.data.length && <li>Nessuna richiesta ricevuta.</li>}
        </ul>
      )}
    </section>
  );
}

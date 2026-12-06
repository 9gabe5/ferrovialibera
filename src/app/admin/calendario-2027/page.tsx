import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/adminAuth";
import { importo, type Richiesta } from "@/lib/calendario2027";
import { supabaseAdmin } from "@/lib/supabase";

import { aggiorna } from "./azioni";

export const dynamic = "force-dynamic";

export default async function AdminCalendario({ searchParams }: { searchParams: Promise<{ stato?: string; q?: string }> }) {
  if (!process.env.ADMIN_PASSWORD?.trim() || !(await isAdmin())) redirect("/admin");

  const db = supabaseAdmin();
  const { stato = "", q = "" } = await searchParams;
  const cerca = q.trim().toLowerCase();
  const [richieste, stock, verifiche] = await Promise.all([
    db.from("calendario_2027_richieste").select("*").order("creata_il", { ascending: false })
      .returns<(Richiesta & { creata_il: string; sospetto: boolean; consegnato: boolean })[]>(),
    db.from("calendario_2027_disponibilita").select("a3,a5").eq("id", true).single(),
    db.from("calendario_2027_verifiche").select("id,dati,creata_il,scade_il,confermata_il,annullata").order("creata_il", { ascending: false }),
  ]);
  const confermate = new Set(verifiche.data?.filter(v => v.confermata_il).map(v => v.id));
  const storico = (richieste.data || []).map(r => ({
    ...r, stato: r.annullato ? "Annullato" : confermate.has(r.id) ? "Confermato" : "Preesistente",
  }));
  const attesa = (verifiche.data || []).filter(v => !v.confermata_il).map(v => ({
    id: v.id as string, creata_il: v.creata_il as string, nome: String(v.dati.p_nome), email: String(v.dati.p_email),
    a3: Number(v.dati.p_a3), a5: Number(v.dati.p_a5), totale: v.dati.p_totale, indirizzo: v.dati.p_indirizzo,
    modalita: v.dati.p_modalita, annullato: v.annullata, consegnato: false, sospetto: false, email_cliente: false,
    stato: v.annullata ? "Annullato" : Date.parse(v.scade_il) <= Date.now() ? "Scaduto" : "In attesa di conferma",
  }));
  const righe = [...storico, ...attesa].filter(r =>
    ((!stato && !r.annullato) || r.stato === stato || (stato === "Sospetto" && r.sospetto) || (stato === "Consegnato" && r.consegnato)) &&
    [r.nome, r.email, r.id.slice(0, 8)].some(val => val.toLowerCase().includes(cerca))
  ).sort((a,b) => Date.parse(b.creata_il) - Date.parse(a.creata_il));

  return (
    <section className="mx-auto max-w-5xl px-4 py-10">
      <Link href="/admin" className="text-accento underline">Cabina di guida</Link>
      <h1 className="mt-4 font-display text-3xl font-bold text-accento">Preordini del calendario 2027</h1>
      {stock.data?.a3 != null && stock.data?.a5 != null && (
        <p className="mt-2">Disponibilità residua · A3: {stock.data.a3} · A5: {stock.data.a5}</p>
      )}
      <form className="my-4 flex flex-wrap gap-3">
        <label>Cerca nome, email o codice <input className="input" name="q" defaultValue={q} /></label>
        <label>Stato <select className="input" name="stato" defaultValue={stato}>
          <option value="">Tutti tranne annullati</option>
          {["In attesa di conferma","Confermato","Preesistente","Sospetto","Scaduto","Annullato","Consegnato"].map(s => <option key={s}>{s}</option>)}
        </select></label><button className="btn btn-bordo">Filtra</button>
      </form>
      {richieste.error || stock.error || verifiche.error ? <p className="mt-4">Dati dei preordini momentaneamente non disponibili.</p> : (
        <ul className="mt-5 grid gap-4 sm:grid-cols-2">
          {righe.map(r => (
            <li key={r.id} className="space-y-2 border border-gray-200 bg-white p-4">
              <p className="font-display font-bold">{r.nome} · {r.id.slice(0, 8).toUpperCase()}</p>
              <p><a href={`mailto:${encodeURIComponent(r.email)}`} className="break-all text-accento underline">{r.email}</a></p>
              <p>A3 × {r.a3} · A5 × {r.a5} · {r.totale === null ? "Totale da concordare" : importo(r.totale)}</p>
              <p>{r.modalita === "roma" ? "Consegna a mano a Roma" : r.modalita === "spedizione" ? "Spedizione" : "Preventivo di spedizione"}{r.annullato && " · Annullato"}</p>
              {r.indirizzo && <p>{r.indirizzo.via}, {r.indirizzo.cap} {r.indirizzo.comune} ({r.indirizzo.provincia})</p>}
              <p>{r.stato}{r.sospetto && " · Sospetto"}{r.consegnato && " · Consegnato"}</p>
              {["Preesistente","Confermato"].includes(r.stato) && <div className="flex flex-wrap gap-2">
                {(["consegnato","sospetto"] as const).map(campo => <form key={campo} action={aggiorna}>
                  <input type="hidden" name="id" value={r.id} /><input type="hidden" name="campo" value={campo} />
                  <input type="hidden" name="valore" value={r[campo] ? "0" : "1"} />
                  <button className="btn btn-bordo">{campo === "consegnato" ? (r.consegnato ? "Rimuovi consegna" : "Segna consegnato") :
                    (r.sospetto ? "Rimuovi segnalazione" : "Segna sospetto")}</button>
                </form>)}
              </div>}
              <p className="text-sm text-pietrisco">{new Date(r.creata_il).toLocaleString("it-IT", { timeZone: "Europe/Rome" })}{["Confermato","Preesistente"].includes(r.stato) && !r.email_cliente && " · Email di conferma da verificare"}</p>
            </li>
          ))}
          {!righe.length && <li>Nessuna richiesta ricevuta.</li>}
        </ul>
      )}
    </section>
  );
}

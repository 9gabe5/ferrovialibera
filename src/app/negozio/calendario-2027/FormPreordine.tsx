"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { calcolaOrdine, importo, prezzoA3, prezzoA5, prezzoPacco, type Disponibilita } from "@/lib/calendario2027";

import Antispam from "./Antispam";

const api = "/api/preordini-calendario";
const formati = [
  { id: "a3", nome: "A3 da parete", prezzo: prezzoA3 },
  { id: "a5", nome: "A5 da tavolo", prezzo: prezzoA5 },
] as const;

export default function FormPreordine() {
  const [stock, setStock] = useState<Disponibilita | null>(null);
  const [caricamento, setCaricamento] = useState(true);
  const [quantita, setQuantita] = useState<Disponibilita>({ a3: 0, a5: 0 });
  const [consegna, setConsegna] = useState<"roma" | "spedizione">("roma");
  const [token, setToken] = useState("");
  const [versioneWidget, aggiornaWidget] = useState(0);
  const [dominio, setDominio] = useState("");
  const [errore, setErrore] = useState("");
  const [invio, setInvio] = useState(false);
  const [esito, setEsito] = useState("");
  const conferma = useRef<HTMLDivElement>(null);
  const tentativo = useRef<{ payload: string; id: string } | undefined>(undefined);
  const ordine = calcolaOrdine(quantita.a3, quantita.a5, consegna);
  const preventivo = ordine.modalita === "preventivo";
  const esaurito = stock?.a3 === 0 && stock?.a5 === 0;

  async function aggiornaStock() {
    try {
      const risposta = await fetch(api, { cache: "no-store" });
      if (!risposta.ok) throw new Error();
      const { stock: nuovoStock } = await risposta.json() as { stock: Disponibilita | null };
      setStock(nuovoStock);
      if (nuovoStock) setQuantita(q => ({ a3: Math.min(q.a3, nuovoStock.a3), a5: Math.min(q.a5, nuovoStock.a5) }));
    } catch {
      setStock(null);
    } finally {
      setCaricamento(false);
    }
  }

  useEffect(() => { void aggiornaStock(); }, []);
  useEffect(() => { if (esito) conferma.current?.focus(); }, [esito]);

  async function invia(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (invio || !stock || !ordine.subtotale) return;
    const dati = new FormData(evento.currentTarget);
    const payload = {
      ...quantita, consegna, nome: dati.get("nome"), email: dati.get("email"), sito_web: dati.get("sito_web"),
      ...(ordine.modalita === "spedizione" && { indirizzo: {
        via: dati.get("via"), cap: dati.get("cap"), comune: dati.get("comune"), provincia: dati.get("provincia"),
      } }),
    };
    const serializzato = JSON.stringify(payload);
    if (tentativo.current?.payload !== serializzato) {
      tentativo.current = { payload: serializzato, id: crypto.randomUUID() };
    }
    setErrore("");
    setInvio(true);
    try {
      const risposta = await fetch(api, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, token, id: tentativo.current.id }),
      });
      const risultato = await risposta.json();
      if (!risposta.ok) {
        setErrore(risultato.error || "Non siamo riusciti a inviare la richiesta. Riprova.");
        if (risultato.aggiornaStock) await aggiornaStock();
      } else {
        setEsito(String(payload.email));
      }
    } catch {
      setErrore("Non siamo riusciti a ricevere la risposta. Riprova senza modificare i dati.");
    } finally {
      setToken("");
      aggiornaWidget(v => v + 1);
      setInvio(false);
    }
  }

  if (esito) return (
    <div className="mt-5 border-l-4 border-accento bg-pastello p-4" ref={conferma} tabIndex={-1} role="status">
      <p className="font-display text-xl font-bold">Controlla la tua email</p>
      <p>Abbiamo inviato il link a {esito}. Conferma entro 30 minuti. Le copie sono assegnate alla conferma, secondo disponibilità. Aspetta il riepilogo prima di pagare.</p>
    </div>
  );

  return (
    <form onSubmit={invia} className="mt-5 space-y-5" aria-busy={invio || caricamento}>
      <fieldset disabled={invio} className="space-y-3">
        <legend className="font-display font-bold">Formati e quantità</legend>
        {formati.map(formato => (
          <div key={formato.id} className="flex items-center justify-between gap-2 border border-gray-200 p-3">
            <label htmlFor={formato.id}>
              <span className="block font-semibold">{formato.nome} · {importo(formato.prezzo)}</span>
              {stock && <span className="block text-sm text-pietrisco">{stock[formato.id] ? `${stock[formato.id]} disponibili` : "Esaurito"}</span>}
            </label>
            <select id={formato.id} className="input w-20 px-2" value={quantita[formato.id]} disabled={!stock?.[formato.id]}
              onChange={evento => setQuantita(q => ({ ...q, [formato.id]: Number(evento.target.value) }))}>
              {Array.from({ length: (stock?.[formato.id] || 0) + 1 }, (_, n) => <option key={n}>{n}</option>)}
            </select>
          </div>
        ))}
      </fieldset>
      {caricamento && <p role="status">Caricamento disponibilità…</p>}
      {!caricamento && !stock && <p role="status">I preordini non sono disponibili al momento.</p>}
      {esaurito && <p role="status">Le copie di entrambi i formati sono esaurite.</p>}
      {stock && !esaurito && (
        <fieldset disabled={invio} className="space-y-4">
          <legend className="font-display font-bold">Modalità di consegna</legend>
          <label className="flex gap-3 border border-gray-200 p-3">
            <input type="radio" name="consegna" checked={consegna === "roma"} onChange={() => setConsegna("roma")} />
            <span><strong>Consegna a mano a Roma · Gratis</strong><span className="block text-sm text-pietrisco">Concordiamo il luogo via email. Puoi pagare in contanti alla consegna o con bonifico.</span></span>
          </label>
          <label className="flex gap-3 border border-gray-200 p-3">
            <input type="radio" name="consegna" checked={consegna === "spedizione"} onChange={() => setConsegna("spedizione")} />
            <span><strong>Spedizione tracciata in Italia · {importo(prezzoPacco)}</strong><span className="block text-sm text-pietrisco">Tariffa per un pacco fino a 2 kg, imballaggio incluso. Pagamento con bonifico. Per più copie dello stesso formato, chiedi un preventivo.</span></span>
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label><span className="label">Nome e cognome</span><input name="nome" className="input" autoComplete="name" maxLength={120} required /></label>
            <label><span className="label">Email</span><input name="email" onChange={event => setDominio(event.target.value.trim().toLowerCase().split("@")[1] || "")} type="email" className="input" autoComplete="email" maxLength={254} required /></label>
          </div>
          {["gnail.com", "gmai.com", "gmial.com"].includes(dominio) && <p role="status">Intendevi gmail.com? Controlla l’indirizzo prima di inviare.</p>}
          {ordine.modalita === "spedizione" && <div className="grid gap-3 sm:grid-cols-2">
            <label className="sm:col-span-2"><span className="label">Via e numero civico</span><input name="via" className="input" autoComplete="shipping street-address" maxLength={180} required /></label>
            <label><span className="label">CAP</span><input name="cap" className="input" autoComplete="shipping postal-code" inputMode="numeric" pattern="[0-9]{5}" maxLength={5} required /></label>
            <label><span className="label">Comune</span><input name="comune" className="input" autoComplete="shipping address-level2" maxLength={100} required /></label>
            <label><span className="label">Provincia (sigla)</span><input name="provincia" className="input" autoComplete="shipping address-level1" pattern="[A-Za-z]{2}" maxLength={2} required /></label>
          </div>}
          <div hidden aria-hidden="true"><input tabIndex={-1} name="sito_web" autoComplete="off" /></div>
          <dl aria-live="polite" className="space-y-1 bg-pastello p-4">
            <div className="flex justify-between gap-3"><dt>Calendari</dt><dd>{importo(ordine.subtotale)}</dd></div>
            <div className="flex justify-between gap-3"><dt>{consegna === "roma" ? "Consegna a Roma" : "Spedizione"}</dt><dd>{ordine.spedizione === null ? "Da preventivare" : ordine.spedizione === 0 ? "Gratis" : importo(ordine.spedizione)}</dd></div>
            <div className="flex justify-between gap-3 border-t border-accento/20 pt-2 font-display text-lg font-bold"><dt>Totale</dt><dd>{ordine.totale === null ? "Da concordare" : importo(ordine.totale)}</dd></div>
          </dl>
          {preventivo && <p className="text-sm">Riceverai il costo di spedizione via email. Aspetta il totale prima di confermare e pagare. La richiesta di preventivo non riserva copie.</p>}
          <p className="text-sm text-pietrisco">Usiamo i tuoi dati per gestire questa richiesta. <a href="/privacy" className="text-accento underline">Informativa privacy</a></p>
          <p>Puoi prenotare online fino a cinque copie per email. Per quantità maggiori scrivi a info@ferrovialibera.it. Riceverai un link valido 30 minuti. Le copie saranno assegnate quando confermi via email.</p>
          {process.env.NEXT_PUBLIC_CALENDARIO_TURNSTILE_SITE_KEY && <Antispam key={versioneWidget} onToken={setToken} />}
          <button type="submit" className="btn btn-accento w-full disabled:opacity-50" disabled={!ordine.subtotale || invio || (!!process.env.NEXT_PUBLIC_CALENDARIO_TURNSTILE_SITE_KEY && !token)}>
            {invio ? "Invio in corso…" : preventivo ? "Chiedi un preventivo di spedizione" : "Richiedi il link di conferma"}
          </button>
        </fieldset>
      )}
      {errore && <p role="alert" className="border-l-4 border-red-700 bg-red-50 p-3 text-red-900">{errore}</p>}
    </form>
  );
}

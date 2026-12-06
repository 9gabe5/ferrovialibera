"use client";
import { useState } from "react";
import { importo } from "@/lib/calendario2027";

export default function Conferma() {
  const [messaggio, setMessaggio] = useState("");
  const [impegnato, setImpegnato] = useState(false);
  const [finito, setFinito] = useState(false);
  const [bonifico, setBonifico] = useState("");
  async function conferma() {
    setImpegnato(true);
    try {
      const r = await fetch("/api/preordini-calendario/conferma", {
        method: "POST", body: window.location.hash.slice(1), cache: "no-store",
      });
      const dati = await r.json();
      setMessaggio(dati.messaggio || dati.error);
      if (r.ok) {
        setFinito(true);
        history.replaceState(null, "", window.location.pathname);
        if (dati.bonifico) setBonifico([dati.bonifico.intestatario, dati.bonifico.iban,
          dati.bonifico.bic, dati.bonifico.indirizzo, importo(dati.totale), "Causale: Calendario 2027 – ordine " + dati.codice].join(" · "));
      }
    } catch { setMessaggio("Connessione interrotta. Riprova."); }
    finally { setImpegnato(false); }
  }
  return <section className="mx-auto max-w-xl space-y-4 px-4 py-10">
    <h1 className="font-display text-3xl font-bold">Conferma la richiesta del calendario 2027</h1>
    {!finito && <><p>Premi per verificare la disponibilità e completare la richiesta. I preventivi di spedizione non impegnano copie.</p>
      <button className="btn btn-accento" disabled={impegnato} onClick={conferma}>Conferma la richiesta</button></>}
    <p role="status">{messaggio}</p>{bonifico && <p>Per il bonifico · {bonifico}</p>}
    <a className="underline" href="/negozio/calendario-2027">Torna ai calendari</a>
  </section>;
}

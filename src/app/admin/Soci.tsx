"use client";

import { useMemo, useState } from "react";
import { ANNO_TESSERAMENTO } from "@/app/tesseramento/anno";
import {
  campagna, confrontaCognome, dataRichiesta, mostraData, normalizza,
  raggruppaSoci, schedaSocio, statoRichiesta, statiCampagna, type Socio,
} from "./datiSoci";

const pagineDa = 20;
const filtriIniziali = {
  ricerca: "", anno: ANNO_TESSERAMENTO, stato: "tutti", dal: "", al: "", prima: "", ordine: "cognome",
};
const scelte = [
  ["tutti", "Tutti i profili"], ["rinnovato", "Rinnovi approvati"],
  ["attesa", "In attesa"], ["da_rinnovare", "Da rinnovare"], ["nuovo", "Nuove iscrizioni"],
] as const;

export default function Soci({ soci, apriRichiesta, apriRichieste, esporta }: {
  soci: Socio[];
  apriRichiesta: (id: string) => void;
  apriRichieste: () => void;
  esporta: (nome: string, righe: Record<string, unknown>[]) => void;
}) {
  const [filtri, setFiltri] = useState(filtriIniziali);
  const [pagina, setPagina] = useState(1);
  const schede = useMemo(() => raggruppaSoci(soci)
    .filter((righe) => righe.some((riga) => riga.stato !== "respinto"))
    .map(schedaSocio), [soci]);
  const righe = useMemo(() => schede.map((scheda) => ({
    ...scheda, campagna: campagna(scheda, filtri.anno),
  })), [schede, filtri.anno]);

  function aggiorna(campi: Partial<typeof filtriIniziali>) {
    setFiltri((attuali) => ({ ...attuali, ...campi }));
    setPagina(1);
  }

  const anni = [...new Set([ANNO_TESSERAMENTO, ...soci.map((socio) => socio.anno)])].sort((a, b) => b - a);
  const anniPrima = [...new Set(schede.map((scheda) => scheda.primaIscrizione.slice(0, 4)).filter(Boolean))].sort();
  const ricerca = normalizza(filtri.ricerca);
  const intervalloErrato = Boolean(filtri.dal && filtri.al && filtri.dal > filtri.al);
  const risultati = (intervalloErrato ? [] : righe.filter(({ ricerca: testo, primaIscrizione, campagna: dati }) =>
    testo.includes(ricerca)
    && (filtri.stato === "tutti" || dati.stato === filtri.stato)
    && (!filtri.prima || primaIscrizione.startsWith(filtri.prima))
    && (!filtri.dal || dati.dataRinnovo >= filtri.dal)
    && (!filtri.al || (dati.dataRinnovo && dati.dataRinnovo <= filtri.al))
  )).sort((a, b) => {
    if (filtri.ordine === "rinnovo") return b.campagna.dataRinnovo.localeCompare(a.campagna.dataRinnovo) || confrontaCognome(a, b);
    if (filtri.ordine === "prima") return (a.primaIscrizione || "9999").localeCompare(b.primaIscrizione || "9999") || confrontaCognome(a, b);
    return confrontaCognome(a, b);
  });

  const ultimaPagina = Math.max(1, Math.ceil(risultati.length / pagineDa));
  const corrente = Math.min(pagina, ultimaPagina);
  const inizio = (corrente - 1) * pagineDa;
  const visibili = risultati.slice(inizio, inizio + pagineDa);
  const filtriAttivi = Object.keys(filtri).some((chiave) => filtri[chiave as keyof typeof filtriIniziali] !== filtriIniziali[chiave as keyof typeof filtriIniziali]);

  return (
    <section aria-labelledby="titolo-soci" className="space-y-5">
      <div className="rounded-3xl border border-gray-200 bg-white p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 id="titolo-soci" className="font-display text-2xl font-extrabold">Soci e rinnovi</h2>
            <p className="mt-1 text-pietrisco">Controlla le adesioni per anno e apri lo storico di ogni persona.</p>
          </div>
          <div>
            <label htmlFor="campagna-soci" className="label">Anno tessera</label>
            <select id="campagna-soci" className="input min-w-32" value={filtri.anno} onChange={(e) => aggiorna({ anno: Number(e.target.value) })}>
              {anni.map((anno) => <option key={anno} value={anno}>{anno}</option>)}
            </select>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {scelte.map(([valore, etichetta]) => (
            <button key={valore} type="button" aria-pressed={filtri.stato === valore}
              onClick={() => aggiorna({ stato: valore })}
              className={`rounded-2xl border px-3 py-3 text-left ${filtri.stato === valore ? "border-accento bg-pastello" : "border-gray-200 bg-white hover:bg-pastello"}`}>
              <span className="block font-display text-2xl font-bold text-accento">
                {valore === "tutti" ? righe.length : righe.filter((riga) => riga.campagna.stato === valore).length}
              </span>
              <span className="text-sm font-semibold">{etichetta}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-3xl border border-gray-200 bg-white p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <label><span className="label">Cerca persona</span>
            <input type="search" className="input" placeholder="Nome, email, CF o città" value={filtri.ricerca} onChange={(e) => aggiorna({ ricerca: e.target.value })} />
          </label>
          <label><span className="label">Rinnovo dal</span><input type="date" className="input" value={filtri.dal} onChange={(e) => aggiorna({ dal: e.target.value })} /></label>
          <label><span className="label">Rinnovo al</span><input type="date" className="input" value={filtri.al} onChange={(e) => aggiorna({ al: e.target.value })} /></label>
          <label><span className="label">Anno prima iscrizione</span>
            <select className="input" value={filtri.prima} onChange={(e) => aggiorna({ prima: e.target.value })}>
              <option value="">Tutti gli anni</option>
              {anniPrima.map((anno) => <option key={anno}>{anno}</option>)}
            </select>
          </label>
          <label><span className="label">Ordina per</span>
            <select className="input" value={filtri.ordine} onChange={(e) => aggiorna({ ordine: e.target.value })}>
              <option value="cognome">Cognome</option>
              <option value="rinnovo">Rinnovi più recenti</option>
              <option value="prima">Prima iscrizione più remota</option>
            </select>
          </label>
        </div>
        <p className="mt-3 text-sm text-pietrisco">Per i rinnovi, la data è quella del pagamento annotato o della ricezione della richiesta. Nello storico compare solo l’anno quando manca una data attendibile.</p>
        {intervalloErrato && <p role="alert" className="mt-2 text-segnale font-semibold">La data iniziale deve precedere o coincidere con quella finale.</p>}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <p role="status" className="text-sm font-semibold">
            {risultati.length ? `${inizio + 1}–${inizio + visibili.length} di ${risultati.length} profili` : "Nessun profilo trovato"}
          </p>
          <div className="flex flex-wrap gap-2">
            {filtriAttivi && <button className="btn btn-bordo text-xs" onClick={() => aggiorna(filtriIniziali)}>Azzera filtri</button>}
            <button className="btn btn-bordo text-xs" onClick={apriRichieste}>Gestisci richieste</button>
            <button className="btn btn-bordo text-xs disabled:opacity-50" disabled={!risultati.length} onClick={() => esporta(
              `soci-${filtri.anno}.csv`, risultati.map(({ riferimento: r, primaIscrizione, anni, campagna: dati }) => ({
                nome: r.nome, cognome: r.cognome, email: r.email, telefono: r.telefono,
                codice_fiscale: r.codice_fiscale, citta: r.citta, anno_tessera: filtri.anno,
                stato: statiCampagna[dati.stato], prima_iscrizione: primaIscrizione,
                data_rinnovo: dati.dataRinnovo, fonte_data_rinnovo: dati.fonteRinnovo, anni_approvati: anni.join(" "),
              }))
            )}>Esporta risultati CSV</button>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        {visibili.map(({ riferimento, primaIscrizione, anni, righe, campagna: dati }) => (
          <details key={riferimento.id} className="rounded-2xl border border-gray-200 bg-white">
            <summary className="cursor-pointer rounded-2xl px-4 py-3">
              <div className="ml-1 inline-grid w-[calc(100%-1.5rem)] align-middle gap-3 sm:grid-cols-[1.4fr_1.2fr_1fr_1fr]">
                <span className="min-w-0">
                  <strong className="block break-words">{riferimento.cognome} {riferimento.nome}</strong>
                  <span className="block break-words text-sm text-pietrisco">{riferimento.email}</span>
                </span>
                <span className="self-center text-sm font-bold text-accento">{statiCampagna[dati.stato]}</span>
                <span className="text-sm"><span className="block text-pietrisco">Prima iscrizione</span>{mostraData(primaIscrizione)}</span>
                <span className="text-sm"><span className="block text-pietrisco">Rinnovo {filtri.anno}</span>{mostraData(dati.dataRinnovo)}
                  {dati.fonteRinnovo && <span className="block text-xs text-pietrisco">{dati.fonteRinnovo}</span>}
                </span>
              </div>
            </summary>
            <div className="border-t border-gray-200 px-4 py-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <p className="text-sm text-pietrisco">
                  Annualità approvate {anni.join(", ") || "—"}
                  {riferimento.citta && ` · ${riferimento.citta}`}
                  {riferimento.telefono && ` · ${riferimento.telefono}`}
                </p>
                <button className="btn btn-bordo text-xs" onClick={() => apriRichiesta(dati.richiesta.id)}>Apri scheda richiesta</button>
              </div>
              <ul className="mt-2 divide-y divide-gray-200">
                {righe.map((riga) => {
                  const data = dataRichiesta(riga.created_at);
                  return (
                    <li key={riga.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                      <span>
                        <strong>{riga.anno} · {riga.tipo === "rinnovo" ? "Rinnovo" : "Iscrizione"}</strong>
                        {" · "}{statoRichiesta[riga.stato] ?? riga.stato}
                        {data && ` · Registrata il ${mostraData(data)}`}
                      </span>
                      <button className="btn btn-bordo text-xs" onClick={() => apriRichiesta(riga.id)}>Apri {riga.anno}</button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </details>
        ))}
      </div>
      {ultimaPagina > 1 && <nav aria-label="Pagine elenco soci" className="flex flex-wrap items-center justify-end gap-3">
        <button className="btn btn-bordo text-xs disabled:opacity-50" disabled={corrente === 1} onClick={() => setPagina(corrente - 1)}>Precedente</button>
        <span className="text-sm">Pagina {corrente} di {ultimaPagina}</span>
        <button className="btn btn-bordo text-xs disabled:opacity-50" disabled={corrente === ultimaPagina} onClick={() => setPagina(corrente + 1)}>Successiva</button>
      </nav>}
    </section>
  );
}

export type Socio = {
  id: string; created_at: string; tipo: string; anno: number;
  nome: string; cognome: string; email: string; telefono: string | null;
  codice_fiscale: string | null; data_nascita: string | null;
  indirizzo: string | null; citta: string | null; cap: string | null;
  metodo_pagamento: string | null; stato: string; note: string | null;
};

const giornoRoma = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Rome" });
const formatoGiorno = new Intl.DateTimeFormat("it-IT", { dateStyle: "medium", timeZone: "UTC" });
const confronto = new Intl.Collator("it", { sensitivity: "base" });
const segnaleStorico = /import storico|socio dal\s+\d{4}-\d{2}-\d{2}/i;

export const statoRichiesta: Record<string, string> = {
  approvato: "Approvata", in_attesa: "In attesa", respinto: "Respinta",
};

export function dataRichiesta(iso: string) {
  const data = new Date(iso);
  return Number.isNaN(data.getTime()) ? "" : giornoRoma.format(data);
}

export function mostraData(valore: string) {
  return valore.length === 4 ? valore : valore ? formatoGiorno.format(new Date(valore + "T12:00:00Z")) : "—";
}

function annotazione(riga: Socio, tipo: "socio dal" | "pagato") {
  const valore = riga.note?.match(new RegExp(tipo + "\\s+(\\d{4}-\\d{2}-\\d{2})", "i"))?.[1];
  if (!valore) return "";
  const data = new Date(valore + "T12:00:00Z");
  return !Number.isNaN(data.getTime()) && data.toISOString().slice(0, 10) === valore ? valore : "";
}

function giornoRegistrato(riga: Socio) {
  const giorno = dataRichiesta(riga.created_at);
  return giorno && Number(giorno.slice(0, 4)) <= riga.anno && !segnaleStorico.test(riga.note ?? "") ? giorno : "";
}

function email(riga: Socio) { return riga.email?.trim().toLowerCase() || ""; }
function codice(riga: Socio) { return riga.codice_fiscale?.replace(/\s/g, "").toUpperCase() || ""; }

export function raggruppaSoci(righe: Socio[]) {
  const codiciPerEmail = new Map<string, Set<string>>();
  for (const riga of righe) {
    const indirizzo = email(riga), cf = codice(riga);
    if (!indirizzo || !cf || riga.stato === "respinto") continue;
    if (!codiciPerEmail.has(indirizzo)) codiciPerEmail.set(indirizzo, new Set());
    codiciPerEmail.get(indirizzo)!.add(cf);
  }
  const gruppi = new Map<string, Socio[]>();
  for (const riga of righe) {
    const indirizzo = email(riga);
    const codici = codiciPerEmail.get(indirizzo);
    const cf = codice(riga) || (codici?.size === 1 ? [...codici][0] : "");
    const chiave = cf ? "cf:" + cf : indirizzo ? "email:" + indirizzo : "id:" + riga.id;
    if (!gruppi.has(chiave)) gruppi.set(chiave, []);
    gruppi.get(chiave)!.push(riga);
  }
  return [...gruppi.values()].map((gruppo) => gruppo.sort((a, b) =>
    b.anno - a.anno || b.created_at.localeCompare(a.created_at) || a.id.localeCompare(b.id)
  ));
}

export function normalizza(valore: string) {
  return valore.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}

export function schedaSocio(righe: Socio[]) {
  const approvate = righe.filter((riga) => riga.stato === "approvato");
  const primaRiga = approvate.at(-1);
  const recenti = righe.filter((riga) => riga.stato !== "respinto");
  const riferimento = recenti[0] ?? righe[0];
  const candidatiPrima = approvate.flatMap((riga) => [
    annotazione(riga, "socio dal"),
    riga.anno === primaRiga?.anno ? annotazione(riga, "pagato") || giornoRegistrato(riga) : "",
  ]).filter(Boolean).sort();
  const dataPrima = candidatiPrima[0];
  const primaIscrizione = primaRiga && dataPrima && Number(dataPrima.slice(0, 4)) <= primaRiga.anno
    ? dataPrima
    : primaRiga ? String(primaRiga.anno) : "";
  const anni = [...new Set(approvate.map((riga) => riga.anno))].sort((a, b) => a - b);
  return {
    righe, approvate, riferimento, primaIscrizione, anni,
    ricerca: normalizza(righe.map((riga) => [
      riga.nome, riga.cognome, riga.cognome + " " + riga.nome, riga.email, riga.codice_fiscale, riga.citta, riga.telefono,
    ].join(" ")).join(" ")),
  };
}

export type Scheda = ReturnType<typeof schedaSocio>;

export const statiCampagna = {
  rinnovato: "Rinnovo approvato",
  nuovo: "Nuova iscrizione approvata",
  attesa: "In attesa",
  da_rinnovare: "Da rinnovare",
  nessuna: "Nessuna adesione approvata",
} as const;

export type StatoCampagna = keyof typeof statiCampagna;

export function campagna(scheda: Scheda, anno: number) {
  const richieste = scheda.righe.filter((riga) => riga.anno === anno);
  const rinnovo = richieste.find((riga) => riga.tipo === "rinnovo" && riga.stato === "approvato");
  const nuova = richieste.find((riga) => riga.tipo === "nuovo" && riga.stato === "approvato");
  const attesa = richieste.find((riga) => riga.stato === "in_attesa");
  const stato: StatoCampagna = rinnovo ? "rinnovato" : nuova ? "nuovo" : attesa ? "attesa"
    : scheda.anni.some((a) => a < anno) ? "da_rinnovare" : "nessuna";
  const pagamento = rinnovo ? annotazione(rinnovo, "pagato") : "";
  const dataRinnovo = pagamento || (rinnovo ? giornoRegistrato(rinnovo) : "");
  return { stato, dataRinnovo, fonteRinnovo: pagamento ? "Pagamento annotato" : dataRinnovo ? "Richiesta ricevuta" : "",
    richiesta: rinnovo ?? nuova ?? attesa ?? richieste[0] ?? scheda.riferimento };
}

export function confrontaCognome(a: Scheda, b: Scheda) {
  return confronto.compare(a.riferimento.cognome + " " + a.riferimento.nome, b.riferimento.cognome + " " + b.riferimento.nome);
}

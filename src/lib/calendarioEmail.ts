import { calcolaOrdine, importo, type Richiesta } from "@/lib/calendario2027";

type Bonifico = { intestatario: string; iban: string; bic: string; indirizzo: string };

export function coordinateBonifico(): Bonifico | null {
  const coordinate = process.env.CALENDARIO_COORDINATE_BONIFICO;
  if (!coordinate) return null;
  try {
    const dati = JSON.parse(coordinate);
    if (dati && ["intestatario", "iban", "bic", "indirizzo"].every(campo =>
      typeof dati[campo] === "string" && dati[campo].trim()
    )) return dati;
  } catch {
    return null;
  }
  return null;
}

export async function inviaEmail(r: Richiesta, destinatario: string, associazione: boolean, key: string, mittente: string) {
  const preventivo = r.modalita === "preventivo";
  const roma = r.modalita === "roma";
  const codice = r.id.slice(0, 8).toUpperCase();
  const riepilogo = [
    r.a3 ? `A3 da parete × ${r.a3}` : "",
    r.a5 ? `A5 da tavolo × ${r.a5}` : "",
    `Modalità: ${roma ? "consegna a mano gratuita a Roma" : "spedizione tracciata in Italia"}`,
    r.totale === null
      ? `Calendari: ${importo(calcolaOrdine(r.a3, r.a5, "roma").subtotale)}. Totale da concordare dopo il preventivo di spedizione.`
      : `Totale: ${importo(r.totale)}${roma ? "" : " (imballaggio e spedizione inclusi)"}`,
  ].filter(Boolean).join("\n");

  const bonifico = r.totale !== null && !associazione ? coordinateBonifico() : null;
  const istruzioniBonifico = bonifico
    ? [
        "Bonifico bancario",
        `Intestatario: ${bonifico.intestatario}`,
        `IBAN: ${bonifico.iban}`,
        `BIC: ${bonifico.bic}`,
        `Indirizzo dell’intestatario: ${bonifico.indirizzo}`,
        `Importo: ${importo(r.totale!)}`,
        `Causale: Calendario 2027 – ordine ${codice}`,
        `Dopo il bonifico, invia la ricevuta a info@ferrovialibera.it indicando il numero d’ordine ${codice}.`,
      ].join("\n")
    : "Per il bonifico, chiedi le coordinate a info@ferrovialibera.it indicando il numero d’ordine.";

  const seguito = preventivo
    ? "Ti contatteremo via email con il costo della spedizione. Aspetta il totale prima di confermare e pagare. La richiesta di preventivo non riserva copie."
    : roma
      ? `Puoi pagare in contanti alla consegna oppure con bonifico. Ti contatteremo via email per concordare il luogo e l’orario della consegna a mano a Roma.\n\n${istruzioniBonifico}`
      : `Il pagamento per la spedizione si effettua con bonifico. Ti invieremo il codice di tracciamento alla partenza del pacco.\n\n${istruzioniBonifico}`;

  const text = associazione
    ? `${r.nome} <${r.email}>\n\n${riepilogo}\n\nApri la Cabina di guida per consultare la richiesta ${codice}: https://www.ferrovialibera.it/admin/calendario-2027`
    : `Ciao ${r.nome},\n\nabbiamo ricevuto ${preventivo ? "la tua richiesta di preventivo per" : "il tuo preordine di"} I Binari del Tempo — Calendario 2027.\n\n${riepilogo}\n\n${seguito}\n\nFerroViaLibera APS`;

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      "Idempotency-Key": `calendario-2027/${r.id}/${associazione ? "aps" : "cliente"}`,
    },
    body: JSON.stringify({
      from: mittente,
      to: [destinatario],
      reply_to: associazione ? r.email : "info@ferrovialibera.it",
      subject: `I Binari del Tempo 2027 · ${preventivo ? "Preventivo" : "Preordine"} ${codice}`,
      text,
    }),
    signal: AbortSignal.timeout(6000),
  });
  return response.ok;
}


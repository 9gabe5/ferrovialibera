import { NextResponse } from "next/server";
import { calcolaOrdine, importo, type Richiesta } from "@/lib/calendario2027";
import { supabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

function risposta(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function testo(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

type Bonifico = { intestatario: string; iban: string; bic: string; indirizzo: string };

function coordinateBonifico(): Bonifico | null {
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

export async function GET() {
  if (!process.env.RESEND_API_KEY || !process.env.NOTIFICA_FROM) return risposta({ stock: null });
  try {
    const { data, error } = await supabaseAdmin().from("calendario_2027_disponibilita").select("a3,a5").eq("id", true).single();
    if (error) throw error;
    return risposta({ stock: data?.a3 == null || data?.a5 == null ? null : data });
  } catch {
    return risposta({ error: "Disponibilità momentaneamente non verificabile." }, 503);
  }
}

async function inviaEmail(r: Richiesta, destinatario: string, associazione: boolean, key: string, mittente: string) {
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

export async function POST(req: Request) {
  const contenuto = await req.text();
  if (contenuto.length > 8_000) return risposta({ error: "Richiesta troppo grande." }, 413);

  let b;
  try { b = JSON.parse(contenuto); } catch { return risposta({ error: "Richiesta non valida." }, 400); }
  if (!b || typeof b !== "object" || b.sito_web) return risposta({ error: "Richiesta non valida." }, 400);

  const { id, a3, a5, consegna } = b;
  const nome = testo(b.nome, 120);
  const email = testo(b.email, 254).toLowerCase();
  if (typeof id !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)
    || ![a3, a5].every(n => Number.isInteger(n) && n >= 0 && n <= 50) || a3 + a5 < 1
    || (consegna !== "roma" && consegna !== "spedizione")
    || !nome || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return risposta({ error: "Controlla quantità, modalità di consegna, nome ed email." }, 400);
  }

  const ordine = calcolaOrdine(a3, a5, consegna);
  const indirizzo = ordine.modalita === "spedizione" ? {
    via: testo(b.indirizzo?.via, 180),
    cap: testo(b.indirizzo?.cap, 5),
    comune: testo(b.indirizzo?.comune, 100),
    provincia: testo(b.indirizzo?.provincia, 2).toUpperCase(),
  } : null;
  if (indirizzo && (!indirizzo.via || !/^\d{5}$/.test(indirizzo.cap) || !indirizzo.comune || !/^[A-Z]{2}$/.test(indirizzo.provincia))) {
    return risposta({ error: "Completa l’indirizzo di spedizione in Italia." }, 400);
  }

  const key = process.env.RESEND_API_KEY;
  const mittente = process.env.NOTIFICA_FROM;
  if (!key || !mittente) return risposta({ error: "I preordini non sono disponibili al momento." }, 503);

  try {
    const db = supabaseAdmin();
    const { data, error } = await db.rpc("calendario_2027_registra", {
      p_id: id, p_a3: a3, p_a5: a5, p_nome: nome, p_email: email,
      p_indirizzo: indirizzo, p_modalita: ordine.modalita, p_totale: ordine.totale,
    }).single<Richiesta>();
    if (error?.message === "disponibilita_insufficiente") {
      return risposta({ error: "La disponibilità è cambiata. Aggiorna le quantità e riprova.", aggiornaStock: true }, 409);
    }
    if (error?.message === "richiesta_diversa") return risposta({ error: "Richiesta già registrata con altri dati." }, 409);
    if (error || !data) throw error;
    if (data.annullato) return risposta({ error: "La richiesta è stata annullata." }, 409);

    const destinatario = process.env.NOTIFICA_EMAIL || "info@ferrovialibera.it";
    const invii = await Promise.allSettled([
      data.email_cliente || inviaEmail(data, email, false, key, mittente),
      data.email_associazione || inviaEmail(data, destinatario, true, key, mittente),
    ]);
    const [cliente, associazione] = invii.map(esito => esito.status === "fulfilled" && esito.value);
    if (cliente !== data.email_cliente || associazione !== data.email_associazione) {
      await db.from("calendario_2027_richieste").update({
        ...(cliente ? { email_cliente: true } : {}),
        ...(associazione ? { email_associazione: true } : {}),
      }).eq("id", id);
    }
    return risposta({
      codice: id.slice(0, 8).toUpperCase(),
      emailInviata: cliente,
      preventivo: data.modalita === "preventivo",
      bonifico: data.totale === null ? null : coordinateBonifico(),
    });
  } catch {
    return risposta({ error: "Servizio momentaneamente non disponibile. Riprova tra poco." }, 503);
  }
}

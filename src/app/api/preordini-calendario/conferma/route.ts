import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { type Richiesta } from "@/lib/calendario2027";
import { coordinateBonifico, inviaEmail } from "@/lib/calendarioEmail";

function risposta(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  const chiave = process.env.RESEND_API_KEY;
  const mittente = process.env.NOTIFICA_FROM;
  if (!chiave || !mittente) return risposta({ error: "Servizio temporaneamente indisponibile." }, 503);
  const credenziale = await req.text();
  if (!/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}\.[\da-f]{64}$/i.test(credenziale)) {
    return risposta({ error: "Link non valido." }, 400);
  }
  const [id, token] = credenziale.split(".");
  const db = supabaseAdmin();
  const { data: ordine, error } = await db.rpc("calendario_2027_conferma", {
    p_id: id, p_hash: createHash("sha256").update(token).digest("hex"),
  }).single<Richiesta>();
  if (error?.message === "gia_confermata") return risposta({ messaggio: "La richiesta è già stata confermata." });
  if (error?.message === "limite_copie") return risposta({ error: "Il limite online è cinque copie per email. Per un ordine di gruppo scrivi a info@ferrovialibera.it." }, 409);
  if (error?.message === "disponibilita_insufficiente") return risposta({ error: "Le copie richieste sono esaurite. Nessun pagamento è dovuto." }, 409);
  if (error?.message === "verifica_non_valida") return risposta({ error: "Il link è scaduto o non è valido." }, 410);
  if (error || !ordine) return risposta({ error: "Verifica temporaneamente indisponibile. Riprova." }, 503);
  const destinatario = process.env.NOTIFICA_EMAIL || "info@ferrovialibera.it";
  const invii = await Promise.allSettled([
    inviaEmail(ordine, ordine.email, false, chiave, mittente),
    inviaEmail(ordine, destinatario, true, chiave, mittente),
  ]);
  const [cliente, associazione] = invii.map(r => r.status === "fulfilled" && r.value);
  await db.from("calendario_2027_richieste").update({email_cliente: cliente, email_associazione: associazione}).eq("id", id);
  const codice = id.slice(0, 8).toUpperCase();
  return risposta({
    messaggio: (ordine.modalita === "preventivo" ? "Richiesta di preventivo confermata" : "Preordine confermato") +
      " · " + codice + ". " + (cliente ? "Ti abbiamo inviato i dettagli via email." : "Per il riepilogo scrivi a info@ferrovialibera.it indicando il codice."),
    bonifico: ordine.totale === null ? null : coordinateBonifico(), totale: ordine.totale, codice,
  });
}

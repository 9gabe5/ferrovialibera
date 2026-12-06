import { NextResponse } from "next/server";
import { calcolaOrdine } from "@/lib/calendario2027";
import { supabaseAdmin } from "@/lib/supabase";

import { createHash, createHmac } from "node:crypto";
import { rateLimitKey } from "@/lib/avvento/server";

export const dynamic = "force-dynamic";

function risposta(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function testo(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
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

  const dominio = email.split("@")[1];
  if (typeof b.email !== "string" || b.email.trim().length > 254 ||
      /(^|\.)(example\.(com|net|org)|example|invalid|localhost|test)$/.test(dominio)) {
    return risposta({ error: "Inserisci una casella email reale per ricevere la conferma." }, 400);
  }
  const ordine = calcolaOrdine(a3, a5, consegna);
  if (ordine.modalita !== "preventivo" && a3 + a5 > 5) return risposta({ error: "Puoi prenotare fino a cinque copie. Per gruppi scrivi a info@ferrovialibera.it." }, 400);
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
    const ip = req.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim();
    if (process.env.VERCEL && !ip) return risposta({ error: "Verifica temporaneamente indisponibile." }, 503);
    await rateLimitKey("calendario:rete:" + (ip || "locale"), 20);
    const segreto = process.env.CALENDARIO_TURNSTILE_SECRET;
    if (segreto || process.env.NEXT_PUBLIC_CALENDARIO_TURNSTILE_SITE_KEY) {
      if (!segreto || !process.env.NEXT_PUBLIC_CALENDARIO_TURNSTILE_SITE_KEY) throw new Error("CONFIG");
      if (typeof b.token !== "string" || !b.token || b.token.length > 2048) return risposta({ error: "Completa la verifica antispam." }, 400);
      const controllo = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
        method: "POST", body: new URLSearchParams({ secret: segreto, response: b.token }),
        signal: AbortSignal.timeout(6000),
      });
      if (!controllo.ok) throw new Error("TURNSTILE");
      const esito = await controllo.json();
      if (!esito.success || esito.action !== "preordine" ||
          !["ferrovialibera.it","www.ferrovialibera.it"].includes(esito.hostname)) {
        return risposta({ error: "Verifica antispam scaduta o non valida. Riprova." }, 400);
      }
    }
    await rateLimitKey("calendario:email:" + email, 3);
    const dati = {
      p_a3: a3, p_a5: a5, p_nome: nome, p_email: email,
      p_indirizzo: indirizzo, p_modalita: ordine.modalita, p_totale: ordine.totale,
    };
    const token = createHmac("sha256", process.env.SUPABASE_SERVICE_ROLE_KEY!)
      .update("calendario-verifica-v1:" + id + ":" + JSON.stringify(dati)).digest("hex");
    const hash = createHash("sha256").update(token).digest("hex");
    const { error } = await db.from("calendario_2027_verifiche").insert({ id, dati, token_hash: hash });
    if (error && error.code !== "23505") throw error;
    if (error) {
      const { data: precedente, error: lettura } = await db.from("calendario_2027_verifiche")
        .select("token_hash,scade_il,confermata_il,annullata").eq("id", id).single();
      if (lettura) throw lettura;
      if (precedente.token_hash !== hash || precedente.annullata || precedente.confermata_il ||
          Date.parse(precedente.scade_il) <= Date.now()) {
        return risposta({ error: "Richiesta chiusa o modificata. Ricarica la pagina per ricominciare." }, 409);
      }
    }
    const link = "https://www.ferrovialibera.it/negozio/calendario-2027/conferma#" + id + "." + token;
    const esito = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: "Bearer " + key, "Content-Type": "application/json",
        "Idempotency-Key": "calendario-verifica/" + id },
      body: JSON.stringify({ from: mittente, to: [email], subject: "Conferma la richiesta · I Binari del Tempo",
        text: "Hai richiesto " + a3 + " calendari A3 e " + a5 + " calendari A5. Conferma entro 30 minuti: " + link +
          "\nLe disponibilità saranno verificate alla conferma. Se non hai inviato la richiesta puoi ignorare questa email." }),
      signal: AbortSignal.timeout(6000),
    });
    if (!esito.ok) throw new Error("MAIL");
    return risposta({ verifica: true });
  } catch (errore) {
    if (errore instanceof Error && errore.message === "RATE") return risposta({ error: "Troppi tentativi. Riprova tra dieci minuti." }, 429);
    return risposta({ error: "Servizio momentaneamente non disponibile. Riprova tra poco." }, 503);
  }
}

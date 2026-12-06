"use server";

import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/adminAuth";
import { supabaseAdmin } from "@/lib/supabase";

export async function aggiorna(form: FormData) {
  if (!(await isAdmin())) throw new Error("Accesso riservato.");
  const campo = form.get("campo");
  if (campo !== "consegnato" && campo !== "sospetto") throw new Error("Campo non valido.");
  const valore = form.get("valore") === "1";
  const { data, error } = await supabaseAdmin().from("calendario_2027_richieste")
    .update({ [campo]: valore }).eq("id", String(form.get("id"))).eq("annullato", false).select("id").single();
  if (error || !data) throw new Error("Aggiornamento non riuscito. Ricarica la pagina.");
  revalidatePath("/admin/calendario-2027");
}

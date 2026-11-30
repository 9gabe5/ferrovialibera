export const prezzoA3 = 1000;
export const prezzoA5 = 500;
export const prezzoPacco = 850;

export type Disponibilita = { a3: number; a5: number };
export type Consegna = "roma" | "spedizione" | "preventivo";
export type Indirizzo = { via: string; cap: string; comune: string; provincia: string };
export type Richiesta = Disponibilita & {
  id: string;
  nome: string;
  email: string;
  indirizzo: Indirizzo | null;
  modalita: Consegna;
  totale: number | null;
  annullato: boolean;
  email_cliente: boolean;
  email_associazione: boolean;
};

export function importo(centesimi: number) {
  return new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" }).format(centesimi / 100);
}

export function calcolaOrdine(a3: number, a5: number, consegna: "roma" | "spedizione") {
  const subtotale = a3 * prezzoA3 + a5 * prezzoA5;

  // Prima delle misure del campione, la tariffa fissa copre al massimo una copia per formato.
  const preventivo = consegna === "spedizione" && (a3 > 1 || a5 > 1);
  const modalita: Consegna = preventivo ? "preventivo" : consegna;
  const spedizione = consegna === "spedizione" ? (preventivo ? null : prezzoPacco) : 0;
  const totale = spedizione === null ? null : subtotale + spedizione;
  return { subtotale, spedizione, totale, modalita };
}

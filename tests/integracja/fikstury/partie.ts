import { randomUUID } from "node:crypto";
import { klientSerwisowy } from "./srodowisko";

// Fikstura partii w lokalizacji (issue #43, N3, ADR-011 pkt 4): zakłada i usuwa partię testową z
// ruchem przyjęcia do lokalizacji wyłącznie kluczem service_role w lokalnej bazie. Numer partii ma
// przedrostek LOD-TEST- i losowy sufiks; dane syntetyczne.

export interface PartiaFikstury {
  id: string;
  numer: string;
}

/** Zakłada partię smaku z ruchem `production` o `ilosc` szt. do lokalizacji (np. Mroźni). */
export async function zalozPartieWLokalizacji(
  smakId: string,
  lokalizacja: string,
  ilosc: number,
  utworzylId: string,
): Promise<PartiaFikstury> {
  const serwis = klientSerwisowy();
  const numer = `LOD-TEST-${randomUUID().slice(0, 8)}`;
  const { data, error } = await serwis
    .from("production_batches")
    .insert({ batch_number: numer, flavor_id: smakId, quantity: ilosc })
    .select("id")
    .single();
  if (error || !data) throw new Error(`Fikstura partii: nie założono partii (${error?.code ?? "?"})`);
  const { error: bladRuchu } = await serwis.from("inventory_moves").insert({
    batch_id: data.id,
    to_location: lokalizacja,
    quantity: ilosc,
    type: "production",
    created_by: utworzylId,
  });
  if (bladRuchu) throw new Error(`Fikstura partii: nie zapisano przyjęcia (${bladRuchu.code})`);
  return { id: data.id as string, numer };
}

/** Stan partii w lokalizacji: suma przyjęć minus suma wydań (odczyt kluczem service_role). */
export async function stanPartii(partiaId: string, lokalizacja: string): Promise<number> {
  const serwis = klientSerwisowy();
  const { data, error } = await serwis
    .from("inventory_moves")
    .select("quantity, from_location, to_location")
    .eq("batch_id", partiaId);
  if (error) throw new Error(`Fikstura partii: odczyt ruchów nie powiódł się (${error.code})`);
  return (data ?? []).reduce((suma, r) => {
    const ilosc = Number(r.quantity);
    if (r.to_location === lokalizacja) suma += ilosc;
    if (r.from_location === lokalizacja) suma -= ilosc;
    return suma;
  }, 0);
}

/** Usuwa partie testowe razem z ich ruchami (klucz service_role). */
export async function usunPartie(partieId: readonly string[]): Promise<void> {
  if (partieId.length === 0) return;
  const serwis = klientSerwisowy();
  await serwis.from("inventory_moves").delete().in("batch_id", partieId);
  await serwis.from("production_batches").delete().in("id", partieId);
}

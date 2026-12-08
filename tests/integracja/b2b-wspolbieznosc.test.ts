import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { hasloStartowe, usunKonta, zalozKonta } from "./fikstury/konta";
import { HASLO_SEED, klientSerwisowy, SEED, zaloguj, type Sesja } from "./fikstury/srodowisko";

// W-59/K5: parseB2BError z kodu ekranu; klient przeglądarkowy i kontekst logowania nie są tu potrzebne
// (test używa własnych klientów z fikstur), więc atrapy jak w tests/jednostkowe/alokacje-b2b.test.ts.
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: null }) }));

import { parseB2BError } from "@/hooks/useB2B";

// F-25/K2 (issue #11, karta F-25, „Zachowanie do zachowania”): Given dostępne 3 kuwety smaku, When
// dwóch klientów B2B jednocześnie składa zamówienie po 3 przez submit_b2b_order, Then jedno przechodzi,
// drugie dostaje błąd braku ilości. Błąd RPC ma prefiks OVERBOOK, który frontend (parseB2BError)
// pokazuje jako „Brak wystarczającej ilości …”.
//
// Przygotowanie (klucz service_role): drugi klient B2B (konto syntetyczne) i widoczność Śmietanki
// ustawiona tak, żeby dostępne = min(b2b_visible_qty, pełne w mroźni) − aktywne rezerwacje = 3.
// Po teście: zamówienia testu usunięte, widoczność przywrócona, konto drugiego klienta usunięte.

const serwis = klientSerwisowy();
const adresDrugiego = `klient-b2b-2-${randomUUID()}@example.test`;
let smietanka: string;
let pierwotnaWidocznosc: number;
let klient1: Sesja;
let klient2: Sesja;
const zadania = [randomUUID(), randomUUID()];

async function dostepne(): Promise<number> {
  const { data: smak } = await serwis.from("flavors").select("b2b_visible_qty").eq("id", smietanka).single();
  const { data: mroznia } = await serwis
    .from("freezer_summary")
    .select("total_full_qty")
    .eq("flavor_id", smietanka)
    .single();
  const { data: rez } = await serwis
    .from("b2b_reservations")
    .select("quantity")
    .eq("flavor_id", smietanka)
    .eq("is_active", true);
  const zarezerwowane = (rez ?? []).reduce((s, r) => s + Number(r.quantity), 0);
  return Math.min(Number(smak?.b2b_visible_qty ?? 0), Number(mroznia?.total_full_qty ?? 0)) - zarezerwowane;
}

beforeAll(async () => {
  const { data: smak, error } = await serwis
    .from("flavors")
    .select("id, b2b_visible_qty")
    .eq("slug", "smietanka")
    .single();
  if (error || !smak) throw new Error("Brak Śmietanki w seedzie");
  smietanka = smak.id as string;
  pierwotnaWidocznosc = Number(smak.b2b_visible_qty);

  const { data: rez } = await serwis
    .from("b2b_reservations")
    .select("quantity")
    .eq("flavor_id", smietanka)
    .eq("is_active", true);
  const zarezerwowane = (rez ?? []).reduce((s, r) => s + Number(r.quantity), 0);
  await serwis.from("flavors").update({ b2b_visible_qty: zarezerwowane + 3 }).eq("id", smietanka);

  const haslo = hasloStartowe();
  await zalozKonta([adresDrugiego], haslo, "b2b_client");
  klient1 = await zaloguj(SEED.klientB2b.email, HASLO_SEED, "klient B2B z seeda");
  klient2 = await zaloguj(adresDrugiego, haslo, "drugi klient B2B");
});

afterAll(async () => {
  await serwis.from("b2b_orders").delete().in("client_request_id", zadania);
  if (smietanka) await serwis.from("flavors").update({ b2b_visible_qty: pierwotnaWidocznosc }).eq("id", smietanka);
  await usunKonta([adresDrugiego]);
});

describe("F-25/K2: współbieżne zamówienia B2B", () => {
  it("warunek wstępny: dostępne dokładnie 3 kuwety Śmietanki", async () => {
    expect(await dostepne()).toBe(3);
  });

  it("F-25/K2: dwóch klientów jednocześnie zamawia po 3: jedno przechodzi, drugie dostaje OVERBOOK", async () => {
    const wywolanie = (s: Sesja, idZadania: string) =>
      s.klient.rpc("submit_b2b_order", {
        _items: [{ flavor_id: smietanka, quantity: 3 }],
        _notes: "T4: F-25/K2 współbieżność",
        _delivery_date: null,
        _client_request_id: idZadania,
      });
    const wyniki = await Promise.all([wywolanie(klient1, zadania[0]), wywolanie(klient2, zadania[1])]);

    const udane = wyniki.filter((w) => !w.error);
    const odrzucone = wyniki.filter((w) => w.error);
    expect(udane).toHaveLength(1);
    expect(odrzucone).toHaveLength(1);
    expect(odrzucone[0].error?.message ?? "").toMatch(/^OVERBOOK:/);
    // W-59/K5 (issue #104): prawdziwy komunikat bazy (bez prefiksu) daje na ekranie konkretny powód.
    expect(parseB2BError(odrzucone[0].error?.message ?? "")).toMatch(/^Brak wystarczającej ilości/);
    expect((udane[0].data as { idempotent?: boolean }).idempotent).toBe(false);
    expect(await dostepne()).toBe(0);
  });
});

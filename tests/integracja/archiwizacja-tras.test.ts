import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { hasloStartowe, nowyAdres, usunKonta, zalozKonta } from "./fikstury/konta";
import { HASLO_SEED, SEED, klientSerwisowy, zaloguj, type Sesja } from "./fikstury/srodowisko";

// Archiwizacja tras przez prezesa (issue #147, T43; karta W-73, kryterium W-73/K2; ADR-034 pkt 1–2).
// Punkt wejścia: POST /rest/v1/rpc/archiwizuj_rekord, to samo wywołanie, które robi useArchive z menu
// ArchiveActionMenu w „Trasach” i „Porządkowaniu”.
//
// - W-73/K2: Given punkt trasy kierowcy A (konto testowe z rolą driver, nie prezes), when prezes z seeda
//   archiwizuje go i przywraca, then oba zapisy się udają, a w bazie zmieniają się tylko kolumny archiwum
//   (W-73 R3: kierowca, status i ilość bez zmian).
// - W-73 R4: drugie przywrócenie (punkt już aktywny) to błąd P0002 z tekstem karty, nie cichy sukces.
//
// Przygotowanie (klucz service_role, tylko lokalny Supabase): konto kierowcy @example.test i punkt trasy
// do Punktu Rynek z seeda; po teście oba są usuwane.

const serwis = klientSerwisowy();
const adresKierowcy = nowyAdres("n13-archiwizacja-kierowca");
const KOMUNIKAT = "Nie udało się zarchiwizować: rekord nie istnieje albo nie masz do niego uprawnień.";
const KOLUMNY = "id, driver_id, status, name, address, delivery_date, archived_at, archived_by, archive_reason";

let prezes: Sesja;
let kierowcaId: string;
let punktId: string | null = null;

interface Punkt {
  id: string;
  driver_id: string;
  status: string;
  name: string;
  address: string;
  delivery_date: string;
  archived_at: string | null;
  archived_by: string | null;
  archive_reason: string | null;
}

async function punkt(): Promise<Punkt> {
  const { data, error } = await serwis.from("delivery_points").select(KOLUMNY).eq("id", punktId).single();
  if (error) throw new Error(`Odczyt delivery_points nie powiódł się (${error.code})`);
  return data as Punkt;
}

function archiwizuj(s: Sesja, archiwizuj: boolean, powod?: string) {
  return s.klient.rpc("archiwizuj_rekord", {
    p_tabela: "delivery_points",
    p_id: punktId,
    p_archiwizuj: archiwizuj,
    ...(powod !== undefined ? { p_powod: powod } : {}),
  });
}

beforeAll(async () => {
  const [kierowca] = await zalozKonta([adresKierowcy], hasloStartowe(), "driver");
  kierowcaId = kierowca.userId;
  const { data, error } = await serwis
    .from("delivery_points")
    .insert({
      driver_id: kierowcaId,
      location_id: SEED.punktRynek,
      name: "Integracja W-73 trasa kierowcy A",
      address: "ul. Testowa 3, 00-001 Testowo",
      status: "pending",
      delivery_date: new Date().toISOString().slice(0, 10),
      recipient_confirmed: false,
    })
    .select("id")
    .single();
  if (error) throw new Error(`Wstawienie punktu trasy nie powiodło się (${error.code})`);
  punktId = (data as { id: string }).id;
  prezes = await zaloguj(SEED.prezes.email, HASLO_SEED, "prezes z seeda");
});

afterAll(async () => {
  if (punktId) await serwis.from("delivery_points").delete().eq("id", punktId);
  await usunKonta([adresKierowcy]);
});

describe("W-73: archiwizacja tras przez prezesa (archiwizuj_rekord)", () => {
  it("W-73/K2: prezes archiwizuje i przywraca punkt trasy innego kierowcy; oba zapisy się udają, zmieniają się tylko kolumny archiwum", async () => {
    const przed = await punkt();
    expect(przed.driver_id).toBe(kierowcaId);
    expect(przed.driver_id).not.toBe(prezes.userId);
    expect(przed.archived_at).toBeNull();

    const zapis = await archiwizuj(prezes, true, "  Integracja W-73/K2  ");
    expect(zapis.error).toBeNull();
    expect(zapis.data).toMatchObject({ id: punktId, tabela: "delivery_points", zarchiwizowany: true });

    const poArchiwizacji = await punkt();
    expect(poArchiwizacji.archived_at).not.toBeNull();
    expect(poArchiwizacji.archived_by).toBe(prezes.userId);
    expect(poArchiwizacji.archive_reason).toBe("Integracja W-73/K2");
    // W-73 R3: dostawa bez zmian.
    expect({ ...poArchiwizacji, archived_at: null, archived_by: null, archive_reason: null }).toEqual(przed);

    const przywrocenie = await archiwizuj(prezes, false);
    expect(przywrocenie.error).toBeNull();
    expect(przywrocenie.data).toMatchObject({ id: punktId, tabela: "delivery_points", zarchiwizowany: false });

    expect(await punkt()).toEqual(przed);
  });

  it("W-73 R4: przywrócenie punktu, który nie jest w archiwum, kończy się błędem P0002 z tekstem karty", async () => {
    const wynik = await archiwizuj(prezes, false);
    expect(wynik.data).toBeNull();
    expect(wynik.error?.code).toBe("P0002");
    expect(wynik.error?.message).toBe(KOMUNIKAT);
    expect((await punkt()).archived_at).toBeNull();
  });
});

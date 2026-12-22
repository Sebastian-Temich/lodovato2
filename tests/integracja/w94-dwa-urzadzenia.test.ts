import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { hasloStartowe, nowyAdres, usunKonta, zalozKonta, type KontoFikstury } from "./fikstury/konta";
import { sesja, wywolajFunkcje, zaloguj, type Sesja } from "./fikstury/srodowisko";

// W-94/K4 (issue #263, T78; ADR-043 pkt 2 i 5): konto zalogowane na dwóch klientach zmienia hasło na jednym.
// Pierwszy klient robi to, co aplikacja (AuthContext.zmienHaslo): konto-haslo, potem logowanie nowym hasłem.

let haslo: string;
let konto: KontoFikstury;
let adres: string;

beforeEach(async () => {
  haslo = hasloStartowe();
  adres = nowyAdres("w94-dwa-urzadzenia");
  [konto] = await zalozKonta([adres], haslo, "warehouse");
});

afterEach(async () => {
  await usunKonta([adres]);
});

async function liczbaSmakow({ klient }: Sesja): Promise<number> {
  const { data, error } = await klient.from("flavors").select("id");
  expect(error).toBeNull();
  return data?.length ?? 0;
}

describe("W-94/K4: zmiana hasła na jednym z dwóch urządzeń", () => {
  it("drugie od razu nie odświeża sesji i nie ma dostępu do danych, pierwsze zostaje zalogowane", async () => {
    const pierwsze = await zaloguj(konto.email, haslo, "pierwsze urządzenie");
    const drugie = await zaloguj(konto.email, haslo, "drugie urządzenie");
    expect(await liczbaSmakow(drugie)).toBeGreaterThan(0);

    // iat ma pełne sekundy: zmiana dopiero w następnej, żeby token drugiego urządzenia był starszy.
    await new Promise((gotowe) => setTimeout(gotowe, 1_100));
    const nowe = hasloStartowe();
    const odp = await wywolajFunkcje("konto-haslo", sesja(pierwsze), { noweHaslo: nowe, obecneHaslo: haslo });
    expect(odp).toEqual({ status: 200, dane: { success: true } });
    const logowanie = await pierwsze.klient.auth.signInWithPassword({ email: konto.email, password: nowe });
    expect(logowanie.error).toBeNull();

    // Drugie urządzenie, token dostępu jeszcze niewygasły: odczyt pusty (RLS), zapis i zmiana hasła odrzucone.
    expect(await liczbaSmakow(drugie)).toBe(0);
    const zapis = await drugie.klient.from("transfer_orders").insert({
      recipient_type: "pos",
      recipient_name: "Próba W-94",
      created_by: konto.userId,
    });
    expect(zapis.error?.code).toBe("42501");
    const zmiana = await wywolajFunkcje("konto-haslo", sesja(drugie), { noweHaslo: hasloStartowe(), obecneHaslo: nowe });
    expect(zmiana.status).toBe(401);

    const odswiezenie = await drugie.klient.auth.refreshSession();
    expect(odswiezenie.error).not.toBeNull();
    expect(odswiezenie.data.session).toBeNull();

    // Pierwsze urządzenie: dane i odświeżenie sesji działają.
    expect(await liczbaSmakow(pierwsze)).toBeGreaterThan(0);
    expect((await pierwsze.klient.auth.refreshSession()).error).toBeNull();
    expect(await liczbaSmakow(pierwsze)).toBeGreaterThan(0);
  });
});

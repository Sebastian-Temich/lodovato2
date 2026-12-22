import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { resetujHaslo, zalozKonto, type KlientKont } from "../../supabase/functions/admin-users/konta";
import {
  hasloStartowe,
  idKontAuth,
  liczbaRol,
  nowyAdres,
  profilKonta,
  roleKonta,
  usunKonta,
  zalozKonta,
  znajdzKonta,
  type KontoFikstury,
} from "./fikstury/konta";
import {
  BEZ_NAGLOWKA,
  czyLoguje,
  HASLO_SEED,
  KLUCZ_ANON,
  klientAnon,
  klientSerwisowy,
  SEED,
  sesja,
  SUPABASE_ANON_KEY,
  SUPABASE_URL,
  wywolajFunkcje,
  zaloguj,
  type Autoryzacja,
  type Sesja,
} from "./fikstury/srodowisko";

// Edge function admin-users (issue #31, ADR-005 pkt 4, karty W-01 i F-03): endpoint
// POST /functions/v1/admin-users z `supabase functions serve` (job CI integracja). Każda akcja bez
// nagłówka, kluczem anon, sesją roli bez uprawnień (warehouse) i sesją admina; skutki odczytane kluczem
// service_role. Konta fikstury: adresy @example.test z tests/integracja/fikstury/konta.ts.
// Regresja B-605, B-208 i B-214 (N1): akcji bootstrap_users nie ma, każde wywołanie bez skutku.
// N17 (issue #242, W-89/K3, K5; ADR-041 pkt 6): rola ceo odrzucona („Nieprawidłowa rola”), ochrona
// ostatniego administratora liczy tylko admin; konto dawnego prezesa z seeda ma rolę admin.

let admin: Sesja;
let magazyn: Sesja;
let dawnyPrezes: Sesja;

beforeAll(async () => {
  admin = await zaloguj(SEED.admin.email, HASLO_SEED, "admin z seeda");
  magazyn = await zaloguj(SEED.magazyn.email, HASLO_SEED, "magazyn z seeda");
  dawnyPrezes = await zaloguj(SEED.prezes.email, HASLO_SEED, "dawny prezes z seeda (admin)");
});

/** Konto fikstury z rolą warehouse i hasłem startowym; sprzątane po każdym teście. */
let haslo: string;
let konto: KontoFikstury;
let adresy: string[];

beforeEach(async () => {
  haslo = hasloStartowe();
  adresy = [nowyAdres("admin-users")];
  [konto] = await zalozKonta(adresy, haslo, "warehouse");
});

afterEach(async () => {
  await usunKonta(adresy);
});

/** Nowy adres @example.test sprzątany po teście (konto, które nie powinno powstać albo powstaje). */
function adresDoSprzatania(przedrostek: string): string {
  const adres = nowyAdres(przedrostek);
  adresy.push(adres);
  return adres;
}

const ODMOWY: [string, () => Autoryzacja, number][] = [
  ["bez nagłówka Authorization", () => BEZ_NAGLOWKA, 401],
  ["kluczem anon", () => KLUCZ_ANON, 401],
  ["sesją roli bez uprawnień (warehouse)", () => sesja(magazyn), 403],
];

describe("admin-users: bootstrap_users nie istnieje (W-01/K1, B-605, B-208, B-214)", () => {
  async function stanKonta() {
    return {
      role: await roleKonta(konto.userId),
      profil: await profilKonta(konto.userId),
      konta: await idKontAuth(),
    };
  }

  const PRZYPADKI: [string, () => Autoryzacja, number][] = [
    ...ODMOWY,
    ["sesją admina", () => sesja(admin), 400],
  ];

  for (const [opis, autoryzacja, kod] of PRZYPADKI) {
    it(`B-208, B-214 (B-605): bootstrap_users ${opis}: ${kod}, hasło, role, profil i konta Auth bez zmian`, async () => {
      const przed = await stanKonta();
      const noweHaslo = hasloStartowe();
      const adresNowy = adresDoSprzatania("bootstrap-nowe");
      const odp = await wywolajFunkcje("admin-users", autoryzacja(), {
        action: "bootstrap_users",
        users: [
          { email: konto.email, password: noweHaslo, name: "Bootstrap Testowy" },
          { email: adresNowy, password: noweHaslo, name: "Bootstrap Nowy" },
        ],
      });

      expect(odp.status).toBe(kod);
      if (kod === 400) expect(odp.dane?.error).toBe("Nieznana akcja");
      expect(await czyLoguje(konto.email, haslo)).toBe(true);
      expect(await czyLoguje(konto.email, noweHaslo)).toBe(false);
      expect((await znajdzKonta([adresNowy])).size).toBe(0);
      expect(await stanKonta()).toEqual(przed);
    });
  }

  it("B-208 (B-605): podwójne wysłanie bootstrap_users kluczem anon nadal bez skutku", async () => {
    const noweHaslo = hasloStartowe();
    const tresc = {
      action: "bootstrap_users",
      users: [{ email: konto.email, password: noweHaslo, name: "Bootstrap Testowy" }],
    };
    expect((await wywolajFunkcje("admin-users", KLUCZ_ANON, tresc)).status).toBe(401);
    expect((await wywolajFunkcje("admin-users", KLUCZ_ANON, tresc)).status).toBe(401);
    expect(await czyLoguje(konto.email, haslo)).toBe(true);
  });
});

describe("admin-users: odmowa bez skutku dla każdej akcji (W-01/K2)", () => {
  for (const [opis, autoryzacja, kod] of ODMOWY) {
    it(`list_users ${opis}: ${kod}`, async () => {
      const odp = await wywolajFunkcje("admin-users", autoryzacja(), { action: "list_users" });
      expect(odp.status).toBe(kod);
      expect(odp.dane?.users).toBeUndefined();
    });

    it(`create_user ${opis}: ${kod}, konto nie powstaje`, async () => {
      const adresNowy = adresDoSprzatania("create-odmowa");
      const odp = await wywolajFunkcje("admin-users", autoryzacja(), {
        action: "create_user",
        email: adresNowy,
        password: hasloStartowe(),
        name: "Konto Odmowa",
        role: "admin",
      });
      expect(odp.status).toBe(kod);
      expect((await znajdzKonta([adresNowy])).size).toBe(0);
    });

    it(`delete_user ${opis}: ${kod}, konto nie znika`, async () => {
      const odp = await wywolajFunkcje("admin-users", autoryzacja(), {
        action: "delete_user",
        userId: konto.userId,
      });
      expect(odp.status).toBe(kod);
      expect((await znajdzKonta([konto.email])).get(konto.email)?.id).toBe(konto.userId);
      expect(await czyLoguje(konto.email, haslo)).toBe(true);
    });

    it(`reset_password ${opis}: ${kod}, logowanie starym hasłem działa`, async () => {
      const noweHaslo = hasloStartowe();
      const odp = await wywolajFunkcje("admin-users", autoryzacja(), {
        action: "reset_password",
        userId: konto.userId,
        newPassword: noweHaslo,
      });
      expect(odp.status).toBe(kod);
      expect(await czyLoguje(konto.email, haslo)).toBe(true);
      expect(await czyLoguje(konto.email, noweHaslo)).toBe(false);
    });

    it(`update_role ${opis}: ${kod}, rola bez zmian`, async () => {
      const odp = await wywolajFunkcje("admin-users", autoryzacja(), {
        action: "update_role",
        userId: konto.userId,
        newRole: "admin",
      });
      expect(odp.status).toBe(kod);
      expect(await roleKonta(konto.userId)).toEqual(["warehouse"]);
    });
  }
});

describe("admin-users: akcje F-03 sesją uprawnioną (W-01/K3)", () => {
  it("list_users sesją admina: 200 i lista kont z rolami z seeda", async () => {
    const odp = await wywolajFunkcje("admin-users", sesja(admin), { action: "list_users" });
    expect(odp.status).toBe(200);
    const uzytkownicy = (odp.dane?.users ?? []) as { role: string | null }[];
    expect(uzytkownicy.length).toBeGreaterThanOrEqual(9);
    expect(uzytkownicy.some((u) => u.role === "admin")).toBe(true);
  });

  it("W-89/K2: list_users sesją dawnego prezesa (rola admin od N17): 200, konto …02 z rolą admin, nikt z rolą ceo", async () => {
    const odp = await wywolajFunkcje("admin-users", sesja(dawnyPrezes), { action: "list_users" });
    expect(odp.status).toBe(200);
    const uzytkownicy = (odp.dane?.users ?? []) as { userId: string; role: string | null }[];
    expect(uzytkownicy.find((u) => u.userId === SEED.prezes.id)?.role).toBe("admin");
    expect(uzytkownicy.some((u) => u.role === "ceo")).toBe(false);
  });

  it("create_user sesją admina: 200, konto powstaje, loguje się i ma rolę", async () => {
    const adresNowy = adresDoSprzatania("create-admin");
    const hasloNowe = hasloStartowe();
    const odp = await wywolajFunkcje("admin-users", sesja(admin), {
      action: "create_user",
      email: adresNowy,
      password: hasloNowe,
      name: "Konto Nowe",
      role: "driver",
    });
    expect(odp.status).toBe(200);
    const nowe = (await znajdzKonta([adresNowy])).get(adresNowy);
    expect(nowe?.id).toBe(odp.dane?.userId);
    expect(await czyLoguje(adresNowy, hasloNowe)).toBe(true);
    expect(await roleKonta(nowe?.id ?? "")).toEqual(["driver"]);
  });

  it("W-07/K3: create_user sesją admina: e-mail w profilu równy adresowi konta Auth", async () => {
    const adresNowy = adresDoSprzatania("create-email");
    const odp = await wywolajFunkcje("admin-users", sesja(admin), {
      action: "create_user",
      email: adresNowy,
      password: hasloStartowe(),
      name: "Konto E-mail",
      role: "driver",
    });
    expect(odp.status).toBe(200);
    const userId = String(odp.dane?.userId ?? "");
    // Odczyt kluczem service_role; porównanie jako wartość logiczna, żeby adresy nie trafiły do logu.
    const { data, error } = await klientSerwisowy().auth.admin.getUserById(userId);
    expect(error).toBeNull();
    const profil = await profilKonta(userId);
    expect(typeof data.user?.email).toBe("string");
    expect(profil?.email === data.user?.email).toBe(true);
  });

  it("reset_password sesją admina: 200, konto loguje się nowym hasłem, a starym nie", async () => {
    const noweHaslo = hasloStartowe();
    const odp = await wywolajFunkcje("admin-users", sesja(admin), {
      action: "reset_password",
      userId: konto.userId,
      newPassword: noweHaslo,
    });
    expect(odp.status).toBe(200);
    expect(await czyLoguje(konto.email, noweHaslo)).toBe(true);
    expect(await czyLoguje(konto.email, haslo)).toBe(false);
  });

  it("update_role sesją admina: 200, konto ma nową rolę", async () => {
    const odp = await wywolajFunkcje("admin-users", sesja(admin), {
      action: "update_role",
      userId: konto.userId,
      newRole: "logistics",
    });
    expect(odp.status).toBe(200);
    expect(await roleKonta(konto.userId)).toEqual(["logistics"]);
    expect(await liczbaRol(konto.userId, "warehouse")).toBe(0);
  });

  it("delete_user sesją admina: 200, konto znika z Auth", async () => {
    const odp = await wywolajFunkcje("admin-users", sesja(admin), {
      action: "delete_user",
      userId: konto.userId,
    });
    expect(odp.status).toBe(200);
    expect((await znajdzKonta([konto.email])).size).toBe(0);
  });

  it("delete_user własnego konta sesją admina: 400 „Nie możesz usunąć swojego konta” (regresja F-03)", async () => {
    const odp = await wywolajFunkcje("admin-users", sesja(admin), {
      action: "delete_user",
      userId: SEED.admin.id,
    });
    expect(odp.status).toBe(400);
    expect(odp.dane?.error).toBe("Nie możesz usunąć swojego konta");
  });
});

// N18 (issue #261, T76; W-92/K3, K5, W-93/K5, K7, K8, W-96; ADR-043 pkt 3, 4, 6). Błędu pojedynczego kroku
// nie da się wywołać żądaniem HTTP, więc te przypadki wołają moduł funkcji (admin-users/konta.ts) na prawdziwej
// bazie i Supabase Auth, z błędem wymuszonym w jednym kroku.
const KOMUNIKAT_ZASADY = "Hasło musi mieć co najmniej 8 znaków, literę i cyfrę";
const SLABE_HASLA = [
  ["za krótkie", "abcde12"],
  ["bez cyfry", "abcdefgh"],
  ["bez litery", "12345678"],
  ["ponad 72 znaki", `${"a".repeat(72)}1`],
] as const;

async function stanHasla(s: Sesja): Promise<unknown> {
  const { data, error } = await s.klient.rpc("stan_mojego_hasla").single();
  expect(error).toBeNull();
  return data;
}

async function liczbaSmakow(s: Sesja): Promise<number> {
  const { data, error } = await s.klient.from("flavors").select("id");
  expect(error).toBeNull();
  return data?.length ?? 0;
}

const zalozPrzezAdmina = (email: string, password: string, role = "warehouse") =>
  wywolajFunkcje("admin-users", sesja(admin), { action: "create_user", email, password, name: "Konto N18", role });

describe("admin-users: konto z hasłem tymczasowym i zasada hasła (N18, W-92/K3, K5, W-96)", () => {
  it("W-92/K3: konto ma wybraną rolę i hasło tymczasowe: loguje się, ale nie czyta danych", async () => {
    const email = adresDoSprzatania("n18-create");
    const noweHaslo = hasloStartowe();
    const odp = await zalozPrzezAdmina(email, noweHaslo);
    expect(odp.status).toBe(200);
    expect(JSON.stringify(odp.dane)).not.toContain(noweHaslo);
    expect(await roleKonta(String(odp.dane?.userId))).toEqual(["warehouse"]);

    const nowe = await zaloguj(email, noweHaslo, "nowe konto");
    expect(await stanHasla(nowe)).toEqual({ haslo_tymczasowe: true, token_aktualny: true });
    expect(await liczbaSmakow(nowe)).toBe(0);
  });

  for (const [opis, slabe] of SLABE_HASLA) {
    it(`W-96: create_user i reset_password z hasłem ${opis}: 400 z tekstem zasady, bez skutku`, async () => {
      const email = adresDoSprzatania("n18-slabe");
      const nowe = await zalozPrzezAdmina(email, slabe);
      expect(nowe.status).toBe(400);
      expect(nowe.dane).toEqual({ error: KOMUNIKAT_ZASADY });
      expect((await znajdzKonta([email])).size).toBe(0);

      const reset = await wywolajFunkcje("admin-users", sesja(admin), {
        action: "reset_password",
        userId: konto.userId,
        newPassword: slabe,
      });
      expect(reset.status).toBe(400);
      expect(reset.dane).toEqual({ error: KOMUNIKAT_ZASADY });
      const s = await zaloguj(konto.email, haslo, "konto po odrzuconym resecie");
      expect(await stanHasla(s)).toEqual({ haslo_tymczasowe: false, token_aktualny: true });
    });
  }

  it("W-92/K5: adres zajęty: 400, a zgoda nie zostaje (signUp na zwolniony adres odrzucony)", async () => {
    const odp = await zalozPrzezAdmina(konto.email, hasloStartowe());
    expect(odp.status).toBe(400);
    expect(odp.dane).toEqual({ error: "Użytkownik z tym adresem email już istnieje" });
    expect(await czyLoguje(konto.email, haslo)).toBe(true);

    // Adres trzeba zwolnić: na zajętym signUp nie doszedłby do straży w bazie.
    await usunKonta([konto.email]);
    const { data, error } = await klientAnon().auth.signUp({ email: konto.email, password: hasloStartowe() });
    expect(error).not.toBeNull();
    expect(data.session).toBeNull();
    expect((await znajdzKonta([konto.email])).size).toBe(0);
  });

  it("W-92/K5: baza odrzuca rolę nowego konta: błąd, konto usunięte, log bez adresu i hasła", async () => {
    const email = adresDoSprzatania("n18-blad-roli");
    const noweHaslo = hasloStartowe();
    const kontaPrzed = await idKontAuth();
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      // Rola ceo dopuszczona na liście funkcji: zapis zatrzymuje dopiero straz_roli_bez_prezesa.
      const odp = await zalozKonto(
        klientSerwisowy(),
        { email, password: noweHaslo, name: "Konto N18", role: "ceo" },
        ["ceo"],
        SEED.admin.id,
      );
      expect(odp).toEqual({ status: 500, tresc: { error: "Błąd serwera" } });
      expect(await idKontAuth()).toEqual(kontaPrzed);
      const wpisy = log.mock.calls.flat().join(" ");
      expect(wpisy).toContain("create_user: rola P0001");
      expect(wpisy).not.toContain("usunięcie konta");
      expect(wpisy.includes(noweHaslo) || wpisy.includes(email)).toBe(false);
    } finally {
      log.mockRestore();
    }
  });

  it("uszkodzone żądanie: odpowiedź nie cytuje treści z hasłem", async () => {
    const sekret = hasloStartowe();
    const odp = await fetch(`${SUPABASE_URL}/functions/v1/admin-users`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${admin.token}`,
        "Content-Type": "application/json",
      },
      body: `"${sekret}" {`,
    });
    expect(odp.status).toBe(400);
    expect((await odp.text()).includes(sekret.slice(0, 8))).toBe(false);
  });
});

describe("admin-users: „Resetuj” odcina konto od razu (N18, W-93/K5, K8, R9)", () => {
  /** Klient service_role, w którym jeden krok „Resetuj” kończy się błędem. */
  function zBledem(krok: "haslo_oznacz_tymczasowe" | "haslo" | "konto_usun_sesje"): KlientKont {
    const serwis = klientSerwisowy();
    const blad = async () => ({ error: { code: "ATRAPA" } });
    return {
      rpc: (nazwa, argumenty) => (nazwa === krok ? blad() : serwis.rpc(nazwa, argumenty)),
      from: (tabela) => serwis.from(tabela),
      auth: {
        admin: {
          createUser: (dane) => serwis.auth.admin.createUser(dane),
          updateUserById: (id, zmiany) => (krok === "haslo" ? blad() : serwis.auth.admin.updateUserById(id, zmiany)),
          deleteUser: (id) => serwis.auth.admin.deleteUser(id),
        },
      },
    };
  }

  async function resetZBledem(krok: Parameters<typeof zBledem>[0], newPassword: string) {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const odp = await resetujHaslo(zBledem(krok), { userId: konto.userId, newPassword });
      const wpisy = log.mock.calls.flat().join(" ");
      expect(wpisy).toContain(`ATRAPA ${konto.userId}`);
      expect(wpisy.includes(newPassword) || wpisy.includes(konto.email)).toBe(false);
      return odp;
    } finally {
      log.mockRestore();
    }
  }

  const BLAD_RESETU = { status: 500, tresc: { error: "Nie udało się zresetować hasła. Spróbuj ponownie." } };

  it("W-93/K5: wydany wcześniej token nie czyta i nie zapisuje danych, sesja się nie odświeża, nowe hasło jest tymczasowe", async () => {
    const drugi = await zaloguj(konto.email, haslo, "drugi klient");
    expect(await liczbaSmakow(drugi)).toBeGreaterThan(0);

    const noweHaslo = hasloStartowe();
    const odp = await wywolajFunkcje("admin-users", sesja(admin), {
      action: "reset_password",
      userId: konto.userId,
      newPassword: noweHaslo,
    });
    expect(odp.status).toBe(200);
    expect(odp.dane).toEqual({ success: true });

    expect(await liczbaSmakow(drugi)).toBe(0);
    const zapis = await drugi.klient.from("transfer_orders").insert({
      recipient_type: "pos",
      recipient_name: "Próba N18",
      created_by: konto.userId,
    });
    expect(zapis.error?.code).toBe("42501");
    const odswiezenie = await drugi.klient.auth.refreshSession();
    expect(odswiezenie.error).not.toBeNull();
    expect(odswiezenie.data.session).toBeNull();

    const ponownie = await zaloguj(konto.email, noweHaslo, "logowanie hasłem tymczasowym");
    expect(await stanHasla(ponownie)).toEqual({ haslo_tymczasowe: true, token_aktualny: true });
  });

  it("W-93/K8: błąd zmiany hasła: 500, stare hasło zostaje, konto jest tymczasowe", async () => {
    const drugi = await zaloguj(konto.email, haslo, "drugi klient");
    const noweHaslo = hasloStartowe();
    expect(await resetZBledem("haslo", noweHaslo)).toEqual(BLAD_RESETU);
    expect(await liczbaSmakow(drugi)).toBe(0);
    expect(await czyLoguje(konto.email, noweHaslo)).toBe(false);
    const stare = await zaloguj(konto.email, haslo, "stare hasło");
    expect(await stanHasla(stare)).toMatchObject({ haslo_tymczasowe: true });
  });

  it("W-93/K8: błąd usunięcia sesji: 200 z czesciowo, nowe hasło działa, konto jest tymczasowe", async () => {
    const drugi = await zaloguj(konto.email, haslo, "drugi klient");
    const noweHaslo = hasloStartowe();
    expect(await resetZBledem("konto_usun_sesje", noweHaslo)).toEqual({
      status: 200,
      tresc: { success: true, czesciowo: true },
    });
    expect(await liczbaSmakow(drugi)).toBe(0);
    const nowe = await zaloguj(konto.email, noweHaslo, "nowe hasło");
    expect(await stanHasla(nowe)).toMatchObject({ haslo_tymczasowe: true });
  });

  it("R9: błąd oznaczenia konta: 500 bez zmiany hasła i bez utraty dostępu", async () => {
    const drugi = await zaloguj(konto.email, haslo, "drugi klient");
    const noweHaslo = hasloStartowe();
    expect(await resetZBledem("haslo_oznacz_tymczasowe", noweHaslo)).toEqual(BLAD_RESETU);
    expect(await liczbaSmakow(drugi)).toBeGreaterThan(0);
    expect(await czyLoguje(konto.email, noweHaslo)).toBe(false);
    expect(await czyLoguje(konto.email, haslo)).toBe(true);
  });
});

describe("admin-users: administrator z hasłem tymczasowym (N18, W-93/K7, R11)", () => {
  it("każda akcja 403 bez skutku, a po haslo_zakoncz_zmiane każda działa", async () => {
    const adresAdmina = adresDoSprzatania("n18-admin");
    const hasloAdmina = hasloStartowe();
    const [kontoAdmina] = await zalozKonta([adresAdmina], hasloAdmina, "admin", { tymczasowe: true });
    const adresNowy = adresDoSprzatania("n18-k7-nowe");
    const noweHaslo = hasloStartowe();
    // delete_user na końcu: usuwa konto, na którym działają pozostałe akcje.
    const akcje = [
      { action: "list_users" },
      { action: "create_user", email: adresNowy, password: hasloStartowe(), name: "Konto K7", role: "driver" },
      { action: "update_role", userId: konto.userId, newRole: "logistics" },
      { action: "reset_password", userId: konto.userId, newPassword: noweHaslo },
      { action: "delete_user", userId: konto.userId },
    ];

    const tymczasowy = await zaloguj(adresAdmina, hasloAdmina, "administrator z hasłem tymczasowym");
    for (const tresc of akcje) {
      const odp = await wywolajFunkcje("admin-users", sesja(tymczasowy), tresc);
      expect(odp.status, tresc.action).toBe(403);
      expect(odp.dane, tresc.action).toEqual({ error: "Brak uprawnień administratora" });
    }
    expect((await znajdzKonta([adresNowy])).size).toBe(0);
    expect(await roleKonta(konto.userId)).toEqual(["warehouse"]);
    expect(await czyLoguje(konto.email, haslo)).toBe(true);

    const { error } = await klientSerwisowy().rpc("haslo_zakoncz_zmiane", { _user_id: kontoAdmina.userId });
    expect(error).toBeNull();
    const wlasne = await zaloguj(adresAdmina, hasloAdmina, "administrator po zmianie hasła");
    for (const tresc of akcje) {
      const odp = await wywolajFunkcje("admin-users", sesja(wlasne), tresc);
      expect(odp.status, tresc.action).toBe(200);
    }
    expect((await znajdzKonta([adresNowy])).size).toBe(1);
    expect((await znajdzKonta([konto.email])).size).toBe(0);
  });
});

describe("admin-users: jedna rola administratora (N17, W-89/K3, K5, R3)", () => {
  for (const [opis, sesjaAdmina] of [
    ["administratora", () => admin],
    ["dawnego prezesa", () => dawnyPrezes],
  ] as const) {
    it(`W-89/K3: update_role na ceo sesją ${opis}: 400 „Nieprawidłowa rola”, rola bez zmian`, async () => {
      const odp = await wywolajFunkcje("admin-users", sesja(sesjaAdmina()), {
        action: "update_role",
        userId: konto.userId,
        newRole: "ceo",
      });
      expect(odp.status).toBe(400);
      expect(odp.dane?.error).toBe("Nieprawidłowa rola");
      expect(await roleKonta(konto.userId)).toEqual(["warehouse"]);
    });
  }

  it("W-89/K3: create_user z rolą ceo sesją admina: 400 „Nieprawidłowa rola”, konto nie powstaje", async () => {
    const adresNowy = adresDoSprzatania("create-ceo");
    const odp = await wywolajFunkcje("admin-users", sesja(admin), {
      action: "create_user",
      email: adresNowy,
      password: hasloStartowe(),
      name: "Konto Prezes Odmowa",
      role: "ceo",
    });
    expect(odp.status).toBe(400);
    expect(odp.dane?.error).toBe("Nieprawidłowa rola");
    expect((await znajdzKonta([adresNowy])).size).toBe(0);
  });

  it("W-89 R3: update_role na admin sesją dawnego prezesa: 200, kolejne konto z rolą admin", async () => {
    const odp = await wywolajFunkcje("admin-users", sesja(dawnyPrezes), {
      action: "update_role",
      userId: konto.userId,
      newRole: "admin",
    });
    expect(odp.status).toBe(200);
    expect(await roleKonta(konto.userId)).toEqual(["admin"]);
    expect(await roleKonta(SEED.admin.id)).toEqual(["admin"]);
    expect(await roleKonta(SEED.prezes.id)).toEqual(["admin"]);
  });

  it("W-89/K5: zmiana roli jedynego administratora na inną: 400 „Nie można usunąć ostatniego administratora”, rola bez zmian", async () => {
    // Given: admin z seeda jest jedynym kontem z rolą admin (pozostałe wiersze admin zdjęte kluczem
    // service_role na czas testu i przywrócone w finally).
    const serwis = klientSerwisowy();
    const { data: inni, error } = await serwis
      .from("user_roles")
      .select("user_id, role, assigned_by")
      .eq("role", "admin")
      .neq("user_id", SEED.admin.id);
    expect(error).toBeNull();
    const zdjete = (inni ?? []) as { user_id: string; role: string; assigned_by: string | null }[];
    expect(zdjete.some((r) => r.user_id === SEED.prezes.id)).toBe(true);
    try {
      const usun = await serwis.from("user_roles").delete().eq("role", "admin").neq("user_id", SEED.admin.id);
      expect(usun.error).toBeNull();

      const odp = await wywolajFunkcje("admin-users", sesja(admin), {
        action: "update_role",
        userId: SEED.admin.id,
        newRole: "warehouse",
      });
      expect(odp.status).toBe(400);
      expect(odp.dane?.error).toBe("Nie można usunąć ostatniego administratora");
      expect(await roleKonta(SEED.admin.id)).toEqual(["admin"]);
    } finally {
      if (zdjete.length > 0) {
        const przywroc = await serwis.from("user_roles").insert(zdjete);
        expect(przywroc.error).toBeNull();
      }
    }
    expect(await roleKonta(SEED.prezes.id)).toEqual(["admin"]);
  });
});

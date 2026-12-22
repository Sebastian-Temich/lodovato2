// Założenie konta i „Resetuj” (issue #261, T76; W-92 R4, R6, W-93 R1, R6, R9, W-96; ADR-043 pkt 3, 4, 6).
// Bez importów z adresów URL: klient service_role przychodzi jako parametr, więc moduł działa w Deno i w
// teście integracyjnym Vitest, który podstawia błąd jednego kroku (wzór: update-b2b-order/zamiana-pozycji.ts).
// Log: nazwa kroku, kod błędu i identyfikator konta, nigdy adres, hasło ani treść błędu.
import { hasloZgodne, KOMUNIKAT_ZASADY_HASLA } from "../_shared/haslo.ts";

export interface BladKroku {
  code?: string;
  status?: number;
  name?: string;
  message?: string;
}

interface Wynik {
  error: BladKroku | null;
}

/** Część klienta service_role potrzebna do zakładania kont i zmiany hasła. */
export interface KlientKont {
  rpc(nazwa: string, argumenty: Record<string, unknown>): PromiseLike<Wynik>;
  from(tabela: string): { insert(wiersz: Record<string, unknown>): PromiseLike<Wynik> };
  auth: {
    admin: {
      createUser(dane: Record<string, unknown>): PromiseLike<Wynik & { data: { user: { id: string } | null } }>;
      updateUserById(id: string, zmiany: Record<string, unknown>): PromiseLike<Wynik>;
      deleteUser(id: string): PromiseLike<Wynik>;
    };
  };
}

export interface Odpowiedz {
  status: number;
  tresc: Record<string, unknown>;
}

const MAKS_IMIE = 100;
const MAKS_EMAIL = 254;
const FORMAT_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const odmowa = (status: number, error: string): Odpowiedz => ({ status, tresc: { error } });

/** Wykonuje krok; wyjątek klienta (np. zły identyfikator, sieć) traktuje jak błąd kroku. */
async function wykonaj<T extends Wynik>(krok: () => PromiseLike<T>): Promise<Partial<T> & Wynik> {
  try {
    return await krok();
  } catch (blad) {
    return { error: { name: blad instanceof Error ? blad.name : "wyjątek" } } as Partial<T> & Wynik;
  }
}

function zapiszBlad(akcja: string, krok: string, blad: BladKroku, userId?: string): void {
  console.error(`admin-users ${akcja}: ${krok}`, blad.code ?? blad.status ?? blad.name ?? "?", userId ?? "-");
}

/** Konto powstaje razem z rolą albo wcale; hasło jest tymczasowe (wiersz stanu zakłada baza). */
export async function zalozKonto(
  serwis: KlientKont,
  dane: Record<string, unknown>,
  dozwoloneRole: readonly string[],
  administratorId: string,
): Promise<Odpowiedz> {
  const { email, password, name, role } = dane;
  if (!email || !password || !name || !role) return odmowa(400, "Wszystkie pola są wymagane");

  const imie = typeof name === "string" ? name.trim() : "";
  if (!imie || imie.length > MAKS_IMIE) return odmowa(400, "Imię i nazwisko jest wymagane");
  const adres = typeof email === "string" ? email.toLowerCase().trim() : "";
  if (adres.length > MAKS_EMAIL || !FORMAT_EMAIL.test(adres)) return odmowa(400, "Nieprawidłowy format email");
  // Rola i hasło sprawdzone przed założeniem konta (W-89/K3, W-96).
  if (typeof role !== "string" || !dozwoloneRole.includes(role)) return odmowa(400, "Nieprawidłowa rola");
  if (!hasloZgodne(password)) return odmowa(400, KOMUNIKAT_ZASADY_HASLA);

  // Jednorazowa zgoda na adres: bez niej baza odrzuca konto z Supabase Auth (ADR-043 pkt 3).
  const zgoda = await wykonaj(() => serwis.rpc("konto_zgoda_zalozenia", { _email: adres }));
  if (zgoda.error) {
    zapiszBlad("create_user", "zgoda", zgoda.error);
    return odmowa(500, "Błąd serwera");
  }

  const konto = await wykonaj(() =>
    serwis.auth.admin.createUser({
      email: adres,
      password,
      email_confirm: true,
      user_metadata: { name: imie },
    }),
  );
  const userId = konto.data?.user?.id;
  if (konto.error || !userId) {
    // Niewykorzystana zgoda przepuściłaby signUp na ten adres.
    const cofniecie = await wykonaj(() => serwis.rpc("konto_cofnij_zgode", { _email: adres }));
    if (cofniecie.error) zapiszBlad("create_user", "cofnięcie zgody", cofniecie.error);

    const blad = konto.error ?? {};
    if (blad.code === "email_exists" || blad.message?.includes("already been registered")) {
      return odmowa(400, "Użytkownik z tym adresem email już istnieje");
    }
    zapiszBlad("create_user", "konto", blad);
    return odmowa(500, "Błąd serwera");
  }

  const rola = await wykonaj(() =>
    serwis.from("user_roles").insert({ user_id: userId, role, assigned_by: administratorId }),
  );
  if (rola.error) {
    zapiszBlad("create_user", "rola", rola.error, userId);
    const usuniecie = await wykonaj(() => serwis.auth.admin.deleteUser(userId));
    if (usuniecie.error) zapiszBlad("create_user", "usunięcie konta bez roli", usuniecie.error, userId);
    return odmowa(500, "Błąd serwera");
  }

  return { status: 200, tresc: { success: true, userId } };
}

/**
 * „Resetuj” w kolejności W-93 R9: stan tymczasowy (od razu odcina wydane tokeny), hasło, sesje. Błąd
 * późniejszego kroku zostawia konto tymczasowe; błąd samych sesji to częściowy sukces.
 */
export async function resetujHaslo(serwis: KlientKont, dane: Record<string, unknown>): Promise<Odpowiedz> {
  const { userId, newPassword } = dane;
  if (typeof userId !== "string" || !userId || !newPassword) return odmowa(400, "Brak wymaganych danych");
  if (!hasloZgodne(newPassword)) return odmowa(400, KOMUNIKAT_ZASADY_HASLA);

  const nieudane = odmowa(500, "Nie udało się zresetować hasła. Spróbuj ponownie.");

  const stan = await wykonaj(() => serwis.rpc("haslo_oznacz_tymczasowe", { _user_id: userId }));
  if (stan.error) {
    zapiszBlad("reset_password", "stan tymczasowy", stan.error, userId);
    return nieudane;
  }

  const haslo = await wykonaj(() => serwis.auth.admin.updateUserById(userId, { password: newPassword }));
  if (haslo.error) {
    zapiszBlad("reset_password", "hasło", haslo.error, userId);
    return nieudane;
  }

  const sesje = await wykonaj(() => serwis.rpc("konto_usun_sesje", { _user_id: userId }));
  if (sesje.error) {
    zapiszBlad("reset_password", "sesje", sesje.error, userId);
    return { status: 200, tresc: { success: true, czesciowo: true } };
  }

  console.log("admin-users reset_password:", userId);
  return { status: 200, tresc: { success: true } };
}

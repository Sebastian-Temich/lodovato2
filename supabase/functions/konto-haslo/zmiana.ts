// Zmiana hasła przez użytkownika (issue #262, T77; W-93 R3, R4, W-94 R2–R4, W-96; ADR-043 pkt 5): „Ustaw
// własne hasło” i „Zmień hasło”. O trybie decyduje wyłącznie stan z bazy, nigdy żądanie.
// Bez importów z adresów URL: klienci przychodzą jako parametry, więc moduł działa w Deno i w teście
// integracyjnym Vitest, który podstawia błąd jednego kroku (wzór: admin-users/konta.ts).
// Log: nazwa kroku, kod błędu i identyfikator konta, nigdy adres, hasło ani treść błędu.
import { hasloZgodne, KOMUNIKAT_ZASADY_HASLA } from "../_shared/haslo.ts";

export interface BladKroku {
  code?: string;
  status?: number;
  name?: string;
}

interface Wynik {
  error: BladKroku | null;
}

/** Część klienta service_role potrzebna do zmiany hasła. */
export interface KlientHasla {
  rpc(nazwa: string, argumenty: Record<string, unknown>): PromiseLike<Wynik>;
  auth: { admin: { updateUserById(id: string, zmiany: { password: string }): PromiseLike<Wynik> } };
}

/** Wynik `public.stan_mojego_hasla()` wołanego z tokenem użytkownika. */
export interface StanHasla {
  haslo_tymczasowe: boolean;
  token_aktualny: boolean;
}

export interface Wolajacy {
  userId: string;
  stan: StanHasla;
  /** Próba logowania konta podanym hasłem; sesja próbna jest od razu wylogowana. */
  probaLogowania(haslo: string): PromiseLike<Wynik>;
}

export interface Odpowiedz {
  status: number;
  tresc: Record<string, unknown>;
}

const DOZWOLONE_POLA = ["noweHaslo", "obecneHaslo"];

const odmowa = (status: number, error: string): Odpowiedz => ({ status, tresc: { error } });

/** Wykonuje krok; wyjątek klienta (np. sieć) traktuje jak błąd kroku. */
async function wykonaj(krok: () => PromiseLike<Wynik>): Promise<BladKroku | null> {
  try {
    return (await krok()).error;
  } catch (blad) {
    return { name: blad instanceof Error ? blad.name : "wyjątek" };
  }
}

export async function zmienHaslo(serwis: KlientHasla, wolajacy: Wolajacy, dane: unknown): Promise<Odpowiedz> {
  const { userId, stan } = wolajacy;
  // Stare urządzenie po „Resetuj” albo zmianie hasła nie ustawi hasła, nawet gdy jego sesja została.
  if (stan.token_aktualny !== true) return odmowa(401, "Sesja wygasła. Zaloguj się ponownie.");

  if (!dane || typeof dane !== "object" || Object.keys(dane).some((pole) => !DOZWOLONE_POLA.includes(pole))) {
    return odmowa(400, "Nieprawidłowe żądanie");
  }
  const { noweHaslo, obecneHaslo } = dane as Record<string, unknown>;
  if (!hasloZgodne(noweHaslo)) return odmowa(400, KOMUNIKAT_ZASADY_HASLA);

  // Tylko jednoznaczne `true` zwalnia z podania obecnego hasła.
  const tymczasowe = stan.haslo_tymczasowe === true;
  const nieudane = odmowa(
    500,
    tymczasowe
      ? "Nie udało się ustawić hasła. Spróbuj ponownie."
      : "Nie udało się zmienić hasła. Spróbuj ponownie.",
  );
  const zapiszBlad = (krok: string, blad: BladKroku) =>
    console.error(`konto-haslo: ${krok}`, blad.code ?? blad.status ?? blad.name ?? "?", userId);

  /** Czy hasło pasuje do konta; odpowiedź z błędem, gdy nie da się tego sprawdzić. */
  const sprawdz = async (haslo: string): Promise<boolean | Odpowiedz> => {
    const blad = await wykonaj(() => wolajacy.probaLogowania(haslo));
    if (!blad) return true;
    if (blad.code === "invalid_credentials") return false;
    zapiszBlad("próba logowania", blad);
    return blad.status === 429 ? odmowa(429, "Za dużo prób. Spróbuj ponownie za kilka minut.") : nieudane;
  };

  if (tymczasowe) {
    // Obecnego hasła nie pyta: token jest świeży z logowania hasłem tymczasowym.
    const toSamo = await sprawdz(noweHaslo);
    if (typeof toSamo !== "boolean") return toSamo;
    if (toSamo) return odmowa(400, "Nowe hasło musi być inne niż tymczasowe");
  } else {
    const zleObecne = odmowa(400, "Obecne hasło jest nieprawidłowe");
    if (typeof obecneHaslo !== "string" || !obecneHaslo) return zleObecne;
    const poprawne = await sprawdz(obecneHaslo);
    if (typeof poprawne !== "boolean") return poprawne;
    if (!poprawne) return zleObecne;
    if (noweHaslo === obecneHaslo) return odmowa(400, "Nowe hasło musi być inne niż obecne");
  }

  const zmiana = await wykonaj(() => serwis.auth.admin.updateUserById(userId, { password: noweHaslo }));
  if (zmiana) {
    zapiszBlad("hasło", zmiana);
    // Zasada ustawiona w Supabase Auth (chmura) może być ostrzejsza niż nasza.
    return zmiana.code === "weak_password" ? odmowa(400, KOMUNIKAT_ZASADY_HASLA) : nieudane;
  }

  // Hasło jest już zmienione: błąd tych kroków to częściowy sukces, a drugi krok idzie mimo błędu pierwszego.
  const zakonczenie = await wykonaj(() => serwis.rpc("haslo_zakoncz_zmiane", { _user_id: userId }));
  if (zakonczenie) zapiszBlad("zakończenie zmiany", zakonczenie);
  const sesje = await wykonaj(() => serwis.rpc("konto_usun_sesje", { _user_id: userId }));
  if (sesje) zapiszBlad("sesje", sesje);

  return { status: 200, tresc: zakonczenie || sesje ? { success: true, czesciowo: true } : { success: true } };
}

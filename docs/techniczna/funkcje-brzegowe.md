# Funkcje brzegowe

[Spis treści](README.md)

Edge functions działają w Deno i leżą w `supabase/functions/`. Są trzy. Każda używa klucza
`service_role`, który omija RLS, dlatego przed operacją sama sprawdza wołającego:

- `admin-users` od N17 wymaga roli `admin`, a `update-b2b-order` pyta `is_admin_or_ceo` (po migracji N17 nikt
  nie ma `ceo`, więc w praktyce też tylko `admin`). Od N18 obie odmawiają (403) administratorowi z hasłem
  tymczasowym albo starym tokenem ([Blokada sesji](baza-i-rls.md#blokada-sesji-n18)).
- `konto-haslo` może wołać każda zalogowana osoba, ale zmienia tylko jej własne hasło.

| Funkcja | Zastosowanie | Skąd wołana |
|---|---|---|
| `admin-users` | Konta, role i hasła tymczasowe | „Użytkownicy” (`UsersList.tsx`), edycja lokalizacji (`EditLocationModal.tsx`) |
| `konto-haslo` | Własne hasło użytkownika (N18) | „Ustaw własne hasło” (`UstawHaslo.tsx`), „Zmień hasło” (`ZmianaHasla.tsx`) |
| `update-b2b-order` | Edycja pozycji zamówienia hurtowego | „Zamówienia B2B” (`useAdminB2BOrders.ts`) |

## Zmienne

Platforma Supabase wstrzykuje je sama, lokalnie robi to `supabase functions serve`. Nie wpisuje się ich
do repo.

| Zmienna | Użycie |
|---|---|
| `SUPABASE_URL` | Adres API projektu |
| `SUPABASE_ANON_KEY` | Klient z tokenem wołającego, do sprawdzenia tożsamości |
| `SUPABASE_SERVICE_ROLE_KEY` | Klient z pełnym dostępem, tylko po kontroli roli |

## Zasada hasła (N18)

Hasło ma 8–72 znaki, w tym co najmniej jedną literę (także polską) i jedną cyfrę 0–9. Górny limit liczy się w
bajtach UTF-8, więc polska litera zajmuje dwa. Zasada ma dwa jednakowe moduły: `supabase/functions/_shared/haslo.ts`
dla serwera i `src/lib/haslo.ts` dla ekranów. Zmieniasz zawsze oba.

Funkcje pilnują tej zasady same. Bezpośrednie wywołanie `updateUser` z kluczem publicznym ją omija, dopóki
właściciel nie ustawi zasady w panelu Supabase
([Wdrożenie i przekazanie](wdrozenie-i-przekazanie.md#pierwsze-uruchomienie-nowej-bazy)). Nie zdejmuje jednak
hasła tymczasowego, więc nie otwiera dostępu do danych.

## `admin-users`

Żądanie `POST` z polem `action` i parametrami:

| `action` | Parametry | Działanie |
|---|---|---|
| `list_users` | brak | Lista kont z profilem i rolą |
| `create_user` | `email`, `password`, `name`, `role` | Nowe, potwierdzone konto z hasłem tymczasowym i rolą z listy `VALID_ROLES`. Kolejno: zgoda na adres, konto, rola. Błąd konta wycofuje zgodę, a błąd roli usuwa konto (N18) |
| `delete_user` | `userId` | Usunięcie konta; własnego nie można usunąć |
| `reset_password` | `userId`, `newPassword` | Nowe hasło tymczasowe. Kolejno: oznaczenie w bazie (od tej chwili konto nie widzi danych), hasło, usunięcie sesji (N18) |
| `update_role` | `userId`, `newRole` | Zmiana roli; ostatniemu kontu z rolą `admin` nie można jej odebrać („Nie można usunąć ostatniego administratora”) |

`VALID_ROLES` od N17 nie zawiera `ceo`: `create_user` i `update_role` z `ceo` kończą się 400 „Nieprawidłowa
rola”. Gdyby ktoś zapisał `ceo` z pominięciem funkcji, odrzuci to wyzwalacz bazy `straz_roli_bez_prezesa`
([Role i matryca](role-i-matryca.md#jedna-rola-administratora-n17)).

Odpowiedzi:

| Kod | Kiedy |
|---|---|
| 200 | `{ "users": [...] }` albo `{ "success": true }`; `czesciowo: true`, gdy reset się udał, a usunięcie sesji nie |
| 400 | Brak danych, hasło niezgodne z zasadą, zajęty adres, nieznana akcja albo rola (w tym `ceo`), operacja niedozwolona |
| 401 | Brak tokenu albo token nieprawidłowy |
| 403 | Osoba bez roli `admin`, z hasłem tymczasowym albo starym tokenem („Brak uprawnień administratora”) |
| 500 | Błąd bazy albo Auth. `create_user` zwraca ogólne „Błąd serwera”, `reset_password` „Nie udało się zresetować hasła. Spróbuj ponownie.”, pozostałe akcje treść błędu w polu `error` |

Log zakładania konta i resetu zawiera tylko nazwę kroku, kod błędu i identyfikator konta. Adres ani hasło tam nie
trafiają.

Dawne akcje bez autoryzacji i funkcje `qa-*` usunięto w N1. Test `edge-qa-usuniete.test.ts` pilnuje,
żeby nie wróciły.

## `konto-haslo`

Żądanie `POST`: `noweHaslo` i opcjonalnie `obecneHaslo`. Każde inne pole kończy się kodem 400. O tym, czy to
pierwsze ustawienie, czy zmiana hasła, decyduje stan w bazie, nigdy żądanie.

1. Funkcja sprawdza token i jego aktualność (`stan_mojego_hasla`), a potem zasadę hasła.
2. Konto z własnym hasłem: obecne hasło jest wymagane i sprawdzane próbą logowania. Konto z hasłem tymczasowym:
   funkcja sprawdza tylko, czy nowe hasło jest inne.
3. Zmienia hasło kluczem `service_role`.
4. Zdejmuje stan tymczasowy, unieważnia wydane tokeny (`haslo_zakoncz_zmiane`) i usuwa sesje konta
   (`konto_usun_sesje`).

Po odpowiedzi 200 aplikacja loguje się od nowa nowym hasłem.

| Kod | Kiedy |
|---|---|
| 200 | Hasło zmienione; `czesciowo: true`, gdy nie udał się krok 4 |
| 400 | Hasło niezgodne z zasadą albo takie samo, złe obecne hasło, nieznane pole |
| 401 | Brak tokenu, token nieprawidłowy albo sprzed zmiany hasła lub resetu |
| 429 | Limit prób logowania Supabase Auth |
| 500 | Błąd bazy albo Auth, z ogólnym komunikatem |

Próby logowania z kroku 2 wychodzą z serwera funkcji. Gdy wiele osób naraz ustawia hasła, mogą trafić na
wspólny limit logowań Supabase Auth i dostać 429.

## `update-b2b-order`

Żądanie `POST`: `orderId` i `items`, czyli lista pozycji `flavorId`, `quantity`, `price`. Lista
zastępuje wszystkie pozycje i rezerwacje zamówienia.

1. Funkcja sprawdza token, blokadę sesji (N18) i rolę.
2. Woła RPC `zamien_pozycje_zamowienia_b2b` z tokenem użytkownika. Baza sprawdza rolę jeszcze raz i
   zapisuje całość w jednej transakcji.
3. Gdy baza nie ma tej funkcji (`PGRST202`, stara baza), zapisuje krok po kroku kluczem
   `service_role`. Ten zapis zapasowy jest w `zamiana-pozycji.ts` i po przejściu na nową bazę można go
   usunąć.

Kody: 200, 400 (złe dane), 401, 403 i 500. Przy 500 klient dostaje ogólny komunikat, a kod i treść
błędu bazy są tylko w logu funkcji.

## Testy

- `tests/integracja/edge-admin-users.test.ts`, `edge-konto-haslo.test.ts` i `edge-update-b2b-order.test.ts`
  wołają działające funkcje; uruchamia je job CI `integracja`. Błędy pojedynczych kroków podstawiają w modułach
  `konta.ts` i `zmiana.ts`.
- `src/lib/haslo.test.ts` sprawdza zasadę hasła i generator „Wygeneruj”.
- `tests/jednostkowe/edycja-zamowienia-b2b.test.tsx` i `zamowienie-b2b-operacje.test.ts` sprawdzają
  ekran i zapis zapasowy bez sieci.

Lokalnie funkcje uruchamia ta sama komenda co w CI: `supabase functions serve`.

## Wdrożenie

Funkcje wdraża wyłącznie właściciel, razem z bazą ([Wdrożenie i przekazanie](wdrozenie-i-przekazanie.md)).
Na nowym projekcie mają być tylko te trzy. Katalog `_shared` to wspólny kod, nie funkcja.

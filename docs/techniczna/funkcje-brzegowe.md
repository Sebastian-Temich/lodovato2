# Funkcje brzegowe

[Spis treści](README.md)

Edge functions działają w Deno i leżą w `supabase/functions/`. Są dwie. Obie używają klucza
`service_role`, który omija RLS, dlatego przed każdą operacją same sprawdzają, czy woła je administrator:
`admin-users` od N17 wymaga roli `admin`, a `update-b2b-order` pyta `is_admin_or_ceo` (po migracji N17 nikt
nie ma `ceo`, więc w praktyce też tylko `admin`).

| Funkcja | Zastosowanie | Skąd wołana |
|---|---|---|
| `admin-users` | Konta i role | „Użytkownicy” (`UsersList.tsx`), edycja lokalizacji (`EditLocationModal.tsx`) |
| `update-b2b-order` | Edycja pozycji zamówienia hurtowego | „Zamówienia B2B” (`useAdminB2BOrders.ts`) |

## Zmienne

Platforma Supabase wstrzykuje je sama, lokalnie robi to `supabase functions serve`. Nie wpisuje się ich
do repo.

| Zmienna | Użycie |
|---|---|
| `SUPABASE_URL` | Adres API projektu |
| `SUPABASE_ANON_KEY` | Klient z tokenem wołającego, do sprawdzenia tożsamości |
| `SUPABASE_SERVICE_ROLE_KEY` | Klient z pełnym dostępem, tylko po kontroli roli |

## `admin-users`

Żądanie `POST` z polem `action` i parametrami:

| `action` | Parametry | Działanie |
|---|---|---|
| `list_users` | brak | Lista kont z profilem i rolą |
| `create_user` | `email`, `password`, `name`, `role` | Nowe, potwierdzone konto z rolą z listy `VALID_ROLES` (od N17 sprawdzana jak w `update_role`) |
| `delete_user` | `userId` | Usunięcie konta; własnego nie można usunąć |
| `reset_password` | `userId`, `newPassword` | Nowe hasło, co najmniej 6 znaków |
| `update_role` | `userId`, `newRole` | Zmiana roli; ostatniemu kontu z rolą `admin` nie można jej odebrać („Nie można usunąć ostatniego administratora”) |

`VALID_ROLES` od N17 nie zawiera `ceo`: `create_user` i `update_role` z `ceo` kończą się 400 „Nieprawidłowa
rola”. Gdyby ktoś zapisał `ceo` z pominięciem funkcji, odrzuci to wyzwalacz bazy `straz_roli_bez_prezesa`
([Role i matryca](role-i-matryca.md#jedna-rola-administratora-n17)).

Odpowiedzi:

| Kod | Kiedy |
|---|---|
| 200 | `{ "users": [...] }` albo `{ "success": true }` |
| 400 | Brak danych, nieznana akcja albo rola (w tym `ceo`), operacja niedozwolona |
| 401 | Brak tokenu albo token nieprawidłowy |
| 403 | Osoba bez roli `admin` („Brak uprawnień administratora”) |
| 500 | Błąd bazy albo Auth, z treścią błędu w polu `error` |

Dawne akcje bez autoryzacji i funkcje `qa-*` usunięto w N1. Test `edge-qa-usuniete.test.ts` pilnuje,
żeby nie wróciły.

## `update-b2b-order`

Żądanie `POST`: `orderId` i `items`, czyli lista pozycji `flavorId`, `quantity`, `price`. Lista
zastępuje wszystkie pozycje i rezerwacje zamówienia.

1. Funkcja sprawdza token i rolę.
2. Woła RPC `zamien_pozycje_zamowienia_b2b` z tokenem użytkownika. Baza sprawdza rolę jeszcze raz i
   zapisuje całość w jednej transakcji.
3. Gdy baza nie ma tej funkcji (`PGRST202`, stara baza), zapisuje krok po kroku kluczem
   `service_role`. Ten zapis zapasowy jest w `zamiana-pozycji.ts` i po przejściu na nową bazę można go
   usunąć.

Kody: 200, 400 (złe dane), 401, 403 i 500. Przy 500 klient dostaje ogólny komunikat, a kod i treść
błędu bazy są tylko w logu funkcji.

## Testy

- `tests/integracja/edge-admin-users.test.ts` i `edge-update-b2b-order.test.ts` wołają działające
  funkcje; uruchamia je job CI `integracja`.
- `tests/jednostkowe/edycja-zamowienia-b2b.test.tsx` i `zamowienie-b2b-operacje.test.ts` sprawdzają
  ekran i zapis zapasowy bez sieci.

Lokalnie funkcje uruchamia ta sama komenda co w CI: `supabase functions serve`.

## Wdrożenie

Funkcje wdraża wyłącznie właściciel, razem z bazą ([Wdrożenie i przekazanie](wdrozenie-i-przekazanie.md)).
Na nowym projekcie mają być tylko te dwie.

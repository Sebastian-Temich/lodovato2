# Raport z testów M1: błędy B-NNN, kolejność napraw i pokrycie kart

Zadanie: #15 (T9; Z-08, Z-07; scenariusz odbioru O-9). Stan: `main` z 2026-12-04, commit `51f0d1c`.
Dla wykonawcy. Wersja dla właściciela, prostym językiem: `docs/wydanie/produktowa/M1.md`.

Źródła:

- nazwy testów z `B-NNN` w `e2e/`, `tests/` i `supabase/tests/` (`grep -rnoE "B-[0-9]{3}"`);
- `docs/wydanie/techniczna/weryfikacja-kodu-M1.md` (B-601–B-615, wątki z rozmów);
- raporty `docs/07-realizacja/T-7.md`–`T-14.md` (B-1NN z T-10, B-2NN z T-11, B-3NN z T-12, B-4NN z
  T-13, B-5NN z T-14);
- CI: ostatni przebieg na `main` i ostatnie pełne przebiegi na PR (sekcja „CI”).

**Stan z repo (ADR-002).** Każde ustalenie o bazie (polityki RLS, RPC, triggery, ograniczenia CHECK,
edge functions, granty) dotyczy lokalnej bazy odtworzonej z migracji w repo (`shctl db reset`, job
`baza`, `supabase start` w CI). Bazy w chmurze nie sprawdzaliśmy i nie porównywaliśmy. Takie
wiersze mają dopisek „stan z repo”. W chmurze błąd może wyglądać inaczej (np. B-120, gdy `pgcrypto`
jest tam w schemacie `public`).

Zasada M1 (ADR-003): niczego nie naprawiamy. Błąd wykryty testem ma oznaczenie oczekiwanej porażki z
numerem `B-NNN`: Vitest `test.fails`, Playwright `test.fail()`, pgTAP `todo`. Oczekiwana porażka daje
zielony job. Po naprawie test zaczyna przechodzić, a job czerwienieje („expected to fail”), więc
naprawa zdejmuje oznaczenie w tym samym PR.

## Podsumowanie

| Waga | Liczba | Numery |
|---|---|---|
| 🔴 krytyczne | 21 | B-101, B-102, B-103, B-104, B-105, B-110, B-111, B-112, B-201, B-204, B-205, B-208, B-209, B-210, B-211, B-212, B-341, B-402, B-404, B-405, B-605 |
| 🟡 istotne | 42 | pozostałe |
| ⚪ drobne | 4 | B-118, B-340, B-607, B-608 |
| Razem | 67 | unikalne numery z testów i z `weryfikacja-kodu-M1.md` |

Pule numerów: B-101–B-121 (pgTAP, #10), B-201–B-214 (integracja, #11), B-301–B-341 (e2e admina,
#12), B-401–B-406 (e2e operacji, #13), B-501–B-505 (e2e POS i B2B, #14), B-601–B-615 (weryfikacja
kodu, #9). Ten sam błąd widziany z dwóch stron ma dwa numery (np. B-101 w pgTAP i B-201 w teście
rejestracji); kolumna „Powiązane” je łączy, a naprawa zamyka oba.

Pozostałe wyniki weryfikacji kodu (#9): `pnpm lint` 204 błędy (równo z progiem), `pnpm typecheck` 0
błędów przy łagodnym `tsconfig`, `pnpm audit` 88 wpisów (4 krytyczne), `types.ts` zgodny ze schematem
z migracji. Szczegóły: `weryfikacja-kodu-M1.md`.

## Lista błędów B-NNN

Kolumna „Test”: plik › nazwa testu (pgTAP: opis asercji). „Bez testu” oznacza ustalenie z odczytu
kodu; propozycja testu jest w „Propozycji naprawy”.

### B-1NN: baza, RLS, RPC i triggery (pgTAP)

| B | Waga | Test | Opis | Propozycja naprawy | Powiązane |
|---|---|---|---|---|---|
| B-101 | 🔴 | `supabase/tests/rls_luki.sql` › „B-101: konto bez roli nie czyta alertów z e-mailem innych rejestracji”; `rls_macierz.sql` › „B-101: alerts z danymi osobowymi czyta każdy zalogowany, oczekiwany odczyt tylko admin/ceo” | `alerts` (imię i e-mail z `handle_new_user`) czyta każdy zalogowany, także konto bez roli (stan z repo) | polityka SELECT `to authenticated using ((select is_admin_or_ceo(auth.uid())))` | B-201 |
| B-102 | 🔴 | `rls_luki.sql` › „B-102: klient B2B nie zapisuje korekty zdejmującej towar z Mroźni”; `rls_macierz.sql` › „B-102: klient B2B zapisuje inventory_moves, oczekiwany brak zapisu” | `b2b_client` zapisuje `inventory_moves` dowolnego typu, skąd i dokąd (stan z repo) | usunąć `b2b_client` z polityki INSERT; zapis ruchów tylko przez RPC albo typy ruchów per rola | B-119 |
| B-103 | 🔴 | `rls_luki.sql` › „B-103: klient B2B nie dopisuje pozycji z ceną inną niż cena smaku” | klient B2B dopisuje pozycję zamówienia z dowolną `price` (stan z repo) | bez polityki INSERT klienta na `b2b_order_items` (zamówienie tylko przez `submit_b2b_order`) albo trigger z ceną ze `flavors` | B-104 |
| B-104 | 🔴 | `rls_luki.sql` › „B-104: klient B2B nie dopisuje pozycji do własnego zamówienia dostarczonego (delivered)” | klient B2B dopisuje pozycje do własnego zamówienia w dowolnym statusie (stan z repo) | jak B-103; najmniej `status = 'submitted'` w WITH CHECK | B-103 |
| B-105 | 🔴 | `rls_luki.sql` › „B-105: klient B2B nie zmienia ilości rezerwacji własnego zamówienia”, „B-105: klient B2B nie wznawia rezerwacji anulowanego zamówienia” | klient B2B zmienia dowolne kolumny `b2b_reservations` (ilość, ponowna aktywacja) (stan z repo) | bez UPDATE klienta; anulowanie przez RPC (trigger `trg_deactivate_reservations` zwalnia rezerwacje) | — |
| B-106 | 🟡 | `rls_luki.sql` › „B-106: klient B2B nie przepina kierowcy dostawy do swojego punktu”, „B-106: kierownik punktu nie zmienia podpisu dostawy (podpis zbiera kierowca)” | odbiorca (kierownik punktu, klient B2B) zmienia każdą kolumnę `delivery_points`, w tym `driver_id` i `signature_data` (stan z repo) | potwierdzenie odbioru przez RPC albo granty kolumnowe UPDATE (`recipient_confirmed`, `recipient_confirmed_at`) | B-502 |
| B-107 | 🟡 | `rls_luki.sql` › „B-107: użytkownik nie zmienia e-maila we własnym profilu (e-mail pochodzi z Auth)” | użytkownik zmienia `email` we własnym profilu, profil rozjeżdża się z Auth (stan z repo) | `revoke update (email)` dla `authenticated` albo trigger przepisujący e-mail z `auth.users` | — |
| B-108 | 🟡 | `rls_luki.sql` › „B-108: konto bez roli nie czyta adresów punktów”; `rls_macierz.sql` › „B-108: pos_locations z adresami czyta konto bez roli” | konto bez roli czyta `pos_locations` z adresami (stan z repo) | SELECT tylko dla kont z rolą (funkcja „ma jakąkolwiek rolę”) | B-203 |
| B-109 | 🟡 | `rls_luki.sql` › „B-109: kierownik punktu nie zapisuje raportu dziennego punktu, którego nie prowadzi”, „B-109: kierownik punktu nie zapisuje raportu braków punktu, którego nie prowadzi”; `rls_macierz.sql` › „B-109: raport punktu dla lokalizacji spoza kierownika punktu” | `pos_daily_reports` i `pos_shortage_reports` zapisuje każdy zalogowany dla dowolnej lokalizacji (stan z repo) | WITH CHECK `is_pos_leader_for_location(auth.uid(), location_id)` | — |
| B-110 | 🔴 | `rls_macierz.sql` › „B-110: konto bez roli czyta dane operacyjne firmy” (10 tabel); `rpc_b2b.sql` › „B-110: zalogowany bez roli nie widzi dostępności B2B (pusty wynik albo odmowa)” | konto bez roli (otwarta rejestracja) czyta smaki, partie, stany, transfery, optima, produkty suche i dostępność B2B (stan z repo) | polityki SELECT z warunkiem posiadania roli; `get_b2b_availability` z kontrolą roli | B-202 |
| B-111 | 🔴 | `rpc_safe_dispatch_move.sql` › „B-111: anon nie wywołuje safe_dispatch_move (brak EXECUTE albo odmowa)”, „B-111: zalogowany bez roli nie wydaje towaru przez safe_dispatch_move”, „B-111: kierownik punktu (rola bez wydań z Mroźni) nie wydaje towaru przez safe_dispatch_move” | `safe_dispatch_move` (SECURITY DEFINER) wywołuje `anon`, konto bez roli i każda rola (stan z repo) | `revoke execute ... from public, anon`; w treści `auth.uid()` i rola (logistyka, magazyn, admin) | B-205, B-112 |
| B-112 | 🔴 | `rpc_safe_dispatch_move.sql` › „B-112: ruch z safe_dispatch_move ma created_by wywołującego, a nie podany w _created_by” | `safe_dispatch_move` zapisuje podany `_created_by` (podszycie się pod innego użytkownika) (stan z repo) | `created_by = auth.uid()`, parametr usunąć albo ignorować | B-205, B-111 |
| B-113 | 🟡 | `rpc_b2b.sql` › „B-113: submit_b2b_order odmawia zalogowanemu bez roli b2b_client”; `rls_macierz.sql` › „B-113: zamówienie B2B zakłada konto bez roli b2b_client” | zamówienie B2B zakłada konto bez roli `b2b_client` (INSERT `b2b_orders` i RPC) (stan z repo) | `has_role(auth.uid(), 'b2b_client')` w polityce i w RPC | B-204 |
| B-114 | 🟡 | `rpc_b2b.sql` › „B-114: submit_b2b_order odmawia zamówienia ponad alokację klienta (Śmietanka 10 na tydzień)” | `submit_b2b_order` pomija `b2b_allocations`: 11 szt. przy alokacji 10 na tydzień przechodzi; limit pilnuje tylko katalog w przeglądarce (stan z repo) | sprawdzenie alokacji okresu w RPC (jak `useB2BAllocations`) | — |
| B-115 | 🟡 | `rpc_pos.sql` › „B-115: anon nie sprawdza PIN-u pracownika punktu (odmowa albo brak danych pracownika)”, „B-115: zalogowany bez roli nie sprawdza PIN-u …”, „B-115: anon nie ma EXECUTE na verify_employee_pin” | `verify_employee_pin` ma EXECUTE dla `anon` (próby PIN-u bez logowania) (stan z repo) | `revoke ... from public, anon`; kontrola kierownika punktu; limit prób | B-206, B-120 |
| B-116 | 🟡 | `rpc_pos.sql` › „B-116: anon nie odczytuje braków punktu (odmowa albo pusty wynik)”, „B-116: zalogowany bez roli nie odczytuje braków punktu …” | `get_pos_live_shortages` zwraca braki punktu `anon` i kontu bez roli (stan z repo) | `revoke ... from public, anon`; kontrola kierownika punktu, admina, logistyki | B-207 |
| B-117 | 🟡 | `rpc_b2b.sql` › „B-117: anon nie ma EXECUTE na get_b2b_availability” | `get_b2b_availability` ma EXECUTE dla `PUBLIC` i `anon` (stan z repo) | `revoke execute ... from public, anon` | B-110 |
| B-118 | ⚪ | `rpc_role.sql` › „B-118: anon nie ma EXECUTE na has_role (sprawdzanie ról dowolnego UUID)”, „B-118: anon nie ma EXECUTE na is_admin_or_ceo”; `katalog.sql` › „EXECUTE dla PUBLIC: wszystkie 21 funkcji public (stan obecny, luki B-111, B-115..B-118)” | `has_role` i `is_admin_or_ceo` wywołuje `anon` (sprawdzanie ról dowolnego UUID) (stan z repo) | najpierw polityki `to public` → `to authenticated`, potem `revoke ... from anon` | — |
| B-119 | 🟡 | `rpc_triggery.sql` › „B-119: block_negative_stock blokuje wydanie ponad stan także dla roli bez odczytu inventory_moves (klient B2B)” | `check_negative_stock` (SECURITY INVOKER) liczy stan z wierszy widocznych dla zapisującego: klient B2B wydaje 9999 szt. z Mroźni bez blokady (stan z repo) | funkcja SECURITY DEFINER z `set search_path = ''` (razem z B-102) | B-102, B-609 |
| B-120 | 🟡 | `rpc_pos.sql` › „B-120: verify_employee_pin: kierownik punktu z poprawnym PIN-em dostaje pracownika (F-24)”, „B-120: verify_employee_pin: błędny PIN daje NULL” | `verify_employee_pin` wywraca się dla każdego: `function crypt(text, text) does not exist` (`pgcrypto` w `extensions`, funkcja ma `search_path = public`) (stan z repo) | `extensions.crypt(...)` albo `search_path = public, extensions` w nowej migracji | B-213, B-115 |
| B-121 | 🟡 | `rpc_pos_inventory.sql` › „B-121: pozycja zapotrzebowania ma ilość równą shortage_qty z inwentaryzacji” | `submit_pos_inventory_v2` (6 argumentów, wołany przez aplikację) zapisuje `pos_request_shortage_items.quantity` z `s->>'quantity'`, którego klient nie wysyła: zapotrzebowanie dla logistyki ma ilość 0 (stan z repo) | `s->>'shortage_qty'` jak w wersji 5-argumentowej | — |

### B-2NN: rejestracja, wywołania bez logowania, edge functions (Vitest, job `integracja`)

| B | Waga | Test | Opis | Propozycja naprawy | Powiązane |
|---|---|---|---|---|---|
| B-201 | 🔴 | `tests/integracja/rejestracja.test.ts` › „B-201: nowe konto bez roli nie czyta alertów (imiona i e-maile innych rejestracji)” | konto bez roli (każda rejestracja) czyta `alerts` z imionami i e-mailami innych rejestracji (stan z repo) | polityka SELECT `alerts` tylko dla `is_admin_or_ceo` | B-101 |
| B-202 | 🟡 | `rejestracja.test.ts` › „B-202: nowe konto bez roli nie czyta stanów location_stocks” | konto bez roli czyta `location_stocks` (stan z repo) | SELECT tylko dla ról operacyjnych | B-110 |
| B-203 | 🟡 | `rejestracja.test.ts` › „B-203: nowe konto bez roli nie czyta adresów pos_locations” | konto bez roli czyta `pos_locations` z adresami (stan z repo) | SELECT dla ról z potrzebą | B-108 |
| B-204 | 🔴 | `rejestracja.test.ts` › „B-204: nowe konto bez roli nie składa zamówienia B2B przez submit_b2b_order” | konto bez roli składa zamówienie B2B; `submit_b2b_order` sprawdza tylko zalogowanie (stan z repo) | sprawdzenie roli `b2b_client` w RPC | B-113 |
| B-205 | 🔴 | `tests/integracja/anon.test.ts` › „B-205: safe_dispatch_move bez nagłówka: API odrzuca żądanie (401), ruch nie powstaje”, „B-205: safe_dispatch_move kluczem anon kończy się odmową (42501), ruch nie powstaje” | `safe_dispatch_move` wywoływalny bez logowania przez REST, zapisuje ruch z dowolnym `_created_by` (stan z repo) | `revoke execute … from public, anon`, sprawdzenie `auth.uid()` i roli, `created_by = auth.uid()` | B-111, B-112 |
| B-206 | 🟡 | `anon.test.ts` › „B-206: verify_employee_pin bez nagłówka: API odrzuca żądanie (401)”, „B-206: verify_employee_pin kluczem anon kończy się odmową (42501)” | `verify_employee_pin` wywoływalny bez logowania (stan z repo) | `revoke execute … from public, anon`, sprawdzenie kierownika punktu | B-115 |
| B-207 | 🟡 | `anon.test.ts` › „B-207: get_pos_live_shortages bez nagłówka: API odrzuca żądanie (401)”, „B-207: get_pos_live_shortages kluczem anon kończy się odmową (42501) bez danych” | `get_pos_live_shortages` zwraca braki punktu bez logowania (stan z repo) | `revoke execute … from public, anon`, sprawdzenie dostępu do punktu | B-116 |
| B-208 | 🔴 | `tests/integracja/edge-admin-users.test.ts` › „B-208: bootstrap_users kluczem anon: 401, hasło bez zmian”, „B-208: bootstrap_users sesją roli bez uprawnień (warehouse): 403, hasło bez zmian”, „skutek B-208: kluczem anon zmienia hasło istniejącego konta, zakłada nowe i przepina user_roles”; `anon.test.ts` › „B-208: admin-users (bootstrap_users) kluczem anon: 401” | edge function `admin-users`, akcja `bootstrap_users` bez autoryzacji: zmienia hasło dowolnego konta, zakłada konta, przepina role (E-001) (stan z repo) | usunąć akcję `bootstrap_users` (E-001) | B-605, B-214 |
| B-209 | 🔴 | `tests/integracja/edge-qa-create-driver.test.ts` › „B-209: kluczem anon: 401, konto nie powstaje”, „B-209: sesją roli bez uprawnień (warehouse): 403, konto nie powstaje”, „skutek B-209: …”; `anon.test.ts` › „B-209: qa-create-driver kluczem anon: 401” | `qa-create-driver` bez autoryzacji zakłada konto kierowcy ze stałym hasłem i auto (E-001) (stan z repo) | usunąć funkcję z repo i z chmury (E-001) | B-212 |
| B-210 | 🔴 | `tests/integracja/edge-qa-cleanup-users.test.ts` › „B-210: kluczem anon: 401, konta bez zmian”, „B-210: sesją roli bez uprawnień (warehouse): 403, konta bez zmian”, „skutek B-210: …”; `anon.test.ts` › „B-210: qa-cleanup-users kluczem anon: 401” | `qa-cleanup-users` bez autoryzacji usuwa konta, ustawia stałe hasło i role, zwraca hasło w odpowiedzi (E-001) (stan z repo) | usunąć funkcję z repo i z chmury (E-001) | B-212 |
| B-211 | 🔴 | `tests/integracja/edge-qa-reset-passwords.test.ts` › „B-211: kluczem anon: 401, hasło bez zmian”, „B-211: sesją roli bez uprawnień (warehouse): 403, hasło bez zmian”, „skutek B-211: …”; `anon.test.ts` › „B-211: qa-reset-passwords kluczem anon: 401” | `qa-reset-passwords` bez autoryzacji ustawia stałe hasło kontom z listy i zwraca je (E-001) (stan z repo) | usunąć funkcję z repo i z chmury (E-001) | B-212 |
| B-212 | 🔴 | `tests/integracja/edge-qa-kod.test.ts` › „B-212: kod funkcji qa-* nie zawiera adresów e-mail”, „B-212: kod funkcji qa-* nie zawiera stałych haseł” | adresy e-mail kont i stałe hasła zaszyte w kodzie funkcji `qa-*` (raport ich nie cytuje) | usunąć funkcje `qa-*` i hasła z repo; hasła kont produkcyjnych: decyzja właściciela 2026-12-05 (bez zmiany, nowa baza); repo publiczne, historia zostaje | B-209, B-210, B-211 |
| B-213 | 🟡 | `anon.test.ts` › „B-213: verify_employee_pin dla lidera punktu z poprawnym PIN-em zwraca pracownika (F-24)” | `verify_employee_pin` wywraca się na `crypt` dla każdego wywołującego (stan z repo) | `set search_path = ''` i `extensions.crypt` (razem z B-206) | B-120 |
| B-214 | 🟡 | `edge-admin-users.test.ts` › „B-214: bootstrap_users przepina user_roles razem z profilem: profil z adresem konta należy do konta z rolą” | `bootstrap_users` przepina `user_roles` bez profilu: aktualizacja `profiles.user_id` narusza `UNIQUE(user_id)`, błąd ignorowany, odpowiedź „updated” (stan z repo) | usunąć akcję razem z B-208; gdyby została: sprawdzanie błędów i jedna transakcja (RPC) | B-208 |

### B-3NN: panel admina (Playwright, `e2e/admin/`)

| B | Waga | Test | Opis | Propozycja naprawy | Powiązane |
|---|---|---|---|---|---|
| B-301 | 🟡 | `e2e/admin/F-03-uzytkownicy.spec.ts` › „F-03/K3: próba usunięcia własnego konta daje „Nie możesz usunąć swojego konta” (B-301)”, „F-03/K4: zmiana roli jedynego administratora daje „Nie można usunąć ostatniego administratora” (B-301)” | `UsersList.tsx` przy odpowiedzi 400 z `admin-users` pokazuje „Edge Function returned a non-2xx status code” zamiast komunikatu z serwera; ochrona serwera działa | przy `FunctionsHttpError` odczytać `await error.context.json()` i pokazać `body.error` | — |
| B-320 | 🟡 | `e2e/admin/F-07-mroznia-stan.spec.ts` › „F-07/K1: „Dostępne” nie przekracza PEŁNE, gdy B2B Widoczne > PEŁNE (3 PEŁNE, 6 widoczne, 2 rez. → 1) (B-320)” | `useAdminFreezer.ts:55` liczy „Dostępne” jako `b2bVisible − reserved` bez ograniczenia stanem PEŁNE; admin widzi więcej niż klient B2B | `Math.max(0, Math.min(b2bVisible, full) − reserved)` albo dane z RPC | — |
| B-321 | 🟡 | `e2e/admin/F-06-konfiguracja-pos.spec.ts` › „F-06/K3: sekcja braków bierze tylko ostatni raport punktu (B-321)” | `useDryShortages` zlicza pozycje 50 ostatnich raportów, nie najnowszego raportu każdego punktu; stary brak zostaje (też kafelek „Braki Suche”, F-02) | najnowszy raport na `location_id` (widok albo RPC z `DISTINCT ON`) | — |
| B-322 | 🟡 | `e2e/admin/F-09-zamowienia-b2b.spec.ts` › „F-09/K3: po zapisie rozwinięte zamówienie pokazuje nową ilość „3 szt” (B-322)” | `EditB2BOrderModal.tsx` mutuje obiekty z cache React Query; zapis w bazie poprawny, a wiersz pokazuje starą ilość do przeładowania strony | `newItems[idx] = { ...newItems[idx], quantity: val }`, stan okna z kopii pozycji | — |
| B-340 | ⚪ | `e2e/admin/F-13-trasy-porzadkowanie.spec.ts` › „F-13/K2: archiwizacja z powodem „ab” daje błąd „Powód archiwizacji musi mieć min. 3 znaki” (B-340)” | przycisk archiwizacji jest nieaktywny przy powodzie < 3 znaki, więc komunikat z karty jest nieosiągalny; zapis i tak zablokowany | komunikat pod polem albo poprawka karty F-13 na „przycisk nieaktywny” (decyzja właściciela) | — |
| B-341 | 🔴 | `e2e/admin/F-12-blokada-partii.spec.ts` › „F-12/K2: zablokowana partia w mroźni nie jest brana pod uwagę przy kompletacji zamówienia w logistyce (B-341)” | migracje nie mają polityki SELECT dla `logistics` na `b2b_orders` i `b2b_order_items`: `/logistics` › „Zamówienia” nie pokazuje żadnego zamówienia B2B, więc pominięcia zablokowanej partii nie da się sprawdzić z UI (stan z repo) | nowa migracja: SELECT `has_role(auth.uid(), 'logistics')` na obu tabelach (wzór: polityki `warehouse`) z testem pgTAP | B-402, B-406 |

### B-4NN: produkcja, magazyn, logistyka (Playwright, `e2e/operacje/`)

| B | Waga | Test | Opis | Propozycja naprawy | Powiązane |
|---|---|---|---|---|---|
| B-401 | 🟡 | `e2e/operacje/F-15-magazyn.spec.ts` › „F-15/K1: wydanie 4 z 10 szt. do punktu z kierowcą X: mroźnia 6, auto X 4, punkt trasy na dziś” | „Wydanie Towaru” nie ma pola ilości: wydaje zawsze cały stan partii | pole ilości (1..stan) w `TransferForm` | — |
| B-402 | 🔴 | `e2e/operacje/F-16-logistyka-kompletacja.spec.ts` › „F-16/K1: logistyk przyjmuje zamówienie B2B submitted → status accepted …”, „F-16/K2: zamówienie 5 kuwet przy 3 pełnych w mroźni → „Brakuje 2 szt. (Dostępne: 3)” i brak ruchów”, „F-16/K3: załadunek B2B smaku z partią < 18 h …” | rola `logistics` nie ma SELECT ani UPDATE na `b2b_orders`: zamówienia B2B nie trafiają do kolejki, nie da się ich przyjąć ani załadować (stan z repo) | polityki SELECT i UPDATE `b2b_orders` oraz SELECT `b2b_order_items` dla `logistics` | B-341, B-406 |
| B-403 | 🟡 | `F-16-logistyka-kompletacja.spec.ts` › „F-16/K3: załadunek B2B smaku z partią < 18 h i „Załaduj mimo to” zapisuje alert warning o dojrzewaniu” | INSERT do `alerts` ma tylko admin/ceo: alert logistyka o wydaniu w fazie dojrzewania ginie, błąd połknięty (`catch {}`) (stan z repo) | zapis alertu przez RPC SECURITY DEFINER albo polityka INSERT dla ról operacyjnych (typ `warning`); decyzja właściciela, kto zapisuje alerty | B-101 |
| B-404 | 🔴 | `F-16-logistyka-kompletacja.spec.ts` › „F-16/K4: przypisanie kierowcy po kompletacji tworzy punkt trasy kierowcy na dziś, zamówienie in_route” | rola `logistics` nie ma INSERT na `transfer_orders` ani `delivery_points`: „Przypisz” kończy się błędem, punkt trasy nie powstaje, a towar zostaje na aucie kierowcy (stan z repo) | polityki INSERT dla `logistics` albo jedno RPC przypisania w transakcji (razem z B-613) | B-613 |
| B-405 | 🔴 | `e2e/operacje/F-17-logistyka-auto.spec.ts` › „F-17/K2: „Częściowa dostawa” 2 z 4: ruch 2 szt., punkt partial, …”, „F-17/K3: „Nie dostarczono”: punkt failed, brak ruchów, stan auta bez zmian” | `delivery_points.status` ma CHECK (`pending`, `delivered`), a aplikacja zapisuje `partial` i `failed`: częściowa dostawa i „Nie dostarczono” kończą się „Błąd przy potwierdzeniu” (stan z repo) | migracja expand: CHECK z `partial` i `failed` | B-614 |
| B-406 | 🟡 | `F-17-logistyka-auto.spec.ts` › „F-17/K1 (zamówienie B2B): po dostawie w całości powiązane zamówienie B2B ma status delivered” | rola `logistics` nie ma UPDATE na `b2b_orders`: po dostawie zamówienie B2B zostaje `in_route`, błąd niewidoczny (0 wierszy) (stan z repo) | jak B-402; sprawdzać liczbę zmienionych wierszy | B-402, B-505 |

### B-5NN: punkt sprzedaży i klient B2B (Playwright, `e2e/pos-b2b/`)

| B | Waga | Test | Opis | Propozycja naprawy | Powiązane |
|---|---|---|---|---|---|
| B-501 | 🟡 | `e2e/pos-b2b/F-21-inwentaryzacja.spec.ts` › „F-21/K4 B-501: formularz bez smaku, ale z produktami suchymi z poprzedniej inwentaryzacji, daje „Pusta inwentaryzacja”” | `InventoryForm` uznaje za pustą tylko inwentaryzację bez smaków i bez produktów suchych: formularz bez lodów, z produktami suchymi z poprzedniej inwentaryzacji, zapisuje się | warunek „pusta” na samych smakach (karta F-21/K4) | — |
| B-502 | 🟡 | `e2e/pos-b2b/F-23-potwierdzanie-odbioru-dostaw.spec.ts` › „F-23/K1 B-502: dostawa oznaczona przez kierowcę jako dostarczona czeka na potwierdzenie odbiorcy w punkcie” | potwierdzenie kierowcy (`useConfirmDelivery`) od razu ustawia `recipient_confirmed=true`, więc odbiorca nie ma czego potwierdzić | po decyzji W-T31: kierowca nie ustawia `recipient_confirmed`; potwierdzenie odbiorcy przez RPC (razem z B-106, B-614) | B-106, B-614 |
| B-503 | 🟡 | `F-23-potwierdzanie-odbioru-dostaw.spec.ts` › „F-23/K2 B-503: potwierdzenie odbioru w punkcie zmienia powiązane zapotrzebowanie na delivered” | potwierdzenie odbioru w punkcie nie zmienia `pos_requests` na `delivered`: UPDATE ma tylko admin/ceo/logistics, a aktualizacja zmienia 0 wierszy bez błędu (stan z repo) | RPC potwierdzenia odbioru (SECURITY DEFINER, sprawdzenie odbiorcy) zmieniające dostawę i zapotrzebowanie razem | B-505 |
| B-504 | 🟡 | `F-23-potwierdzanie-odbioru-dostaw.spec.ts` › „F-23/K2 B-504: klient hurtowy widzi dostawę do swojego punktu B2B i potwierdza odbiór” | zakładka „Dostawy” klienta B2B szuka lokalizacji `type='b2b'`, a punkty klientów mają `b2b_virtual`: klient widzi „Brak przypisanej lokalizacji B2B” | `useB2BLocation`: `type in ('b2b', 'b2b_virtual')` albo wyszukiwanie po `b2b_client_id` | B-505 |
| B-505 | 🟡 | `F-23-potwierdzanie-odbioru-dostaw.spec.ts` › „F-23/K2 B-505: potwierdzenie odbioru przez klienta hurtowego zmienia jego zamówienie in_route na delivered” | `useConfirmReceipt` ustawia `b2b_orders.status='delivered'` sesją klienta, a polityka klienta dopuszcza tylko `pending`/`submitted`: 0 wierszy bez błędu (stan z repo) | to samo RPC co B-503 (zmiana statusu po stronie bazy) | B-406, B-503 |

### B-6NN: weryfikacja kodu (#9)

| B | Waga | Test | Opis | Propozycja naprawy | Powiązane |
|---|---|---|---|---|---|
| B-601 | 🟡 | `tests/jednostkowe/numer-partii.test.ts` › „B-601: dwie partie z tego samego roku dostają różne numery …”, „B-601: dwa kolejne numery są różne …” | numer partii `LOD-rok-4 losowe cyfry` przy `UNIQUE(batch_number)`: kolizja kończy zapis błędem, po 9000 partiach w roku zapis niemożliwy (stan z repo: ograniczenie z migracji) | numer nadawany w bazie (sekwencja albo `RRRRMMDD-smak-nr`, pytanie 9 z `watki-z-rozmow.md`) w RPC tworzącym partię (B-611) | B-611 |
| B-602 | 🟡 | `tests/jednostkowe/dzis-utc.test.ts` › „B-602: po północy czasu PL partia z poprzedniego dnia (14:00) nie jest w zakresie „dziś””, „B-602: rano czasu PL partia z 00:30 tego dnia jest w zakresie „dziś””, „B-602: po północy czasu PL filtr delivery_date to już nowa data (2026-07-02)” (kierowca, logistyk) | „dziś” liczone w UTC: od północy do 1:00/2:00 czasu PL listy pokazują poprzedni dzień, a punkty trasy dostają wczorajszą datę | jedna funkcja „dziś w Europe/Warsaw” i zakres dnia z offsetem | B-603 |
| B-603 | 🟡 | `tests/jednostkowe/data-dostawy-b2b.test.ts` › „B-603: RPC dostaje datę dostawy wybraną w kalendarzu w Polsce (2026-07-03), a nie dzień wcześniej” | data dostawy B2B zapisuje się dzień wcześniej (`toISOString()` z północy lokalnej) | `format(deliveryDate, 'yyyy-MM-dd')` zamiast `toISOString()`; walidacja daty w `submit_b2b_order` | B-602 |
| B-604 | 🟡 | bez testu (odczyt migracji `adjust_freezer_stock`, `adjust_freezer_inventory_bulk`) | korekta mroźni dla smaku bez aktywnej partii tworzy partię `ADJ-<znacznik czasu>`; w inwentaryzacji zbiorczej `now()` jest stałe, więc druga taka pozycja łamie `UNIQUE(batch_number)` i całość się wycofuje (stan z repo) | numer z sekwencji albo `gen_random_uuid()`; test pgTAP w zadaniu naprawy | B-601 |
| B-605 | 🔴 | testy B-208 i B-214 (`tests/integracja/edge-admin-users.test.ts`) | `admin-users` `bootstrap_users` bez autoryzacji ustawia hasło dowolnemu kontu i przepina role (`docs/Poprawki.md` pkt 1, E-001) (stan z repo) | usunąć akcję `bootstrap_users` (pierwsze zadanie po M1) | B-208, B-214 |
| B-606 | 🟡 | job CI `audit` (`pnpm audit`, raport) | podatności zależności: 88 wpisów, w tym `picomatch`, `rollup`, `yaml` z `Poprawki.md` pkt 2 | zadanie aktualizacji po M1 (`weryfikacja-kodu-M1.md`, „Zależności”); `zod` 4 osobno | — |
| B-607 | ⚪ | `pnpm lint:prog` (próg 204) | 197 × `no-explicit-any`; zapytania przez `(supabase as any)` omijają typy | typowanie przy zmianach plików, obniżanie progu | — |
| B-608 | ⚪ | `pnpm lint:prog` | 4 × `prefer-const` | `eslint --fix` przy zmianie plików | — |
| B-609 | 🟡 | część RLS: `rpc_triggery.sql` › test B-119; wyścig bez testu | trigger ujemnego stanu bez blokady: równoległe wydania tej samej partii mogą razem zejść poniżej zera (stan z repo) | blokada wiersza partii (`FOR UPDATE`) albo `pg_advisory_xact_lock(batch_id)`; SECURITY DEFINER z `search_path` | B-119 |
| B-610 | 🟡 | bez testu (F-14/K3 sprawdza ilość, nie wagę) | korekta ilości partii zapisuje wagę całej partii zamiast różnicy, a przy braku wagi `-0` zamiast `NULL` | waga proporcjonalna do różnicy albo `NULL`; w RPC z B-611 | B-611 |
| B-611 | 🟡 | bez testu | partia i ruch `production` (i korekta) w osobnych zapytaniach bez transakcji: partia bez ruchu albo ilość bez korekty | RPC w jednej transakcji | B-601, B-610 |
| B-612 | 🟡 | bez testu | transfer z magazynu (zlecenie, pozycje, ruch, punkt trasy) bez transakcji: zlecenie bez pozycji, towar na aucie bez punktu trasy | RPC w jednej transakcji | — |
| B-613 | 🟡 | bez testu | załadunek i przypisanie trasy bez transakcji, wyniki insertów niesprawdzane (błąd przechodzi po cichu) | RPC w jednej transakcji | B-404 |
| B-614 | 🟡 | bez testu | potwierdzenie dostawy (status punktu, ruchy, status zamówienia) bez transakcji; błąd aktualizacji statusu ignorowany | RPC w jednej transakcji (razem z naprawą F-23) | B-405, B-502 |
| B-615 | 🟡 | autoryzacja: `tests/integracja/edge-update-b2b-order.test.ts` (zielone); brak transakcji bez testu | `update-b2b-order` robi DELETE i INSERT pozycji i rezerwacji bez transakcji, błędy DELETE niesprawdzane; martwy kod z interpolacją SQL (stan z repo) | RPC w transakcji, usunięcie martwego kodu | — |

## Kolejność napraw

Każde zlecenie to osobne zadanie po M1 (tryb S albo M według zakresu), z testem z tabeli wyżej
zdejmowanym z oczekiwanej porażki w tym samym PR. Zmiany polityk i RPC idą nowymi migracjami
(expand/contract), bez zmiany istniejących plików. Kolejność: najpierw 🔴 z E-001, potem 🔴 RLS i
RPC, potem 🔴 przepływu logistyki, dalej 🟡 i ⚪.

| Kolejność | Zlecenie | Waga | Błędy | Uwagi |
|---|---|---|---|---|
| 1 | N1. Funkcje serwerowe bez autoryzacji (E-001) | 🔴 | B-605, B-208, B-214, B-209, B-210, B-211, B-212 | usunąć `bootstrap_users` z `admin-users` i funkcje `qa-*` z repo. Repo jest już publiczne (decyzja 2026-12-04). Właściciel 2026-12-05: bez zmian w starej bazie i bez zmiany haseł (nowa baza na produkcję), ryzyko przyjęte (`decyzje.md`) |
| 2 | N2. Dane firmy i dane osobowe dla kont bez roli | 🔴 | B-101, B-201, B-110, B-202, B-108, B-203, B-113, B-204, B-107 | otwarta rejestracja zostaje (decyzja z 2026-12-04), więc konto bez roli nie może czytać ani zamawiać; jedna funkcja „ma rolę” w politykach SELECT |
| 3 | N3. Polityki zapisu: klient B2B, odbiorca dostawy, raporty punktu | 🔴 | B-102, B-119, B-103, B-104, B-105, B-106, B-109 | zamówienia i rezerwacje tylko przez RPC; trigger stanu jako SECURITY DEFINER |
| 4 | N4. RPC SECURITY DEFINER i granty | 🔴 | B-111, B-112, B-205, B-115, B-206, B-120, B-213, B-116, B-207, B-117, B-118 | `revoke execute ... from public, anon`, `auth.uid()` i rola w treści, `set search_path = ''`; B-120 naprawia PIN (F-24) |
| 5 | N5. Logistyka a zamówienia B2B | 🔴 | B-341, B-402, B-406, B-404, B-403 | polityki SELECT/UPDATE `b2b_orders` i `b2b_order_items`, INSERT `transfer_orders`/`delivery_points` dla `logistics`; alerty logistyki po decyzji właściciela |
| 6 | N6. Dostawy i potwierdzanie odbioru | 🔴 | B-405, B-614, B-502, B-503, B-504, B-505 | B-405 (CHECK) pierwszy i niezależny od decyzji; B-502 czeka na decyzję W-T31 (dwuetapowe potwierdzenie); jedno RPC potwierdzenia odbioru |
| 7 | N7. Operacje wieloetapowe i numeracja partii | 🟡 | B-611, B-610, B-601, B-604, B-612, B-613, B-615, B-609 | RPC w transakcji dla każdej operacji; format numeru partii po decyzji (pytanie 9) |
| 8 | N8. Data „dziś” i data dostawy w strefie Europe/Warsaw | 🟡 | B-602, B-603 | jedna funkcja daty lokalnej |
| 9 | N9. Inwentaryzacja punktu | 🟡 | B-121, B-501 | B-121: logistyka dostaje dziś zapotrzebowania z ilością 0 |
| 10 | N10. Interfejs panelu admina, magazynu i B2B | 🟡 | B-401, B-114, B-301, B-320, B-321, B-322, B-340 | B-340 po decyzji, czy zmienia się kod, czy karta F-13 |
| 11 | N11. Zależności i lint | 🟡 | B-606, B-607, B-608 | aktualizacje w zakresach semver, `zod` 4 osobno; lint przy zmianach plików |

## Pokrycie kart F-01–F-26

`F-NN/Kn` to n-ty punkt „Zachowania do zachowania” karty `docs/00-analiza/funkcje/F-NN.md` (93
kryteria). Wynik: **zielony** (test przechodzi), **oczekiwana porażka B-NNN** (`test.fail`,
`test.fails`, `todo`), **skip** (test pominięty). Testów `skip` w zestawie nie ma. Wyniki z CI
(sekcja „CI”): e2e PR #23–#25, integracja PR #25, pgTAP PR #22. Wszystkie pliki e2e są w
`e2e/<panel>/F-NN-*.spec.ts`; niżej nazwa testu bez ścieżki, gdy plik wynika z numeru karty.

| Kryterium | Test | Wynik |
|---|---|---|
| F-01/K1 | `e2e/logowanie/F-01-logowanie.spec.ts` › „F-01/K1: pos_leader po zalogowaniu poprawnymi danymi trafia na /pos” | zielony |
| F-01/K2 | j.w. › „F-01/K2: konto bez roli wchodzące na trasę chronioną trafia na /oczekiwanie” | zielony |
| F-01/K3 | j.w. › „F-01/K3: warehouse otwierający /admin trafia na /warehouse” | zielony |
| F-01/K4 | j.w. › „F-01/K4: błędne hasło daje „Nieprawidłowy email lub hasło” i zostaje na /login” | zielony |
| F-01/K5 | j.w. › „F-01/K5: rejestracja z hasłem krótszym niż 6 znaków daje komunikat i konto nie powstaje” | zielony |
| F-02/K1 | `e2e/admin/F-02-pulpit.spec.ts` › „F-02/K1: kafelek „B2B Złożone” pokazuje liczbę złożonych zamówień i jest wyróżniony” | zielony |
| F-02/K2 | j.w. › „F-02/K2: kafelek „Alerty” zostaje na Pulpicie, a „Braki Suche” przechodzi do „Mag. Suchy”” | zielony |
| F-02/K3 | j.w. › „F-02/K3: zamknięcie alertu usuwa go z listy, zmniejsza licznik „Alerty” i daje „Alert usunięty”” | zielony |
| F-02/K4 | j.w. › „F-02/K4: bez nierozwiązanych alertów widać „Brak aktywnych alertów”” | zielony |
| F-03/K1 | `e2e/admin/F-03-uzytkownicy.spec.ts` › „F-03/K1: użytkownik bez roli jest na początku listy z plakietką „Brak roli”” | zielony |
| F-03/K2 | j.w. › „F-03/K2: rola „PUNKT SPRZEDAŻY” zapisuje pos_leader, a użytkownik po „SPRAWDŹ STATUS” trafia na /pos” | zielony |
| F-03/K3 | j.w. › „F-03/K3: próba usunięcia własnego konta daje „Nie możesz usunąć swojego konta” (B-301)” | oczekiwana porażka B-301 |
| F-03/K4 | j.w. › „F-03/K4: zmiana roli jedynego administratora daje „Nie można usunąć ostatniego administratora” (B-301)” | oczekiwana porażka B-301 |
| F-03/K5 | `tests/integracja/edge-admin-users.test.ts` › „F-03/K5: list_users bez nagłówka Authorization: funkcja odmawia (401)”, „F-03/K5: list_users z kluczem anon zamiast tokenu użytkownika: funkcja odmawia (401)” | zielony |
| F-04/K1 | `e2e/admin/F-04-smaki.spec.ts` › „F-04/K1: dodanie istniejącej nazwy „Pistacja” daje „Smak już istnieje” i rekord nie powstaje” | zielony |
| F-04/K2 | j.w. › „F-04/K2: usunięcie smaku z partią produkcyjną daje „Zablokowano usunięcie”, a smak zostaje” | zielony |
| F-04/K3 | j.w. › „F-04/K3: wyłączenie „Dostępny B2B” usuwa smak z katalogu klienta B2B” | zielony |
| F-04/K4 | j.w. › „F-04/K4: formularz produkcji bez kategorii daje toast „Wybierz kategorię”” | zielony |
| F-05/K1 | `e2e/admin/F-05-lokalizacje.spec.ts` › „F-05/K1: usunięcie lokalizacji z ruchem magazynowym daje „Nie można usunąć lokalizacji” z listą blokad” | zielony |
| F-05/K2 | j.w. › „F-05/K2: nowa lokalizacja typu Punkt B2B bez klienta daje „Wybierz klienta B2B”” | zielony |
| F-05/K3 | j.w. › „F-05/K3: lider przypisany do punktu pos widzi po zalogowaniu nazwę punktu na /pos” | zielony |
| F-06/K1 | `e2e/admin/F-06-konfiguracja-pos.spec.ts` › „F-06/K1: zapis pojemności witryny daje „Zapisano pojemność”, a panel punktu pokazuje nową zajętość” | zielony |
| F-06/K2 | j.w. › „F-06/K2: produkt suchy oznaczony jako nieaktywny nie pojawia się w formularzu magazynu suchego punktu” | zielony |
| F-06/K3 | j.w. › „F-06/K3: bez raportów z brakami sekcja braków pokazuje „Brak braków””; dodatkowo „F-06/K3: sekcja braków bierze tylko ostatni raport punktu (B-321)” | zielony; dodatkowy test: oczekiwana porażka B-321 |
| F-07/K1 | `e2e/admin/F-07-mroznia-stan.spec.ts` › „F-07/K1: kolumna „Dostępne” = min(B2B Widoczne, PEŁNE) − rezerwacje (10 PEŁNE, 6 widoczne, 2 rez. → 4)”; dodatkowo „F-07/K1: „Dostępne” nie przekracza PEŁNE … (B-320)” | zielony; dodatkowy test: oczekiwana porażka B-320 |
| F-07/K2 | j.w. › „F-07/K2: „B2B Widoczne” = 0 daje dostępność 0 w katalogu B2B” | zielony |
| F-07/K3 | j.w. › „F-07/K3: po wydaniu z mroźni na auto macierz pokazuje ilość w kolumnie auta i mniejszą w mroźni” | zielony |
| F-08/K1 | `e2e/admin/F-08-korekty-dziennik.spec.ts` › „F-08/K1: inwentaryzacja z powodem krótszym niż 3 znaki daje „Powód wymagany” i nic nie zapisuje” | zielony |
| F-08/K2 | j.w. › „F-08/K2: PEŁNE poniżej rezerwacji B2B bez „Wymuś” nie zapisuje korekty i pokazuje konflikt” | zielony |
| F-08/K3 | j.w. › „F-08/K3: zapisana korekta trafia do dziennika jako „Korekta” z powodem, a istniejące wpisy się nie zmieniają” | zielony |
| F-09/K1 | `e2e/admin/F-09-zamowienia-b2b.spec.ts` › „F-09/K1: anulowanie zamówienia „Złożone” ustawia `cancelled`, zwalnia rezerwacje i daje toast” | zielony |
| F-09/K2 | j.w. › „F-09/K2: zamówienie „W dostawie” nie ma przycisku anulowania” | zielony |
| F-09/K3 | j.w. › „F-09/K3: zmiana ilości pozycji zamówienia „Złożone” z 5 na 3 zmienia pozycję i rezerwację”; dodatkowo „F-09/K3: po zapisie rozwinięte zamówienie pokazuje nową ilość „3 szt” (B-322)” | zielony; dodatkowy test: oczekiwana porażka B-322 |
| F-09/K4 | j.w. › „F-09/K4: zarchiwizowane zamówienie znika z widoku „Aktywne” i jest w „Archiwalne”” | zielony |
| F-10/K1 | `e2e/admin/F-10-alokacje.spec.ts` › „F-10/K1: alokacja 10 kuwet na tydzień i zamówione 4 – katalog pokazuje dostępne maksymalnie 6” | zielony (limit pilnuje tylko katalog, RPC go pomija: B-114) |
| F-10/K2 | j.w. › „F-10/K2: klient z alokacjami tylko na 2 smaki widzi w katalogu tylko te 2 smaki” | zielony |
| F-10/K3 | j.w. › „F-10/K3: klient bez alokacji widzi w katalogu wszystkie aktywne smaki z flagą B2B” | zielony |
| F-11/K1 | `e2e/admin/F-11-zapotrzebowania-stan-pos.spec.ts` › „F-11/K1: punkt bez inwentaryzacji – szczegóły pokazują „Brak danych” i „Punkt nie wykonał jeszcze inwentaryzacji.”” | zielony |
| F-11/K2 | j.w. › „F-11/K2: filtr „Starsze niż 7 dni” zostawia tylko punkty z ostatnią inwentaryzacją starszą niż 7 dni” | zielony |
| F-11/K3 | j.w. › „F-11/K3: zapotrzebowanie dostarczone nie jest w widoku „Aktywne”, jest w „Historia”” | zielony |
| F-12/K1 | `e2e/admin/F-12-blokada-partii.spec.ts` › „F-12/K1: blokada aktywnej partii z powodem przenosi ją do zablokowanych i dodaje alert” | zielony |
| F-12/K2 | j.w. › „F-12/K2: zablokowana partia w mroźni nie jest brana pod uwagę przy kompletacji zamówienia w logistyce (B-341)” | oczekiwana porażka B-341 |
| F-12/K3 | j.w. › „F-12/K3: przy pustym powodzie przycisk blokady nie zapisuje zmiany” | zielony |
| F-13/K1 | `e2e/admin/F-13-trasy-porzadkowanie.spec.ts` › „F-13/K1: zamówienie B2B submitted starsze niż 14 dni pojawia się w „Stare B2B”” | zielony |
| F-13/K2 | j.w. › „F-13/K2: archiwizacja z powodem „ab” daje błąd „Powód archiwizacji musi mieć min. 3 znaki” (B-340)”; dodatkowo „F-13/K2: powód „ab” nie archiwizuje rekordu (przycisk nieaktywny), powód z 3 znaków archiwizuje” | oczekiwana porażka B-340; dodatkowy test zielony |
| F-13/K3 | j.w. › „F-13/K3: przywrócona trasa wraca do „Aktywne” albo „Historia” zależnie od statusu” | zielony |
| F-14/K1 | `e2e/operacje/F-14-produkcja.spec.ts` › „F-14/K1: PEŁNA 3 kuwety tworzy partię 3 szt. i ruch production 3 szt. 12000 g do Mroźni” | zielony |
| F-14/K2 | j.w. › „F-14/K2: RESZTKA bez wagi pokazuje „Podaj poprawną wagę netto (> 0)” i nic nie zapisuje” | zielony |
| F-14/K3 | j.w. › „F-14/K3: zmiana ilości dzisiejszej partii z 5 na 4 daje quantity 4 i korektę 1 szt. z Mroźni” | zielony (waga korekty bez testu: B-610) |
| F-14/K4 | j.w. › „F-14/K4: partia wyprodukowana 2 h temu ma na liście dzisiejszej oznaczenie „DOJRZEWANIE”” | zielony |
| F-15/K1 | `e2e/operacje/F-15-magazyn.spec.ts` › „F-15/K1: wydanie 4 z 10 szt. do punktu z kierowcą X: mroźnia 6, auto X 4, punkt trasy na dziś”; dodatkowo „F-15/K1 (stan obecny): wydanie całej partii 10 szt. …” | oczekiwana porażka B-401; stan obecny zielony |
| F-15/K2 | j.w. › „F-15/K2: partia młodsza niż 18 h pokazuje „Świeża produkcja”, a „Tak, wydaj mimo to” wydaje towar” | zielony |
| F-15/K3 | j.w. › „F-15/K3: strata 2 szt. z partii daje ruch loss 2 szt. z powodem i stan mroźni mniejszy o 2” | zielony |
| F-15/K4 | j.w. › „F-15/K4: wydanie większej ilości niż stan (stan spadł po wyborze partii) zostaje odrzucone” | zielony |
| F-16/K1 | `e2e/operacje/F-16-logistyka-kompletacja.spec.ts` › „F-16/K1: logistyk przyjmuje zamówienie B2B submitted → status accepted i „Zamówienie przyjęte do realizacji”” | oczekiwana porażka B-402 |
| F-16/K2 | j.w. › „F-16/K2: zamówienie 5 kuwet przy 3 pełnych w mroźni → „Brakuje 2 szt. (Dostępne: 3)” i brak ruchów” | oczekiwana porażka B-402 |
| F-16/K3 | j.w. › „F-16/K3: załadunek B2B smaku z partią < 18 h i „Załaduj mimo to” zapisuje alert warning o dojrzewaniu” | oczekiwana porażka B-402, B-403 |
| F-16/K4 | j.w. › „F-16/K4: przypisanie kierowcy po kompletacji tworzy punkt trasy kierowcy na dziś, zamówienie in_route”; dodatkowo „F-16/K4 (stan obecny): kompletacja zapotrzebowania punktu ładuje wybrane kuwety z mroźni na auto logistyka” | oczekiwana porażka B-404; stan obecny zielony |
| F-17/K1 | `e2e/operacje/F-17-logistyka-auto.spec.ts` › „F-17/K1: „Dostarczono w całości” 4 szt.: ruch delivery auto → odbiorca, punkt i zapotrzebowanie delivered”; dodatkowo „F-17/K1 (zamówienie B2B): …” | zielony; wariant B2B: oczekiwana porażka B-406 |
| F-17/K2 | j.w. › „F-17/K2: „Częściowa dostawa” 2 z 4: ruch 2 szt., punkt partial, zapotrzebowanie delivered, na aucie zostają 2 szt.” | oczekiwana porażka B-405 |
| F-17/K3 | j.w. › „F-17/K3: „Nie dostarczono”: punkt failed, brak ruchów, stan auta bez zmian” | oczekiwana porażka B-405 |
| F-17/K4 | j.w. › „F-17/K4: bez podpisu „Dostarczono w całości” i tak zapisuje dostawę” | zielony |
| F-18/K1 | `e2e/operacje/F-18-kierowca-trasa.spec.ts` › „F-18/K1: kierowca z dwoma punktami na dziś widzi oba z przyciskiem „ROZPOCZNIJ”” | zielony |
| F-18/K2 | j.w. › „F-18/K2: zmniejszenie pozycji z 4 do 3 i potwierdzenie: ruch delivery 3 szt., punkt delivered” | zielony |
| F-18/K3 | j.w. › „F-18/K3: zwrot 2 szt. z auta daje ruch return 2 szt. auto → Mroźnia Centralna” | zielony |
| F-18/K4 | j.w. › „F-18/K4: kierowca bez punktów na dziś widzi „Brak dostaw na dziś”” | zielony |
| F-19/K1 | `e2e/operacje/F-19-logistyka-zwroty.spec.ts` › „F-19/K1: „Zwrot do mroźni” 2 z 3 szt. na aucie: auto 1 szt., mroźnia +2” | zielony |
| F-19/K2 | j.w. › „F-19/K2: „Strata” bez powodu pokazuje „Podaj powód straty” i nic nie zapisuje” | zielony |
| F-19/K3 | j.w. › „F-19/K3: ilość 0 albo większa niż na aucie pokazuje „Nieprawidłowa ilość” i nic nie zapisuje” | zielony |
| F-20/K1 | `e2e/pos-b2b/F-20-ekran-glowny-punktu.spec.ts` › „F-20/K1: pos_leader bez punktu z jego leader_id widzi „Brak przypisanej lokalizacji”” | zielony |
| F-20/K2 | j.w. › „F-20/K2: dwie dostawy czekające na potwierdzenie dają kafelek DOSTAWY „2 do potwierdzenia”, wyróżniony” | zielony |
| F-20/K3 | j.w. › „F-20/K3: smak z ilością 2 lub mniej daje w nagłówku plakietkę „niski stan”” | zielony |
| F-20/K4 | j.w. › „F-20/K4: kafelek HISTORIA pokazuje trzy sekcje i przycisk powrotu do ekranu głównego” | zielony |
| F-21/K1 | `e2e/pos-b2b/F-21-inwentaryzacja.spec.ts` › „F-21/K1: inwentaryzacja z brakiem względem optimum tworzy zapotrzebowanie submitted z notatką, a toast mówi o wysłaniu do logistyki” | zielony (ilość w pozycjach zapotrzebowania 0: B-121) |
| F-21/K2 | j.w. › „F-21/K2: drugie zapisanie inwentaryzacji tego samego dnia anuluje poprzednie dzisiejsze zapotrzebowanie submitted” | zielony |
| F-21/K3 | `supabase/tests/rpc_pos_inventory.sql` › „F-21/K3: Given ten sam client_request_id wysłany dwa razy, Then powstaje jedna inwentaryzacja” | zielony |
| F-21/K4 | `F-21-inwentaryzacja.spec.ts` › „F-21/K4: formularz bez żadnego smaku daje toast „Pusta inwentaryzacja” i niczego nie zapisuje”; dodatkowo „F-21/K4 B-501: …” | zielony; dodatkowy test: oczekiwana porażka B-501 |
| F-22/K1 | `e2e/pos-b2b/F-22-braki-i-magazyn-suchy.spec.ts` › „F-22/K1: punkt bez inwentaryzacji ma w widoku BRAKI „Brak danych”” | zielony |
| F-22/K2 | j.w. › „F-22/K2: produkt suchy z optimum 10 i ilością 4 daje w raporcie brak 6, liczony w toaście” | zielony |
| F-22/K3 | j.w. › „F-22/K3: dostawa uzupełniająca brak usuwa go z widoku BRAKI bez nowej inwentaryzacji” | zielony |
| F-23/K1 | `e2e/pos-b2b/F-23-potwierdzanie-odbioru-dostaw.spec.ts` › „F-23/K1: po potwierdzeniu dostawy przez kierowcę lista „Dostawy do potwierdzenia” punktu jest pusta, a dostawa ma recipient_confirmed=true” (stan faktyczny); „F-23/K1 B-502: …” (przebieg z karty) | oczekiwana porażka B-502 (przebieg z karty); stan faktyczny zielony |
| F-23/K2 | j.w. › „F-23/K2: kierownik punktu potwierdza odbiór dostawy delivered: recipient_confirmed=true, dostawa znika z listy”; dodatkowo „F-23/K2 B-503”, „F-23/K2 B-504”, „F-23/K2 B-505” | zielony; dodatkowe testy: oczekiwane porażki B-503, B-504, B-505 |
| F-23/K3 | j.w. › „F-23/K3: punkt bez dostaw do potwierdzenia pokazuje „Brak dostaw do potwierdzenia” i „Wróć”” | zielony |
| F-24/K1 | `e2e/pos-b2b/F-24-brak-ekranow-raportu-dziennego.spec.ts` › „F-24/K1: ekran główny /pos ma dokładnie sześć kafelków, bez raportu dziennego i sprzedaży” | zielony |
| F-24/K2 | j.w. › „F-24/K2: żadna trasa aplikacji nie prowadzi do panelu kierowcy innego niż /logistics” | zielony |
| F-25/K1 | `e2e/pos-b2b/F-25-katalog-i-zamowienie-b2b.spec.ts` › „F-25/K1: koszyk bez daty dostawy po „Złóż zamówienie” daje toast „Wybierz datę dostawy” i nie zapisuje zamówienia” | zielony |
| F-25/K2 | `tests/integracja/b2b-wspolbieznosc.test.ts` › „F-25/K2: dwóch klientów jednocześnie zamawia po 3: jedno przechodzi, drugie dostaje OVERBOOK” | zielony |
| F-25/K3 | `F-25-katalog-i-zamowienie-b2b.spec.ts` › „F-25/K3: złożone zamówienie ma status submitted, a aktywna rezerwacja zmniejsza dostępność w katalogu” | zielony (data dostawy dzień wcześniej: B-603) |
| F-25/K4 | j.w. › „F-25/K4: smak bez flagi B2B nie pojawia się w katalogu” | zielony |
| F-26/K1 | `e2e/pos-b2b/F-26-pulpit-i-zamowienia-b2b.spec.ts` › „F-26/K1: anulowanie zamówienia submitted daje status cancelled, nieaktywne rezerwacje i toast „Zamówienie anulowane”” | zielony |
| F-26/K2 | j.w. › „F-26/K2: zamówienie accepted nie ma przycisku anulowania” | zielony |
| F-26/K3 | j.w. › „F-26/K3: filtr „Historia” pokazuje tylko zamówienia dostarczone, częściowe, anulowane i odrzucone” | zielony |
| F-26/K4 | j.w. › „F-26/K4: klient bez zamówień widzi na pulpicie „Brak zamówień”” | zielony |

Bilans: 93 kryteria, każde z testem. 81 zielonych, 12 jako oczekiwana porażka (F-03/K3, F-03/K4,
F-12/K2, F-13/K2, F-15/K1, F-16/K1, F-16/K2, F-16/K3, F-16/K4, F-17/K2, F-17/K3, F-23/K1), 0 skip.
F-15/K1, F-16/K4 i F-23/K1 mają obok zielony test stanu obecnego. Dodatkowe testy z B-NNN obok
zielonego testu głównego mają F-06/K3, F-07/K1, F-09/K3, F-17/K1, F-21/K4 i F-23/K2.

Przebiegi spoza kart (scenariusze odbioru): O-2 `e2e/logowanie/role.spec.ts` i `e2e/smoke.spec.ts`
(zielone), O-4 `supabase/tests/rls_macierz.sql`, `rls_wlasnosc.sql`, `katalog.sql` (zielone z `todo`
B-1NN), O-5 i O-6 `tests/integracja/anon.test.ts`, `rejestracja.test.ts` (zielone z `test.fails`
B-2NN).

## Status Z-01–Z-08

| Wymaganie | Status | Dowód |
|---|---|---|
| Z-01 Uruchomienie lokalne bez chmury | spełnione | #7; `README.md` „Uruchomienie” i „Środowiska”; `shctl db start/reset` w T-10, T-14 |
| Z-02 Reset od zera i seed syntetyczny | spełnione (stan z repo) | #7, #8; job `baza` PR #22: reset od zera, `Files=11, Tests=1545, Result: PASS` |
| Z-03 pnpm, `.env.example`, porty 55521–55529 | spełnione | #7; ADR-001 |
| Z-04 CI na PR | spełnione | #7, #11 (job `integracja`); joby w sekcji „CI”. Push na `main` uruchamia tylko `zakres`, `gitleaks`, `check-dod` (`scripts/ci-zakres.sh`, „push: smoke”) |
| Z-05 Testy bezpieczeństwa | spełnione (stan z repo) | #10 (pgTAP 1545 asercji, 68 `todo`), #11 (68 testów integracyjnych) |
| Z-06 Testy funkcjonalne F-01–F-26 | spełnione | #8, #12, #13, #14; tabela pokrycia: 93 kryteria z testem |
| Z-07 Weryfikacja kodu | spełnione | #9, `weryfikacja-kodu-M1.md` |
| Z-08 Raport z testów | ten dokument (#15) | lista 67 B-NNN, kolejność napraw, pokrycie |

## CI

**Ostatni przebieg na `main`:** commit `51f0d1c` („orkiestrator: zamknięcie #13 i #14”), workflow CI
run 47413441636: `zakres` zielony, `lint`, `typecheck`, `test`, `build`, `audit`, `baza`,
`integracja`, `e2e` pominięte (push na `main` to smoke: pełne testy przechodzą na PR); workflow SH
run 47413441649: `gitleaks`, `check-dod` zielone. Na `main` nie było przebiegu `workflow_dispatch`
ani nocnego z pełnymi testami po scaleniu #12–#14.

**Ostatnie pełne przebiegi (PR scalone do `main`):**

| Job | Run (PR) | Wynik |
|---|---|---|
| `lint`, `typecheck`, `test`, `build`, `audit` | 47411263700 (PR #25, #14) | zielone; `lint:prog` 204 błędy równo z progiem, `test` 20 testów w 5 plikach (T-14) |
| `integracja` | 47411263700 (PR #25) | zielony: 10 plików, 68 testów (z `test.fails` B-2NN) |
| `e2e` | 47411263700 (PR #25: smoke, logowanie, admin, POS i B2B) | zielony: 172 passed (8.0 min), chromium i webkit |
| `e2e` | 47410838915 (PR #24: smoke, logowanie, admin, operacje) | zielony: 170 passed (8.2 min) |
| `baza` | 47369827906 (PR #22, #10) | zielony: `Files=11, Tests=1545, Result: PASS`; advisors tylko `WARN` (np. `auth_rls_initplan`) |
| `gitleaks`, `check-dod` | 47411263698 (PR #25), 47413441649 (`main`) | zielone |

Playwright i Vitest liczą oczekiwaną porażkę jako „passed”. Pełny zestaw e2e na `main` to 224 testy
(30 smoke i logowanie, 88 admin, 52 operacje, 54 POS i B2B); żaden pojedynczy przebieg nie uruchomił
ich razem. Pełny przebieg na `main` (CI, Run workflow) zamyka tę lukę przed odbiorem (patrz „Ryzyka”
raportu T-15).

## Wątki z rozmów i decyzje właściciela

Pełna lista: `weryfikacja-kodu-M1.md`, „Wątki z rozmów”. Do raportu przechodzą:

- wątki „sprzeczne” do decyzji przed naprawami: W-T10 (pole „opakowanie zwrotne”), W-T26 (rola
  kierowca = logistyk), W-T31 (dwuetapowe potwierdzenie odbioru, blokuje B-502), W-T46 (lider punktu
  tylko informacyjnie), W-T55 (znacznik świeżości u klienta B2B);
- decyzje z testów: kto zapisuje alerty (B-403, logistyka) i kto je czyta (B-101), które kolumny
  dostawy zmienia odbiorca (B-106), komunikat czy przycisk nieaktywny w F-13/K2 (B-340), format numeru
  partii (B-601, pytanie 9);
- wątki „zrobione” bez testu (propozycje kryteriów do kolejnych zleceń): W-T04 (resztki nie dla B2B),
  W-T17 (podgląd mroźni dla produkcji i logistyki), W-T18 (rola magazyn uśpiona), W-T34 (puste kuwety),
  W-T53 (cena w katalogu B2B) oraz części W-T24, W-T36, W-T40.

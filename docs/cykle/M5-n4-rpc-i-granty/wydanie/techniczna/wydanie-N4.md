# Wydanie N4: RPC SECURITY DEFINER z kontrolą wywołującego i granty bez anon (techniczne)

Zlecenie N4, issue #49 (T13), ADR-013, ADR-014, ADR-015. Raport zadania: `docs/07-realizacja/T-49.md`.

## Co zmieniono

Jedna migracja `supabase/migrations/20261205200013_n4_rpc_i_granty.sql`, w kolejności z ADR-015 pkt 1:

| Element | Zmiana | Wymaganie |
|---|---|---|
| (a) 29 polityk z rolą `{public}` (`b2b_allocations` 4, `b2b_order_items` 2, `b2b_orders` 6, `delivery_points` 3, `inventory_moves` 1, `point_employees` 3, `pos_daily_reports` 2, `pos_shortage_reports` 2, `profiles` 4, `user_roles` 2) | `alter policy "…" on public.T to authenticated;` bez USING i WITH CHECK: wyrażenia bez zmian, `anon` nie ma polityk tych tabel | W-20, W-21 (ADR-013 pkt 3) |
| (b) `public.safe_dispatch_move(uuid, uuid, uuid, integer, text, text, text, uuid)` | `create or replace`, `search_path = ''`, nazwy kwalifikowane. Na początku: pusty `auth.uid()` → `Not authenticated` (także `service_role`); prawo `has_role(uid, 'logistics')`, `has_role(uid, 'driver')` albo `is_admin_or_ceo(uid)`, inaczej `NOT_AUTHORIZED:Brak uprawnień`; dopiero potem blokada partii. `created_by = auth.uid()`, `_created_by` pomijany. Komunikat „Insufficient stock”, sygnatura i domyślne wartości bez zmian | W-16 (B-111, B-112, ADR-014 pkt 2) |
| (b) `public.verify_employee_pin(uuid, text)` | `create or replace`, STABLE, `search_path = ''`. Kontrola: (`has_role(uid, 'pos_leader')` i `is_pos_leader_for_location(uid, _location_id)`) albo `is_admin_or_ceo(uid)`; potem `extensions.crypt(_pin, pin_hash)`. Wynik jak dotąd (`employee_id`, `employee_name` albo `NULL`). PIN nie trafia do komunikatów | W-17 (B-115, B-120, ADR-014 pkt 3) |
| (b) `public.get_pos_live_shortages(uuid)` | `create or replace`, `language sql` → `plpgsql`, STABLE, `search_path = ''`, `#variable_conflict use_column`. Ta sama kontrola co PIN, potem `return query` z dotychczasowym zapytaniem bez zmian. Konto bez prawa dostaje odmowę, nie pustą listę | W-18 (B-116, ADR-014 pkt 4) |
| (c) 19 funkcji SECURITY DEFINER w `public` (w tym funkcje ról, `get_b2b_availability`, pięć funkcji triggerów, dwie wersje `submit_pos_inventory_v2`) | `revoke execute … from public, anon;` i `grant execute … to authenticated, service_role;` z pełnymi sygnaturami. `get_b2b_availability`: tylko granty, treść z N2 bez zmian | W-19 (B-117), W-20 (B-118), ADR-013 pkt 1 |

Funkcje SECURITY INVOKER (`to_date_immutable`, `update_updated_at_column`), schemat `private`, frontend
(`src/`), edge functions, seed i istniejące migracje bez zmian. Bez `alter default privileges`.

## Migracja i zgodność wstecz

Migracja nie dodaje tabel, kolumn ani funkcji i nie zmienia sygnatur ani typów wyników funkcji
`public`, nazw, operacji i wyrażeń polityk. Zawęża tylko:

- dostęp `anon` (żaden ekran nie czyta ani nie woła RPC jako `anon`: ekrany logowania, aktywacji i
  oczekiwania na rolę nie czytają tabel ani RPC);
- wywołania trzech RPC przez role, których ekrany ich nie wołają (`/logistics` dla `logistics`,
  `driver`, `admin`, `ceo`; `/pos` dla `pos_leader`, `admin`, `ceo`; „Stan POS” w `/admin` dla
  `admin`, `ceo`).

`authenticated` należy do PUBLIC, więc polityka `to public` działała dla zalogowanych tak samo jak
`to authenticated`. Funkcje triggerów działają dla każdego zapisującego, bo Postgres sprawdza EXECUTE
funkcji triggera przy `create trigger` (właściciel), nie przy odpaleniu. Edge function
`update-b2b-order` woła `is_admin_or_ceo` jako `service_role` (zachowane EXECUTE), fikstury e2e
wołają `get_b2b_availability` jako `service_role`.

Jedyna zmiana widoczna dla `anon` poza nowymi odmowami: `submit_b2b_order` wywołany przez `anon` daje
`42501 permission denied for function` zamiast `P0001 Not authenticated` (brak EXECUTE przed treścią
funkcji), a funkcje triggerów wywołane wprost przez `anon` dają `42501` zamiast `0A000`.

Migracja jest idempotentna (`create or replace`, `alter policy`, `revoke`/`grant`); `supabase db
reset` od zera przechodzi.

Dowody: komórki 9 tożsamości zalogowanych w `supabase/tests/rls_macierz.sql` bez zmian, `katalog.sql`
(sumy md5 polityk i funkcji spoza N2, N3 i N4 takie same przed migracją N4 i po niej; suma wyrażeń 29
polityk N4 równa sumie z `origin/main`), wynik `get_pos_live_shortages` dla punktu Rynek porównany
`results_eq` z wartościami z `origin/main`, job `e2e` wszystkich paneli.

## Granty i kontrola wywołującego

| Tożsamość | Funkcje SECURITY DEFINER w `public` | `safe_dispatch_move` | `verify_employee_pin`, `get_pos_live_shortages` |
|---|---|---|---|
| `anon` (klucz publiczny, żądanie bez nagłówka) | brak EXECUTE: `42501`, przez REST 401 | odmowa | odmowa |
| zalogowany bez roli | EXECUTE; funkcje ról zwracają `false`, `get_b2b_availability` pusty wynik | `NOT_AUTHORIZED` | `NOT_AUTHORIZED` |
| `logistics`, `driver` | EXECUTE | ruch z `created_by` = wywołujący | `NOT_AUTHORIZED` |
| `pos_leader` | EXECUTE | `NOT_AUTHORIZED` | tylko dla punktu, którego jest kierownikiem, i tylko z aktualną rolą |
| `admin`, `ceo` | EXECUTE | ruch | każdy punkt |
| `warehouse`, `production_manager`, `b2b_client` | EXECUTE | `NOT_AUTHORIZED` | `NOT_AUTHORIZED` |
| `service_role` bez użytkownika | EXECUTE | `Not authenticated` | `Not authenticated` |

Rola liczy się według `public.user_roles` w chwili wywołania: konto z odebraną rolą traci dostęp od
razu, nawet gdy nadal jest liderem auta albo kierownikiem punktu. Komunikaty odmowy nie zawierają
parametrów wywołania (PIN, ilości, identyfikatory).

## Testy i wynik CI

- pgTAP (`supabase/tests/`): `rpc_safe_dispatch_move.sql` (B-111, B-112 bez `todo`; 9 tożsamości,
  kierowca z usuniętą rolą, `service_role` bez `sub`, brak nowego ruchu przy każdej odmowie),
  `rpc_pos.sql` (B-115, B-116, B-120 bez `todo`; kierownik innego punktu jako fikstura w transakcji,
  kierownik Rynku z usuniętą rolą, `results_eq` braków Rynku z `origin/main`), `rpc_role.sql` (B-118
  bez `todo`, cztery funkcje ról dla `anon`, 8 ról i konto bez roli), `rpc_b2b.sql` (B-117 bez `todo`,
  wynik dostępności dla `b2b_client`, `admin`, `ceo`, `service_role`), `rpc_triggery.sql` (dwie
  asercje `anon` funkcji triggerów: `42501`), `rls_macierz.sql` (`anon` bez błędu funkcji roli),
  `katalog.sql`.
- Integracja (`tests/integracja/anon.test.ts`): B-205, B-206, B-207, B-213 jako zwykłe testy (401,
  `42501`, pracownik z seeda dla zalogowanego kierownika punktu).
- EXPLAIN przed zmianą i po niej (odczyt stanu w `safe_dispatch_move`, zapytanie braków Rynku), wynik
  lokalny i numery przebiegów CI: raport `docs/07-realizacja/T-49.md`, sekcja „Testy”.

## Advisors

Porównanie `supabase db advisors --local` z ostatnim przebiegiem joba `baza` na kodzie z `main`: raport
`docs/07-realizacja/T-49.md`. Znane ostrzeżenie przyjęte decyzją właściciela 2026-12-05 (bez
eskalacji): `authenticated_security_definer_function_executable`, czyli funkcje SECURITY DEFINER w
`public` wykonywalne przez `authenticated`. To skutek ADR-013: funkcje ról są wołane w politykach z
uprawnieniami zalogowanego, a trzy RPC sprawdzają wywołującego w treści. Lokalny advisors (CLI
2.121.0) tego ostrzeżenia nie zgłasza; na PR #50 nie ma nowych wpisów, ubyło 32
`multiple_permissive_policies` dla ról innych niż `authenticated`. `db lint`: zniknął błąd
`verify_employee_pin` (B-120), doszło zamierzone „unused parameter `_created_by`” w
`safe_dispatch_move`.

## Lista migracji

| Migracja | Co zmienia | Zgodna wstecz | Faza (expand/contract) |
|---|---|---|---|
| `20261205200013_n4_rpc_i_granty.sql` | 29 polityk `to authenticated`, trzy RPC z kontrolą wywołującego i pustym `search_path`, EXECUTE 19 funkcji SECURITY DEFINER bez PUBLIC i `anon`, jawnie dla `authenticated` i `service_role` | tak (zawęża `anon` i wywołania RPC przez role bez tych ekranów; bez zmian tabel, kolumn, sygnatur, nazw i wyrażeń polityk) | nie dotyczy (zmiana uprawnień i funkcji, bez zmian schematu) |

## Uruchomienie lokalne i wdrożenie

Uruchomienie bez zmian: `README.md`, „Uruchomienie” (`shctl db reset --projekt lodovato` stosuje nową
migrację po migracji N3, `shctl db test --projekt lodovato` uruchamia pgTAP). Wdrożenia w N4 nie ma;
produkcję wdraża wyłącznie właściciel przez `scripts/deploy-prod.sh`, przy zleceniu nowej bazy
produkcyjnej.

## Rollback

- Przed zastosowaniem migracji w jakiejkolwiek bazie: revert PR.
- Po zastosowaniu: nowa migracja odwracająca z `grant execute … to public, anon` dla 19 funkcji,
  `alter policy … to public` dla 29 polityk i poprzednią treścią trzech funkcji
  (`safe_dispatch_move` z `20260421153531`, `verify_employee_pin` z `20260209230713`,
  `get_pos_live_shortages` z `20260423113438`: `search_path = public`, bez kontroli wywołującego,
  `language sql` dla braków). Tej migracji nie edytuje się po scaleniu. Testy wracają do oznaczeń
  oczekiwanej porażki (`todo` B-111, B-112, B-115..B-118, B-120; `test.fails` B-205..B-207, B-213).

## Gdzie migracja działa

Tylko baza lokalna (`shctl db`) i CI. Migracja nie jest stosowana w bazie w chmurze (ADR-015, decyzja
właściciela z 2026-12-05): stara baza w chmurze zostaje z lukami N4, w tym z anonimowym załadunkiem,
do zlecenia nowej bazy produkcyjnej. Tam `verify_employee_pin` nadal kończy się błędem `crypt`.

## Ryzyko synchronizacji Lovable

Migracja trafi do projektu Lovable przez synchronizację GitHuba. Jeśli Lovable zaproponuje jej
zastosowanie w bazie, właściciel nie zatwierdza tego bez osobnej decyzji (ADR-015 pkt 5). Funkcje
dodane później przez Lovable dostaną domyślne EXECUTE dla PUBLIC i `anon`; wykryje je `katalog.sql`
(czerwone CI).

## Przekazanie do eksploatacji

- Właściciel: decyzja o zastosowaniu migracji tylko przy nowej bazie produkcyjnej; zgoda na kolejne
  zlecenia (N5..N11).
- Orkiestrator: testy N4 w jobach `baza` i `integracja` są regresją grantów i kontroli wywołującego;
  nowa funkcja w `public` z EXECUTE dla `anon` czerwieni `katalog.sql`.
- Nowa baza produkcyjna: migracje z repo w kolejności, w tym N2, N3 i N4.
- Poza N4: limit prób PIN-u i wejście do panelu sprzedaży (F-24), warunek aktualnej roli w
  `submit_pos_inventory*` i politykach `point_employees`, `delivery_points`, typy ruchów i lokalizacje
  w `safe_dispatch_move` oraz transakcja całego załadunku (N7), zawężenie dostępności B2B i B-114
  (N10).
- Znane: test e2e `F-15/K3` bywa niestabilny (backlog), niezwiązany z N4.

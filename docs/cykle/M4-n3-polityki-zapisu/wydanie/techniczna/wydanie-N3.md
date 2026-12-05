# Wydanie N3: polityki zapisu ról i blokada stanu przy równoległych wydaniach (techniczne)

Zlecenie N3, issue #43 (T12), ADR-010, ADR-011, ADR-012. Raport zadania: `docs/07-realizacja/T-43.md`.

## Co zmieniono

Jedna migracja `supabase/migrations/20261205175255_n3_polityki_zapisu.sql`:

| Element | Zmiana | Wymaganie |
|---|---|---|
| `public.check_negative_stock()` (trigger `block_negative_stock`, AFTER INSERT OR UPDATE na `inventory_moves`) | `create or replace`: SECURITY DEFINER, `search_path = ''`, nazwy kwalifikowane; przed liczeniem stanu `pg_advisory_xact_lock(hashtextextended('inventory_moves:' partia ':' lokalizacja, 0))`. Komunikat, warunek `from_location is not null`, sygnatura, trigger i granty bez zmian | W-10 (B-119, B-609), ADR-011 |
| `inventory_moves`, polityka „Operational roles can insert moves” | `alter policy … with check`: ta sama lista ról bez `b2b_client`, wywołania `(select public.has_role((select auth.uid()), '…'))` | W-09 (B-102) |
| `b2b_order_items`, polityka „Clients create order items” | `drop policy`; INSERT wprost tylko zarząd („Admins manage order items”), `submit_b2b_order` i `update-b2b-order` bez zmian | W-11 (B-103, B-104) |
| `b2b_reservations`, polityka „Clients create reservations” | `drop policy`; rezerwacje tworzy `submit_b2b_order` i zarząd z logistyką | W-12/K3 |
| `private.straz_rezerwacji_klienta()` + trigger `straz_rezerwacji_klienta` (BEFORE UPDATE na `b2b_reservations`) | Nowe. SECURITY INVOKER, `search_path = ''`. Tylko gdy `current_user = 'authenticated'` i wołający nie jest `admin`, `ceo`, `logistics`: odmowa 42501 dla zmiany kolumny innej niż `is_active` i dla `is_active` false → true | W-12 (B-105) |
| `private.straz_odbiorcy_dostawy()` + trigger `straz_odbiorcy_dostawy` (BEFORE UPDATE na `delivery_points`) | Nowe. SECURITY INVOKER, `search_path = ''`. Tylko gdy `current_user = 'authenticated'`, wołający nie jest kierowcą tej dostawy ani `admin`/`ceo`: zmienić wolno tylko `recipient_confirmed` i `recipient_confirmed_at`, inna kolumna: 42501 | W-13 (B-106) |
| `pos_daily_reports` „POS leader manages own reports”, `pos_shortage_reports` „POS leader manages shortage reports” | `alter policy … with check`: `reported_by = uid` i (rola `pos_leader` oraz `is_pos_leader_for_location(uid, location_id)` albo `is_admin_or_ceo`). USING bez zmian | W-14 (B-109) |

Funkcje strażników: `revoke all … from public, anon`, `grant execute … to authenticated`. Frontend
(`src/`), edge functions, seed, istniejące migracje i `is_pos_leader_for_location` bez zmian.

## Migracja i zgodność wstecz

Migracja nie dodaje tabel ani kolumn i nie zmienia sygnatur funkcji `public` ani nazw zostających
polityk; zawęża tylko zapisy, których ekrany nie wykonują. Strażnicy działają wyłącznie dla zapisu
wprost z API (`current_user = 'authenticated'`): trigger zwalniający rezerwacje i RPC SECURITY DEFINER
działają jako właściciel funkcji, edge functions jako `service_role`, więc przebiegi systemowe działają
jak dziś. Zapis wiersza bez zmian (`set name = name`, krok 2 anulowania na rezerwacjach zwolnionych już
przez trigger) przechodzi. Ponowne `supabase db reset` przechodzi (`create or replace`, `if exists`).

Dowody: komórki ról zachowujących dostęp w `supabase/tests/rls_macierz.sql` bez zmian, `katalog.sql`
(sumy md5 polityk i funkcji spoza N2 i N3 takie same przed migracją N3 i po niej), job `e2e`
wszystkich paneli.

## Strażnicy i blokada wydań

- Strażnicy porównują cały wiersz (`to_jsonb(NEW) - klucze` z `to_jsonb(OLD) - klucze`), więc kolumna
  dodana w przyszłości do `delivery_points` albo `b2b_reservations` jest dla odbiorcy i klienta
  automatycznie zablokowana. Nowy przypadek użycia (np. odbiorca zmienia nową kolumnę) wymaga zmiany
  strażnika w nowej migracji.
- Blokada wydań: druga transakcja wydająca tę samą partię z tej samej lokalizacji czeka na koniec
  pierwszej, a potem liczy stan z nowym snapshotem. Inne partie i lokalizacje nie czekają. Transakcja z
  kilkoma wydaniami różnych partii w różnej kolejności może trafić na zakleszczenie, które Postgres
  przerywa błędem jednej transakcji (dziś wydania są pojedyncze; operacje wieloetapowe porządkuje N7).

## Testy i wynik CI

- pgTAP (`supabase/tests/`): `rls_luki.sql` (B-102..B-106, B-109 bez `todo`, nowe asercje B-105, B-106,
  B-109), `rls_macierz.sql` (tabela luk pusta), `rls_wlasnosc.sql` (INSERT rezerwacji klienta „nie”,
  W-12), `rpc_triggery.sql` (B-119 bez `todo`: 7 ról, zerowa widoczność ruchów, katalog), `katalog.sql`.
- Integracja (`tests/integracja/`): nowy `wydania-wspolbieznosc-B-609.test.ts` (dwie sesje magazynu,
  5 powtórzeń, zwykły test) i fikstura `fikstury/partie.ts`.
- Wynik lokalny i numery przebiegów CI: raport `docs/07-realizacja/T-43.md`, sekcja „Testy”.

## Advisors

Porównanie `supabase db advisors --local` z ostatnim przebiegiem joba `baza` na `main`: raport
`docs/07-realizacja/T-43.md`. Znane ostrzeżenie przyjęte decyzją właściciela 2026-12-05:
`check_negative_stock` jest SECURITY DEFINER w `public` i wykonywalna przez `anon`/`authenticated`
(granty bez zmian, bo funkcji triggera nie da się wywołać wprost: „trigger functions can only be called
as triggers”, W-10/K2).

## Lista migracji

| Migracja | Co zmienia | Zgodna wstecz | Faza (expand/contract) |
|---|---|---|---|
| `20261205175255_n3_polityki_zapisu.sql` | `check_negative_stock` (SECURITY DEFINER, blokada), WITH CHECK 3 polityk, `drop` 2 polityk INSERT klienta, 2 funkcje strażników w `private` i 2 triggery | tak (zawęża zapisy nieużywane przez ekrany, bez zmian tabel, kolumn, sygnatur i nazw zostających polityk) | nie dotyczy (jednoetapowa zmiana uprawnień i funkcji, bez zmian schematu) |

## Uruchomienie lokalne i wdrożenie

Uruchomienie bez zmian: `README.md`, „Uruchomienie” (`shctl db reset` stosuje nową migrację po
migracji N2). Wdrożenia w N3 nie ma; produkcję wdraża wyłącznie właściciel przez
`scripts/deploy-prod.sh`, przy zleceniu nowej bazy produkcyjnej.

## Rollback

- Przed zastosowaniem migracji w jakiejkolwiek bazie: revert PR.
- Po zastosowaniu: nowa migracja odwracająca z poprzednią treścią funkcji `check_negative_stock`
  (`20260414220306`: INVOKER, bez `search_path` i blokady), poprzednim WITH CHECK „Operational roles can
  insert moves” (z `b2b_client`, `20260415134151`), odtworzonymi politykami „Clients create order items”
  i „Clients create reservations”, politykami raportów punktu bez WITH CHECK oraz `drop trigger` i
  `drop function` obu strażników. Tej migracji nie edytuje się po scaleniu. Testy wracają do oznaczeń
  oczekiwanej porażki (`todo` B-1NN, `test.fails` B-609).

## Gdzie migracja działa

Tylko baza lokalna (`shctl db`) i CI. Migracja nie jest stosowana w bazie w chmurze (ADR-012, decyzja
właściciela z 2026-12-05): stara baza w chmurze zostaje z lukami N3 do zlecenia nowej bazy
produkcyjnej.

## Ryzyko synchronizacji Lovable

Migracja trafi do projektu Lovable przez synchronizację GitHuba. Jeśli Lovable zaproponuje jej
zastosowanie w bazie, właściciel nie zatwierdza tego bez osobnej decyzji (ADR-012 pkt 5).

## Przekazanie do eksploatacji

- Właściciel: decyzja o zastosowaniu migracji tylko przy nowej bazie produkcyjnej; zgoda na kolejne
  zlecenia (N4..N7).
- Orkiestrator: testy N3 w jobach `baza` i `integracja` są regresją polityk zapisu i blokady stanu.
- Nowa baza produkcyjna: migracje z repo w kolejności, w tym N2 i N3.
- Znane: test e2e `F-15/K3` bywa niestabilny (backlog), niezwiązany z N3.

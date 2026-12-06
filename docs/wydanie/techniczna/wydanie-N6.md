# Wydanie N6: dostawy i potwierdzanie odbioru (techniczne)

Zlecenie N6, issue #61 (T15), ADR-019, ADR-020, ADR-021. Karty W-28..W-33. Raport zadania:
`docs/07-realizacja/T-61.md`.

## Co zmieniono

Jedna migracja `supabase/migrations/20261206095804_n6_dostawy.sql`, w kolejności z ADR-021 pkt 1:

| Element | Zmiana | Wymaganie |
|---|---|---|
| (a) CHECK `delivery_points_status_check` | `drop constraint if exists` + `add constraint`: `status in ('pending','delivered','partial','failed')` (wcześniej `pending`, `delivered`); istniejące wiersze go spełniają | W-28/K1–K3 (B-405, ADR-019 pkt 1) |
| (b) `private.straz_potwierdzenia_odbioru()` i trigger `straz_potwierdzenia_odbioru` | `plpgsql`, SECURITY INVOKER, `search_path = ''`, BEFORE UPDATE na `delivery_points`. Sesja spoza `authenticated` i zarząd: bez zmian; kierowca punktu (`driver_id = auth.uid()`, także logistyk): `recipient_confirmed` i `recipient_confirmed_at` zostają jak przed zapisem, bez błędu; pozostali: `true → false` → `42501`, ten sam stan → pierwsza data zostaje | W-29/K1–K5 (B-502, ADR-019 pkt 2) |
| (c) `private.zamowienia_odbiorcy(_rodzaj text)` | `language sql stable security definer`, `search_path = ''`. Zwraca `order_id` zleceń `pos`/`b2b` z punktem trasy `delivered`/`partial` do lokalizacji, której liderem jest `auth.uid()` (`pos` dla `'pos'`, `b2b`/`b2b_virtual` dla `'b2b'`); inna wartość: pusty zbiór. EXECUTE tylko `authenticated` | W-30 R1, R2 (ADR-020 pkt 1) |
| Indeks `idx_delivery_points_location_id` | `create index if not exists` na `delivery_points (location_id)`: treść funkcji (c) czyta punkty trasy lokalizacji odbiorcy bez pełnego skanu (plany EXPLAIN w raporcie T-61) | sh-kat-baza pkt 7–8 (ADR-016 pkt 6) |
| (d) `pos_requests`: „POS leaders close delivered requests (N6)” UPDATE | rola `pos_leader`, kierownik lokalizacji, `id in (select private.zamowienia_odbiorcy('pos'))`; USING = WITH CHECK | W-30/K1 (B-503, ADR-020 pkt 2) |
| (d) `b2b_orders`: „B2B clients close delivered orders (N6)” UPDATE | rola `b2b_client`, `client_id = auth.uid()`, `id in (select private.zamowienia_odbiorcy('b2b'))`; USING = WITH CHECK | W-30/K2 (B-505) |
| (e) `private.straz_zapotrzebowan_punktu()` i trigger `straz_zapotrzebowan_punktu` | `plpgsql`, SECURITY INVOKER, `search_path = ''`, BEFORE UPDATE na `pos_requests`. Zarząd i `logistics` jak dziś; pozostali: zmiana kolumny innej niż `status` → `42501`; ten sam stan → przepuszcza; `pos_leader` tylko `in_route → delivered` powiązanego zapotrzebowania; inaczej `42501` | W-30/K3, K5 (ADR-020 pkt 3) |
| (f) `private.straz_zamowien_b2b()` (`create or replace`) | treść z N5 z jednym przejściem klienta: własne zamówienie `in_route → delivered` powiązane z dostawą `delivered`/`partial` do jego punktu; trigger N5 bez zmian | W-30/K2, K4 (ADR-020 pkt 4) |

Ekran (ADR-021 pkt 2), wyłącznie cztery pliki, bez nowych obiektów bazy, tekstów i wyglądu:

| Plik (funkcja) | Zmiana | Wymaganie |
|---|---|---|
| `src/hooks/useDeliveries.ts` (`useConfirmDelivery`) | zapis punktu bez `recipient_confirmed` i `recipient_confirmed_at`; `error` sprawdzany przy odczycie `delivery_points`/`transfer_orders` i zapisie `b2b_orders`/`pos_requests`; `onSettled` zamiast `onSuccess` | W-29, W-32 |
| `src/hooks/useLogistics.ts` (`useConfirmLogisticsDelivery`) | jak wyżej; stany i ruchy bez zmian | W-28, W-29, W-32 |
| `src/hooks/useIncomingDeliveries.ts` (`useIncomingDeliveries`, `useConfirmReceipt`) | lista z `status in ('delivered','partial')`; każdy odczyt i zapis z kontrolą `error`; ścieżka zapasowa bez `order_id` usunięta; `onSettled` | W-29 R2, W-30 Z2, W-32 |
| `src/pages/B2BDashboard.tsx` (`useB2BLocation`) | `type in ('b2b','b2b_virtual')`, `order('created_at')`, `limit(1)` | W-31 |

Istniejące polityki (nazwy, USING, WITH CHECK), funkcje `public`, strażnik N3, seed, edge functions,
typy Supabase (`src/integrations/supabase/types.ts`) i istniejące migracje bez zmian.

## Migracja i zgodność wstecz

Migracja nie dodaje tabel ani kolumn i nie zmienia istniejących polityk ani funkcji `public`. Poszerza
CHECK (expand), dodaje polityki, funkcje w `private` i triggery, a w strażniku N5 dodaje jedno
przejście. Faza: nie dotyczy (CHECK poszerzony, nowe polityki, funkcje w private i triggery, bez nowych
tabel i kolumn).

- Stara wersja ekranu kierowcy wysyła `recipient_confirmed = true` z datą: strażnik pomija te dwie
  kolumny bez błędu, a stan, data dostawy i podpis zapisują się (O-3).
- Zarząd zapisuje i cofa potwierdzenie jak dziś. Logistyka, magazyn, kierowca i `service_role` zmieniają
  zapotrzebowania i zamówienia jak po N5.
- Sesje spoza `authenticated` (edge function `update-b2b-order`, RPC SECURITY DEFINER, fikstury, seed)
  omijają nowych strażników (`current_user <> 'authenticated'`).
- Przypadek z rejestru 2026-12-06 (ADR-020 pkt 5): klient zapisujący `delivered` albo zmieniający uwagi
  złożonego (`submitted`) zamówienia dostaje `42501` strażnika (wiersz widoczny przez „Clients update
  submitted orders”), nie 0 wierszy.

Migracja jest idempotentna (`if exists`, `create or replace`); `supabase db reset` od zera przechodzi.

## Macierz zgodności (ADR-021 pkt 3)

| | Stara baza (chmura, bez N2–N6) | Nowa baza (repo, z N6) |
|---|---|---|
| **Stary ekran** | stan dzisiejszy (B-405, B-502–B-505, B-614) | „Częściowa”/„Nie dostarczono” zapisują się; potwierdzenie kierowcy pominięte bez błędu, dostawa czeka na odbiorcę (lista pokazuje tylko pełne); kierownik domyka zapotrzebowanie; klient nadal nie widzi „Dostaw” (B-504) |
| **Nowy ekran** | lista odbiorcy się zapełnia (kierowca nie potwierdza); klient widzi „Dostawy” i potwierdza odbiór; „Częściowa” nadal błąd (CHECK); domknięcie zamówienia 0 wierszy bez błędu; błędy zapisu widoczne | pełny przebieg N6 (W-28–W-32) |

Dowody: komórka „stary ekran × nowa baza” w `rls_dostawy_odbior.sql` (zapis kierowcy z
`recipient_confirmed = true`, O-3); komórka „nowy ekran × stara baza”: test jednostkowy „0 wierszy bez
błędu → sukces” (`tests/jednostkowe/dostawy-bledy-zapisu.test.ts`) i brak nowych obiektów bazy w
`git diff origin/main -- src/`.

## Uprawnienia po zmianie

| Tożsamość | Potwierdzenie odbioru (`delivery_points`) | `pos_requests` zmiana | `b2b_orders` zmiana |
|---|---|---|---|
| `anon`, konto bez roli | nie | nie | nie |
| `driver`, `logistics` jako kierowca punktu | zapis stanu, daty i podpisu; potwierdzenie pominięte | `driver`: nie; `logistics`: jak dziś | jak po N5 |
| `pos_leader` (kierownik punktu) | tylko `false → true` dostawy do swojego punktu; bez cofania | tylko `in_route → delivered` zapotrzebowania powiązanego z dostawą `delivered`/`partial` | nie |
| `b2b_client` | tylko `false → true` dostawy do swojego punktu (`b2b`/`b2b_virtual`); bez cofania | nie | `in_route → delivered` własnego zamówienia powiązanego z dostawą; anulowanie złożonego jak po N5 |
| `warehouse` | bez polityki (jak dziś); jako lider punktu bez cofania | nie | jak dziś |
| `admin`, `ceo`, `service_role` | jak dziś (zarząd cofa) | jak dziś | jak dziś |

Rola liczy się według `public.user_roles` w chwili zapytania. Komunikaty strażników N6 bez
identyfikatorów i danych osobowych: „Brak uprawnień do cofnięcia potwierdzenia odbioru”, „Brak
uprawnień do zmiany zapotrzebowania (dozwolona tylko zmiana stanu)”, „Brak uprawnień do tej zmiany
stanu zapotrzebowania”.

## Testy i wynik CI

- pgTAP (`supabase/tests/`): nowy `rls_dostawy_odbior.sql` (W-28/K3, W-29/K3–K5, W-30/K1–K5; nazwy z
  B-405, B-502, B-503, B-505 albo W-NN; odmowy `^blad:42501:`/`^blad:23514:`, „wiersz bez zmian”
  osobnym odczytem, rola usunięta w transakcji testu, lista odbiorcy po zapisie kierowcy odczytana jako
  odbiorca); `rls_macierz.sql` (sondy UPDATE `pos_requests` i `b2b_orders` na powiązanym wierszu,
  komórka `pos_requests` × `pos_leader`: „tak”); `katalog.sql` (obiekty N6, reszta bez zmian).
- Vitest: `tests/jednostkowe/dostawy-bledy-zapisu.test.ts` (B-614, B-502, W-29 R2, W-30 Z2).
- e2e: bez `test.fail()` dla B-405 (F-17/K2, K3), B-502, B-503, B-504, B-505 (F-23); test „F-23/K1” stanu
  faktycznego zastąpiony nowym przebiegiem; nowe testy W-30 Z2 (dwie dostawy, punkt i klient) i W-31/K2.
- Sondy macierzy na bazie bez N6, sumy katalogu, czerwone testy przed zmianą i numery przebiegów CI:
  raport `docs/07-realizacja/T-61.md`, sekcja „Testy”.

## Advisors

Porównanie `supabase db advisors` z ostatnim przebiegiem joba `baza` na kodzie z `main`: raport
`docs/07-realizacja/T-61.md`. Przewidziane w planie: nowy wpis `multiple_permissive_policies` dla UPDATE
`pos_requests` (polityka N6 obok „Admin/CEO/Logistics can update requests”), zmieniony opis wpisu
UPDATE `b2b_orders` (lista polityk), możliwy wpis o funkcji SECURITY DEFINER
`private.zamowienia_odbiorcy` (schemat `private` nie jest wystawiony przez API, EXECUTE tylko
`authenticated`). Każdy inny nowy wpis to błąd.

Wynik na PR #62 (run 47637979738 wobec 47585079738): 138 → 139 wpisów, nowy jest dokładnie wpis UPDATE
`pos_requests`, opis wpisu UPDATE `b2b_orders` zmieniony jak wyżej, wpisu o `zamowienia_odbiorcy` brak.
`db lint` bez nowych wpisów.

## Lista migracji

| Migracja | Co zmienia | Zgodna wstecz | Faza (expand/contract) |
|---|---|---|---|
| `20261206095804_n6_dostawy.sql` | CHECK stanów punktu trasy (4 stany), 2 polityki N6 (`{authenticated}`), `private.zamowienia_odbiorcy(text)`, indeks `idx_delivery_points_location_id`, `private.straz_potwierdzenia_odbioru()` i `private.straz_zapotrzebowan_punktu()` z triggerami BEFORE UPDATE, przejście klienta w `private.straz_zamowien_b2b()` | tak (macierz zgodności wyżej) | nie dotyczy (CHECK poszerzony, nowe polityki, funkcje w private i triggery, bez nowych tabel i kolumn) |

## Uruchomienie lokalne i wdrożenie

Uruchomienie bez zmian: `README.md`, „Uruchomienie” (`shctl db reset --projekt lodovato` stosuje nową
migrację po migracji N5, `shctl db test --projekt lodovato` uruchamia pgTAP). Wdrożenia w N6 nie ma;
produkcję wdraża wyłącznie właściciel przez `scripts/deploy-prod.sh`, przy zleceniu nowej bazy
produkcyjnej.

## Rollback

- Przed zastosowaniem migracji w jakiejkolwiek bazie: revert PR.
- Po zastosowaniu: nowa migracja odwracająca (treść w komentarzu nagłówka migracji N6): `drop trigger
  if exists` dla `straz_zapotrzebowan_punktu` i `straz_potwierdzenia_odbioru`, `drop policy if exists`
  dla dwóch polityk „(N6)”, treść `private.straz_zamowien_b2b()` z migracji
  `20261205232732_n5_logistyka_b2b.sql` (`create or replace`), potem `drop function if exists` dla
  trzech funkcji N6; indeks `idx_delivery_points_location_id` może zostać (nie zmienia zachowania). CHECK wraca do `('pending','delivered')` dopiero po decyzji właściciela o wierszach
  `partial` i `failed`. Tej migracji nie edytuje się po scaleniu. Ekran: revert czterech plików `src/`
  (stary ekran działa na nowej bazie). Testy wracają do oznaczeń `test.fail()` B-405, B-502–B-505.

## Gdzie migracja działa

Tylko baza lokalna (`shctl db`) i CI (ADR-021 pkt 6). Migracja nie jest stosowana w bazie w chmurze, a
agenci nie publikują w Lovable: stara baza w chmurze zostaje z błędami B-405, B-502, B-503, B-505 do
zlecenia nowej bazy produkcyjnej.

## Ryzyko synchronizacji Lovable

Zmiany trafią do projektu Lovable przez synchronizację GitHuba. Jeśli Lovable zaproponuje zastosowanie
migracji w bazie, właściciel nie zatwierdza tego bez osobnej decyzji. Publikacja nowego ekranu na starej
bazie jest bezpieczna (macierz zgodności): kierowca przestaje potwierdzać za odbiorcę, a domknięcia
zamówień dają 0 wierszy bez błędu jak dziś. Zmiana ekranu w Lovable, która zapisze w `pos_requests`
inne pole niż stan z konta kierownika punktu, dostanie odmowę strażnika (`42501`).

## Znany stan

- B-614 zostaje częściowo otwarty: błąd jest widoczny, ale kroki przed nim (stan punktu, ruchy,
  potwierdzenie) zostają zapisane; transakcja całej dostawy wymaga funkcji bazy (N7).
- Stary ekran na nowej bazie: lista odbiorcy pokazuje tylko dostawy pełne, a klient nadal nie widzi
  „Dostaw” (B-504) do publikacji nowego ekranu.
- Dostawa bez `order_id` (dane sprzed BUG-026) nie domyka żadnego zapotrzebowania ani zamówienia;
  zarząd i logistyka domykają je ręcznie jak dotąd.

## Przekazanie do eksploatacji

- Właściciel: decyzja o zastosowaniu migracji tylko przy nowej bazie produkcyjnej; nie zatwierdza
  migracji proponowanej przez Lovable; publikacja nowego ekranu w Lovable tylko po swojej decyzji.
- Orkiestrator: `rls_dostawy_odbior.sql`, `rls_macierz.sql` i `katalog.sql` w jobie `baza` są regresją
  potwierdzania odbioru; e2e F-17, F-23 bez oznaczeń N6.
- Nowa baza produkcyjna: migracje z repo w kolejności, w tym N2–N6.
- Poza N6: transakcja całej dostawy i reszta B-614 (N7), pozostałe zlecenia N7–N11.

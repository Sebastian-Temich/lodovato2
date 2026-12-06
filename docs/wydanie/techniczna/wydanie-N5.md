# Wydanie N5: logistyka a zamówienia B2B, polityki N5 i strażnik zamówień (techniczne)

Zlecenie N5, issue #55 (T14), ADR-016, ADR-017, ADR-018. Karty W-22..W-27. Raport zadania:
`docs/07-realizacja/T-55.md`.

## Co zmieniono

Jedna migracja `supabase/migrations/20261205232732_n5_logistyka_b2b.sql`, w kolejności z ADR-018 pkt 1:

| Element | Zmiana | Wymaganie |
|---|---|---|
| (a) `private.zamowienia_kierowcy()` | `language sql stable security definer`, `search_path = ''`. Zwraca `order_id` zleceń `b2b` z punktem trasy, którego kierowcą jest `auth.uid()`. EXECUTE tylko `authenticated` (bez PUBLIC i `anon`) | W-23/K4 (ADR-016 pkt 2) |
| (b) `b2b_orders`: „Logistics view orders (N5)” SELECT, „Logistics update order status (N5)” UPDATE | rola `logistics` (`(select public.has_role((select auth.uid()), 'logistics'))`) | W-22/K1, W-23/K1 (B-402, B-406) |
| (b) `b2b_order_items`: „Logistics view order items (N5)” SELECT | rola `logistics` | W-22/K1 (B-402, B-341) |
| (b) `b2b_orders`: „Drivers view route orders (N5)” SELECT, „Drivers update route orders (N5)” UPDATE | rola `driver` i `id in (select private.zamowienia_kierowcy())` | W-22/K3, W-23/K4 |
| (b) `transfer_orders`: „Logistics create transfers (N5)” INSERT | rola `logistics`, `created_by = auth.uid()`, `recipient_type in ('b2b', 'pos')` | W-24/K1 (B-404) |
| (b) `transfer_order_items`: „Logistics create transfer items (N5)” INSERT | rola `logistics`, zlecenie z `created_by = auth.uid()` | W-24/K3 |
| (b) `delivery_points`: „Logistics create deliveries (N5)” INSERT | rola `logistics`, zlecenie z `created_by = auth.uid()`, `driver_id` z rolą `driver` albo `logistics` | W-24/K2 |
| (b) `delivery_items`: „Logistics create delivery items (N5)” INSERT | rola `logistics`, punkt w zleceniu z `created_by = auth.uid()` | W-24/K3 |
| (b) `delivery_points`: „Logistics view deliveries (N5)” SELECT | rola `logistics` (wszystkie punkty tras, jak magazyn) | W-24/K2 (karta W-24 R5) |
| (b) `alerts`: „Logistics create warning alerts (N5)” INSERT | rola `logistics`, `type = 'warning'`, `is_resolved = false`; bez SELECT, UPDATE, DELETE | W-25/K1–K4 (B-403) |
| (c) `private.straz_zamowien_b2b()` i trigger `straz_zamowien_b2b` | `plpgsql`, SECURITY INVOKER, `search_path = ''`, BEFORE UPDATE na `b2b_orders`. Tylko sesja `authenticated` spoza zarządu i magazynu: zmiana kolumn innych niż `status` i `updated_at` → `42501`; ten sam stan → przepuszcza; logistyka tylko przejścia R2 do przodu; kierowca tylko `in_route → delivered` własnego punktu; klient tylko anuluje własne `pending`/`submitted`; inaczej `42501` | W-23/K1–K5, K9, W-26/K1–K4 (ADR-017) |

Istniejące polityki (nazwy, USING, WITH CHECK), funkcje `public`, frontend (`src/`), edge functions,
seed i istniejące migracje bez zmian. Bez nowych indeksów (plany EXPLAIN w raporcie: warunki ról jako
`InitPlan`, funkcja kierowcy jako jeden `hashed SubPlan`).

## Migracja i zgodność wstecz

Migracja nie dodaje tabel, kolumn ani CHECK i nie zmienia istniejących polityk ani funkcji `public`.
Faza: nie dotyczy (nowe polityki, funkcje w `private` i trigger, bez zmian tabel i kolumn).

- Dodaje uprawnienia, których ekrany logistyki i kierowcy już używają (kolejka „Zamówienia”,
  „Przyjmij”, „Spakowane”, „Załaduj”, „Przypisz do kierowcy”, alert dojrzewania, dostawa z „Auto” i
  „Moja Trasa”).
- Zawęża tylko zapisy wprost, których ekrany nie wykonują: klient B2B tylko anuluje złożone
  zamówienie (wcześniej mógł zmieniać uwagi, termin i stan), logistyka i kierowca zmieniają tylko stan
  do przodu. Wszystkie zapisy `b2b_orders` w `src/` zmieniają wyłącznie `status` (i `updated_at`).
- Sesje `service_role` (edge function `update-b2b-order`, fikstury), `submit_b2b_order`, trigger
  rezerwacji i właściciel bazy omijają strażnika (`current_user <> 'authenticated'`).
- Przegląd triggerów i funkcji: żaden trigger ani funkcja SECURITY INVOKER nie zmienia `b2b_orders` z
  sesji `authenticated` (raport, „Decyzje”), więc strażnik nie blokuje ścieżki systemowej.

Migracja jest idempotentna (`drop … if exists` + `create`, `create or replace`); `supabase db reset`
od zera przechodzi.

## Uprawnienia po zmianie

| Tożsamość | `b2b_orders` odczyt | `b2b_orders` zmiana | Przypisanie trasy (4 tabele) | `alerts` INSERT |
|---|---|---|---|---|
| `anon` | nie | nie | nie | nie |
| konto bez roli, `production_manager`, `pos_leader` | nie | nie | nie | nie |
| `logistics` | wszystkie z pozycjami | tylko stan, przejścia R2 do przodu | tylko we własnym zleceniu, kierowca z rolą | tylko `warning` nierozwiązany |
| `driver` | zamówienia z własnych punktów trasy (bez pozycji) | tylko `in_route → delivered` własnego punktu | nie | nie |
| `b2b_client` | własne | tylko anulowanie własnego złożonego | nie | nie |
| `warehouse` | wszystkie | jak dziś | jak dziś | nie |
| `admin`, `ceo`, `service_role` | wszystkie | jak dziś | jak dziś | jak dziś |

Rola liczy się według `public.user_roles` w chwili zapytania (konto z odebraną rolą traci dostęp od
razu). Komunikaty strażnika bez identyfikatorów i danych osobowych: „Brak uprawnień do zmiany
zamówienia (dozwolona tylko zmiana stanu)” i „Brak uprawnień do tej zmiany stanu zamówienia”.

## Testy i wynik CI

- pgTAP (`supabase/tests/`): nowy `rls_logistyka_b2b.sql` (W-22/K1–K3, W-23/K1–K5 i K9, W-24/K1–K5,
  W-25/K1–K4, W-26/K1–K4; nazwy z B-341, B-402, B-403, B-404, B-406 albo W-NN; odmowy `^blad:42501:`,
  „wiersz bez zmian” osobnym odczytem, rola usunięta w transakcji testu), `rls_macierz.sql` (komórki z
  kart i trzy sondy INSERT), `rls_wlasnosc.sql` (zmiana uwag przez klienta: „nie”, W-26), `katalog.sql`.
- e2e: bez `test.fail()` dla B-341 (F-12/K2), B-402 (F-16/K1, K2, K3), B-403 (F-16/K3), B-404 (F-16/K4) i
  B-406 („F-17/K1 (zamówienie B2B)”). B-405 i pozostałe oznaczenia bez zmian.
- EXPLAIN przed zmianą i po niej, sondy macierzy na bazie bez N5, sumy katalogu i numery przebiegów
  CI: raport `docs/07-realizacja/T-55.md`, sekcja „Testy”.

## Advisors

Porównanie `supabase db advisors` z ostatnim przebiegiem joba `baza` na kodzie z `main`: raport
`docs/07-realizacja/T-55.md`. Przewidziane w planie nowe wpisy `multiple_permissive_policies` (5,
rola `authenticated`): INSERT `alerts`, `transfer_orders`, `transfer_order_items`, `delivery_points`,
`delivery_items` (druga polityka INSERT obok polityki zarządu albo magazynu). Zmienione opisy
istniejących wpisów (lista polityk): SELECT i UPDATE `b2b_orders`, SELECT `b2b_order_items`, SELECT
`delivery_points`. Możliwy wpis o funkcji SECURITY DEFINER `private.zamowienia_kierowcy` (schemat
`private` nie jest wystawiony przez API, EXECUTE tylko `authenticated`). Każdy inny nowy wpis to błąd.

Wynik na PR #56 (run 47583860147 wobec 47563999235): 133 → 138 wpisów, nowe są dokładnie te 5
wpisów INSERT, opisy czterech wpisów zmienione jak wyżej, wpisu o `zamowienia_kierowcy` brak. `db lint`
bez nowych wpisów.

## Lista migracji

| Migracja | Co zmienia | Zgodna wstecz | Faza (expand/contract) |
|---|---|---|---|
| `20261205232732_n5_logistyka_b2b.sql` | 11 polityk N5 (`{authenticated}`), `private.zamowienia_kierowcy()`, `private.straz_zamowien_b2b()` i trigger BEFORE UPDATE na `b2b_orders` | tak (dodaje uprawnienia używane przez ekrany; zawęża tylko zapisy wprost, których ekrany nie wykonują) | nie dotyczy (nowe polityki, funkcje w `private` i trigger, bez zmian tabel i kolumn) |

## Uruchomienie lokalne i wdrożenie

Uruchomienie bez zmian: `README.md`, „Uruchomienie” (`shctl db reset --projekt lodovato` stosuje nową
migrację po migracji N4, `shctl db test --projekt lodovato` uruchamia pgTAP). Wdrożenia w N5 nie ma;
produkcję wdraża wyłącznie właściciel przez `scripts/deploy-prod.sh`, przy zleceniu nowej bazy
produkcyjnej.

## Rollback

- Przed zastosowaniem migracji w jakiejkolwiek bazie: revert PR.
- Po zastosowaniu: nowa migracja odwracająca: `drop trigger if exists straz_zamowien_b2b on
  public.b2b_orders`, `drop function if exists private.straz_zamowien_b2b()`, `drop policy if exists`
  dla 11 polityk „(N5)”, potem `drop function if exists private.zamowienia_kierowcy()` (po politykach
  kierowcy, które jej używają). Istniejących polityk nie trzeba przywracać: N5 ich nie zmienia
  (ADR-017 pkt 2). Tej migracji nie edytuje się po scaleniu. Testy wracają do oznaczeń oczekiwanej
  porażki (`test.fail()` B-341, B-402, B-403, B-404, B-406), `rls_logistyka_b2b.sql` do usunięcia albo
  oznaczeń `todo`.

## Gdzie migracja działa

Tylko baza lokalna (`shctl db`) i CI (ADR-018 pkt 5). Migracja nie jest stosowana w bazie w chmurze:
stara baza w chmurze zostaje z błędami B-341, B-402..B-404, B-406 i z możliwością zmiany zamówienia
przez klienta, do zlecenia nowej bazy produkcyjnej.

## Ryzyko synchronizacji Lovable

Migracja trafi do projektu Lovable przez synchronizację GitHuba. Jeśli Lovable zaproponuje jej
zastosowanie w bazie, właściciel nie zatwierdza tego bez osobnej decyzji. Zmiana ekranu w Lovable,
która zapisze w `b2b_orders` inne pole niż stan z konta logistyki, kierowcy albo klienta, dostanie
odmowę strażnika (`42501`); wykryją to e2e F-16, F-17, F-18, F-26. Nowa polityka dodana przez Lovable
na tych tabelach czerwieni `katalog.sql`.

## Znany stan

- Lista kierowców w oknie „Przypisz do kierowcy” nie jest filtrowana po roli (`useDrivers`). Wybór
  konta bez roli `driver` i `logistics` daje odmowę zapisu punktu trasy już po przeniesieniu towaru na
  auto (zapis ruchu idzie przed punktem, B-613, N7). Seed ma liderów aut tylko z rolą, więc e2e tego nie
  obejmuje; odmowę pokazuje pgTAP W-24/K2. Filtr listy wymaga zmiany ekranu (propozycja do backlogu).
- Logistyka widzi wszystkie punkty tras z adresami odbiorców i podpisami (karta W-24 R5, jak magazyn;
  ADR-016 pkt 5).
- Częściowa i nieudana dostawa w „Auto” nadal kończą się błędem (B-405); potwierdzenie odbioru przez
  odbiorcę (B-505) bez zmian.

## Przekazanie do eksploatacji

- Właściciel: decyzja o zastosowaniu migracji tylko przy nowej bazie produkcyjnej; nie zatwierdza
  migracji proponowanej przez Lovable; zgoda na kolejne zlecenia (N6..N11).
- Orkiestrator: `rls_logistyka_b2b.sql`, `rls_macierz.sql` i `katalog.sql` w jobie `baza` są regresją
  uprawnień logistyki i strażnika; e2e F-12, F-16, F-17 bez oznaczeń N5.
- Nowa baza produkcyjna: migracje z repo w kolejności, w tym N2, N3, N4 i N5.
- Poza N5: filtr listy kierowców i transakcja całego przypisania trasy (N7), statusy `partial` i
  `failed` punktu trasy (B-405), potwierdzanie odbioru (B-505).
- Znane: test e2e `F-15/K3` bywa niestabilny (backlog), niezwiązany z N5.

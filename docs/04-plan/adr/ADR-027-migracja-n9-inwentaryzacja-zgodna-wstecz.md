# ADR-027: Migracja N9 zgodna wstecz, ilość z ekranu i kompletacja od jednej kuwety (N9)

Status: proponowana
Data: 2026-12-06

## Kontekst

- Specyfikacja N9 (rewizja `8d79b80`), karty W-46 i W-47, wymaganie testowe W-48; akceptacja
  właściciela 2026-12-06 (odpowiedzi 1–7) i wpisy intake N9 w `docs/decyzje.md`: ilość pozycji
  zapotrzebowania naprawiana w bazie i w aplikacji (odp. 2), kompletacja od jednej kuwety, produkty
  suche tylko informacyjnie (odp. 3), bez poprawy dawnych zapotrzebowań (odp. 4), pusta inwentaryzacja
  sprawdzana tylko w formularzu (odp. 5), punkt bez lodów bez zmian (odp. 6), dzień polski przy
  zastępowaniu dzisiejszego zapotrzebowania w tej samej migracji (odp. 7). Nowa funkcja liczy ilość
  wyłącznie z `shortage_qty` (Z7); `katalog.sql` wyłącza z sumy definicji tylko sześcioargumentowe
  przeciążenie.
- Obszar **Migracje bazy produkcyjnej** ma w specyfikacji ocenę `tak`. Zasady: `AGENTS.md`
  („Migracje”), ADR-004, ADR-009, ADR-012, ADR-015, ADR-018, ADR-021, ADR-024 (zgodność wstecz,
  istniejących plików migracji się nie zmienia, migracje tylko lokalnie i w CI). Ostatnia migracja:
  `20261206145955_n7_zamowienie_b2b.sql`.
- Kod po N8: `public.submit_pos_inventory_v2(uuid, jsonb, jsonb, jsonb, uuid, integer)` z migracji
  `20260421104304_8df17e89-…sql:69-252`: SECURITY DEFINER, `search_path = public`, nazwy bez schematu,
  ilość pozycji z `s->>'quantity'` (B-121), anulowanie „dzisiejszego” zapotrzebowania przez
  `date_trunc('day', now())` w strefie sesji UTC. Granty z N4
  (`20261205200013_n4_rpc_i_granty.sql:339,359`): bez EXECUTE dla PUBLIC i `anon`, EXECUTE dla
  `authenticated` i `service_role`. Funkcje bazy N4 i N7, które dostały nową treść, mają pusty
  `search_path` i pełne nazwy (ADR-013, ADR-014, ADR-022).
- Ekran: `useSubmitInventory` wysyła `_shortages` bez `quantity`; `POSOrderResolver.tsx` blokuje
  „Załaduj na pojazd” do pełnego pokrycia każdej pozycji, także `dry`, której w oknie nie da się
  wybrać (linie 177–180, 374); `InventoryForm.tsx:294` uznaje formularz za pusty tylko bez smaków i bez
  produktów suchych (B-501). `skompletuj_zapotrzebowanie` (N7) odrzuca puste `_items`.
- W pgTAP cały plik testu to jedna transakcja, więc `now()` jest stałe i nie da się go przestawić;
  `created_at` zapotrzebowań można ustawić wprost.
- Wyjątek od Zasady M1: ADR-005 (zmiany tylko w plikach z „Zakresu autoryzacji” planu N9, zdjęcie
  oznaczeń tylko B-121 i B-501).

## Decyzja

1. **Jedna nowa migracja** `supabase/migrations/<znacznik UTC>_n9_inwentaryzacja.sql` ze znacznikiem
   z chwili utworzenia (`date -u +%Y%m%d%H%M%S`, późniejszym niż `20261206145955`): wyłącznie
   `create or replace function public.submit_pos_inventory_v2(_location_id uuid, _items jsonb,
   _dry_items jsonb, _shortages jsonb, _client_request_id uuid default null, _empty_containers integer
   default 0)` z tą samą sygnaturą, wartościami domyślnymi, typem wyniku (`jsonb`), językiem i
   SECURITY DEFINER. Bez nowych tabel, kolumn, indeksów, polityk i funkcji; wersja pięcioargumentowa i
   `submit_pos_inventory` (v1) bez zmian. `create or replace` zachowuje właściciela i granty N4, więc
   migracja nie ma instrukcji `grant`/`revoke` (dowód: lista grantów w `katalog.sql` bez zmian).
   `src/integrations/supabase/types.ts` bez zmian.
2. **Treść funkcji — tylko trzy zmiany względem poprzedniej**, reszta przebiegu jak dziś (kontrola
   zalogowania i uprawnień kierownika punktu albo zarządu, idempotencja `client_request_id`,
   `DUPLICATE_FLAVOR`, zapis pozycji, produktów suchych, pustych kuwet, ruchy korekt, wyniki braków,
   wynik `jsonb`):
   - ilość pozycji: `coalesce((s->>'shortage_qty')::integer, 0)` przy tym samym filtrze
     `shortage_qty > 0` i tym samym wykryciu `_has_shortages` (Z7, jak wersja pięcioargumentowa);
     pole `quantity` z ekranu jest pomijane;
   - dzień anulowania: zmienna `_dzien date := (now() at time zone 'Europe/Warsaw')::date`, warunek
     `created_at >= (_dzien::timestamp at time zone 'Europe/Warsaw') and created_at < ((_dzien +
     1)::timestamp at time zone 'Europe/Warsaw')` — ta sama reguła dnia co `private.nastepny_numer_partii`
     (ADR-023), granice liczone z północy lokalnej, więc dzień zmiany czasu ma 23 albo 25 godzin, a
     warunek zostaje zakresowy po `created_at`; statusy anulowane jak dziś (`submitted`, `accepted`);
   - **`search_path = ''`** z pełnymi nazwami (`public.pos_inventories`, `public.flavors`,
     `public.is_pos_leader_for_location`, `'correction'::public.inventory_move_type` itd.; `auth.uid()`
     już kwalifikowane). Powód: funkcja SECURITY DEFINER dostaje nową treść, a projekt utwardza każdą
     taką funkcję tym wzorcem (ADR-013, ADR-014, ADR-022); bez tego jedyna przepisana w N9 funkcja
     DEFINER zostałaby wyjątkiem. Brak kwalifikacji nazwy wychodzi w `db lint` (job `baza`) i w pgTAP,
     które przechodzi przez wszystkie gałęzie (pozycje, produkty suche, braki, korekta ruchu).
3. **Ekran (stara baza, odp. 2):** `useSubmitInventory` dodaje do każdej pozycji `_shortages` pole
   `quantity: s.shortage_qty`; pozostałe pola, argumenty i obsługa błędów bez zmian. Stara baza w
   chmurze czyta `quantity`, nowa je pomija (pkt 2), więc wynik jest ten sam.
4. **Okno kompletacji (`POSOrderResolver.tsx`, odp. 3):**
   - braki dzielą się na lody (`classic`, `category`) i produkty suche (`dry`);
   - „Postęp kompletacji” `wybrano/brakuje szt.` sumuje tylko braki lodów;
   - przycisk „Załaduj na pojazd” jest aktywny, gdy suma wybranych kuwet ≥ 1 i nic się nie zapisuje
     (`!isSubmitting`); zgodne z odmową pustych `_items` w `skompletuj_zapotrzebowanie`;
   - odznaka przy braku lodów `wybrano/brakuje` jak dziś, czerwona do pełnego pokrycia;
   - pozycja `dry` bez listy smaków, bez odznaki postępu i bez tekstu „Brak dostępnych smaków w
     mroźni”; zamiast tego **brzmienie informacji**: nazwa produktu suchego (z istniejącego
     `useDryProducts`, `src/hooks/useDryStorage.ts`, bez zmian hooka; gdy nazwy brak — `reference_key`
     jak dziś) i zwykły tekst **„Brakuje N szt. — produkt suchy, poza kompletacją z mroźni”**. To jedyny
     nowy tekst N9.
   Zapis kompletacji (`skompletuj_zapotrzebowanie`, zapis zapasowy ADR-024) bez zmian.
5. **Formularz (`InventoryForm.tsx`, W-47):** warunek pustej inwentaryzacji `order.length === 0`;
   tekst komunikatu i reszta formularza bez zmian. Baza nie odrzuca pustych `_items` (odp. 5).
6. **Test dnia polskiego w pgTAP (W-46/K5)** w `supabase/tests/rpc_pos_inventory.sql`: jako właściciel
   testu (przed `set local role`) wstawiamy dla punktu z seeda dwa zapotrzebowania `submitted` z
   `created_at` liczonym względem północy dnia polskiego w chwili testu:
   `_polnoc := (((now() at time zone 'Europe/Warsaw')::date)::timestamp at time zone 'Europe/Warsaw')`;
   „wczoraj 23:30” = `_polnoc - interval '30 minutes'`, „dziś 00:30” = `_polnoc + interval '30
   minutes'`. Po inwentaryzacji z brakiem jako kierownik punktu: „dziś 00:30” ma `cancelled`,
   „wczoraj 23:30” zostaje `submitted`, a otwarte dzisiejsze zapotrzebowanie punktu jest jedno (nowe).
   Para wierszy rozróżnia starą i nową regułę o każdej godzinie przebiegu CI: w dzień UTC stara reguła
   nie anuluje „dziś 00:30” (jest przed północą UTC), a w oknie 22:00–24:00 UTC stara reguła anuluje
   „wczoraj 23:30” (ten sam dzień UTC). Dodatkowo ta sama asercja w drugim punkcie z `set local
   timezone to 'America/New_York'`, żeby wynik nie zależał od strefy sesji. Bez atrap `now()` i bez
   zmian seeda.
7. **`katalog.sql` (W-48/K8):** test sumy definicji dostaje warunek `and not (p.proname =
   'submit_pos_inventory_v2' and pg_get_function_identity_arguments(p.oid) = '_location_id uuid, _items
   jsonb, _dry_items jsonb, _shortages jsonb, _client_request_id uuid, _empty_containers integer')`
   z komentarzem „N9, ADR-027” i nową wartością sumy, równą sumie policzonej na `origin/main` z tym
   samym warunkiem (obie wartości w raporcie zadania; poprzednia wartość w komentarzu, jak w N7).
   Lista SECURITY DEFINER i `search_path`: zmienia się tylko wiersz tego przeciążenia na
   `{"search_path=\"\""}` z komentarzem „N9, ADR-027 pkt 2”. Bez osobnej sumy md5 nowej treści (zakres
   pliku z odp. 1); treść pilnują testy zachowania w `rpc_pos_inventory.sql`. `rls_macierz.sql` bez
   zmian.
8. **Macierz zgodności** (opisuje ją dokumentacja wydania N9, W-48/K7):

   | Ekran \ Baza | Stara baza (chmura, bez N2–N9) | Nowa baza (lokalna/CI, z N9) |
   |---|---|---|
   | Stary ekran (Lovable przed publikacją) | Jak dziś: ilości 0 (B-121), B-501 otwarte, okno „0/0” i komplet od razu | Ilości z `shortage_qty` (naprawione w bazie), dzień polski; B-501 otwarte; stare okno wymaga pełnego pokrycia także produktów suchych (okres tylko do publikacji ekranu na nowej bazie; ryzyko przyjęte w specyfikacji) |
   | Nowy ekran (N9) | Ilości z przesłanego `quantity` (dowód: test jednostkowy W-46/K4); okno od jednej kuwety, suche informacyjnie; B-501 naprawione; dzień anulowania nadal UTC | Wszystko naprawione (dowody: pgTAP W-46/K1–K3, K5, e2e W-46/K6, K7, W-47/K1) |

9. **Cofnięcie:** nowa migracja (bez edycji scalonej) z poprzednią treścią funkcji skopiowaną z
   `20260421104304_8df17e89-6719-4443-9534-57a35c3dd030.sql:69-252` (`search_path = public`, ilość z
   `quantity`, dzień UTC) oraz przywrócenie wiersza `search_path` i sumy w `katalog.sql`; komentarz
   cofnięcia jest w nagłówku migracji N9. Ekran po cofnięciu bazy działa (wysyła `quantity`, więc
   ilości zostają poprawne jak na starej bazie). Rewert ekranu: rewert PR; dane się nie zmieniają.
10. **Chmura i Lovable:** jak ADR-021 pkt 6 i ADR-024 pkt 9: migracja tylko lokalnie i w CI, bez
    publikacji i edycji w Lovable; propozycji zastosowania migracji w Lovable właściciel nie zatwierdza.

## Rozważane opcje

- **`search_path = public` bez zmian (najmniejszy diff):** odrzucone — przepisana funkcja SECURITY
  DEFINER zostałaby jedyną z niepustą ścieżką wśród funkcji zmienianych w N4–N9; koszt pełnych nazw jest
  mały, a ryzyko pominiętej nazwy pokrywa `db lint` i pgTAP. Do przywrócenia jedną migracją, gdyby
  review uznało zmianę za poza zakresem odpowiedzi 1.
- **Warunek dnia `(created_at at time zone 'Europe/Warsaw')::date = _dzien`:** odrzucone — ten sam
  wynik, ale wyrażenie na kolumnie zamiast zakresu (bez użycia indeksu po `created_at` w przyszłości).
- **Test dnia polskiego z atrapą zegara (`now()` w schemacie testowym albo funkcja „teraz” w
  argumencie):** odrzucone — wymaga zmiany sygnatury albo obiektów poza zakresem; para wierszy wokół
  północy daje dowód o każdej godzinie bez zmian bazy.
- **Tylko ekran albo tylko baza:** odrzucone w specyfikacji (odp. 2).
- **Przycisk aktywny tylko przy pełnym pokryciu braków lodów:** odrzucone odpowiedzią 3 (logistyk
  utknąłby przy braku towaru w mroźni).
- **Ukrycie pozycji `dry` w oknie:** odrzucone — odpowiedź 3 każe je pokazać z ilością.

## Konsekwencje

- Logistyka dostaje ilości na nowej bazie od razu, a na starej od publikacji ekranu; dawne
  zapotrzebowania zostają z zerami (odp. 4).
- Na nowej bazie punkt ma jedno otwarte zapotrzebowanie na dzień polski; na starej bazie do zmiany
  bazy zostaje dzień UTC.
- Okno kompletacji przepuszcza załadunek niepełny (od jednej kuwety); liczba brakujących kuwet zostaje
  widoczna w odznace i w „Postępie kompletacji”.
- `katalog.sql` przestaje pilnować sumą treści sześcioargumentowej funkcji; pilnują jej testy
  zachowania (W-46/K1–K3, K5, K8).
- Dowody: `supabase db reset` od zera i job `baza` (pgTAP, `db lint`, `db advisors` bez nowych
  ostrzeżeń), test jednostkowy ilości z atrapą `rpc`, e2e F-16 i F-21 w chromium i webkit.

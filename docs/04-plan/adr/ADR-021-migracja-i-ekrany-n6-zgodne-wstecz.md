# ADR-021: Jedna migracja N6 zgodna wstecz, niestosowana w chmurze, i zmiany ekranu zgodne ze starą bazą

Status: proponowana
Data: 2026-12-06

## Kontekst

- `AGENTS.md`, ADR-004, ADR-009, ADR-012, ADR-015, ADR-018: migracje zgodne wstecz (expand/contract),
  istniejących plików migracji się nie zmienia. Ostatnia migracja w repo:
  `20261205232732_n5_logistyka_b2b.sql` (N5).
- Obszar ryzyka **Migracje bazy produkcyjnej** ma ocenę „do ustalenia”: migracje i kod z repo trafiają
  do Lovable przez synchronizację GitHuba. Decyzje właściciela: stara baza w chmurze bez zmian, bez
  publikacji w Lovable (2026-12-05); N6 może zmienić cztery pliki ekranu, jeśli działają na starej i
  nowej bazie, bez wołania nowych obiektów bazy (akceptacja specyfikacji N6, pytanie 2). N6 to
  pierwsza zmiana `src/` od M1 (Zasada M1, wyjątek ADR-005).
- Stara baza w chmurze to migracje Lovable do `20260513062910_…` (bez N2–N5): brak strażników, brak
  polityk N5, CHECK punktu trasy `('pending','delivered')`, polityki odbiorców bez ograniczeń kolumn.
- B-614 (W-32): hooki dostawy i odbioru nie sprawdzają `error` zapisu stanu zamówienia i odczytów
  powiązania; ekran pokazuje sukces. Sprawdzanie liczby zmienionych wierszy dawałoby na starej bazie
  fałszywe błędy (RLS: 0 wierszy bez błędu), więc jest poza N6 (pytanie 4).
- `supabase/tests/katalog.sql` (po N5) utrwala listy polityk i funkcji, granty, sumy md5 „reszty” i
  osobne sumy obiektów N2–N5, triggery i funkcje `straz_%` oraz schemat `private`.

## Decyzja

1. **Jedna nowa migracja** `supabase/migrations/<znacznik>_n6_dostawy.sql`, znacznik UTC z chwili
   utworzenia (`date -u`, późniejszy niż `20261205232732`), idempotentna (`if exists`, `create or
   replace`), w kolejności:
   (a) CHECK `delivery_points.status` z czterema stanami (ADR-019 pkt 1);
   (b) `private.straz_potwierdzenia_odbioru()` z grantami i trigger na `delivery_points` (ADR-019
   pkt 2);
   (c) `private.zamowienia_odbiorcy(text)` z grantami (ADR-020 pkt 1);
   (d) dwie polityki N6 (`drop policy if exists` + `create policy`, ADR-020 pkt 2);
   (e) `private.straz_zapotrzebowan_punktu()` z grantami i trigger na `pos_requests` (ADR-020 pkt 3);
   (f) `create or replace private.straz_zamowien_b2b()` z dodatkowym warunkiem klienta (ADR-020
   pkt 4), z komentarzem wskazującym treść N5 do przywrócenia przy cofnięciu.
   Przechodzi `supabase db reset` od zera. Istniejące migracje, seed, sygnatury i treść funkcji
   `public` bez zmian; bez nowych tabel, kolumn i obiektów w `public`, więc
   `src/integrations/supabase/types.ts` się nie zmienia.
2. **Zmiany ekranu bez nowych obiektów bazy** (wyłącznie cztery pliki):
   - `src/hooks/useDeliveries.ts` (`useConfirmDelivery`): bez `recipient_confirmed` i
     `recipient_confirmed_at` w zapisie punktu (W-29); `error` sprawdzany przy odczycie
     `delivery_points`/`transfer_orders` i zapisie `b2b_orders`/`pos_requests` (W-32);
     odświeżenie zapytań także po błędzie (`onSettled` albo równoważne).
   - `src/hooks/useLogistics.ts` (`useConfirmLogisticsDelivery`): jak wyżej; wartości `status`
     (`delivered`, `partial`, `failed`) i ruchy bez zmian (W-28, W-29, W-32).
   - `src/hooks/useIncomingDeliveries.ts`: `useIncomingDeliveries` z filtrem `status in
     ('delivered','partial')` (W-29 R2); `useConfirmReceipt` ze sprawdzaniem `error` każdego zapisu i
     odczytu powiązania (W-32), kolejność zapisów bez zmian. **Ścieżka zapasowa bez `order_id` jest
     usunięta** (W-30 Z2): gdy zlecenie dostawy nie ma `order_id`, hook zapisuje tylko potwierdzenie
     odbioru i nie zmienia żadnego zapotrzebowania ani zamówienia. Zgadywanie „najnowsze `in_route`
     punktu albo klienta” mogłoby trafić w zapotrzebowanie lub zamówienie powiązane z inną dostawą
     `delivered`/`partial`, które `zamowienia_odbiorcy` (ADR-020) dopuszcza, i domknąć je bez związku z
     potwierdzaną dostawą. Na starej bazie zmiana niczego nie psuje (zapis zapasowy i tak dawał 0
     wierszy). Dowód: test regresji z dwiema dostawami do tej samej lokalizacji: potwierdzana bez
     `order_id` i druga z `order_id` powiązanym z nadal otwartym (`in_route`) zapotrzebowaniem, osobno
     zamówieniem B2B; po „Potwierdź odbiór” pierwszej dostawy otwarte zapotrzebowanie i zamówienie
     zostają `in_route` (test jednostkowy hooka z atrapą klienta Supabase: brak wywołań UPDATE
     `pos_requests`/`b2b_orders`; oraz e2e albo test integracyjny na lokalnej bazie z sesją odbiorcy).
   - `src/pages/B2BDashboard.tsx` (`useB2BLocation`): typ `in ('b2b','b2b_virtual')`, wynik
     deterministyczny przy kilku punktach (`order('created_at')`, `limit(1)`), bez zmian wyglądu i
     tekstów (W-31).
   Ekrany używają istniejących komunikatów błędu (`onError`); żadnych nowych tekstów, tras ani
   komponentów. Zmiany zgodne z `pnpm lint:prog` (bez nowych błędów eslint w zmienianych plikach) i
   `pnpm typecheck`.
3. **Macierz zgodności** (dowód w raporcie zadania i w dokumentacji wydania):

   | | Stara baza (chmura, bez N2–N6) | Nowa baza (repo, z N6) |
   |---|---|---|
   | **Stary ekran** | stan dzisiejszy (B-405, B-502–B-505, B-614) | „Częściowa”/„Nie dostarczono” zapisują się; potwierdzenie kierowcy pominięte bez błędu, dostawa czeka na odbiorcę (lista pokazuje tylko pełne); kierownik domyka zapotrzebowanie; klient nadal nie widzi „Dostaw” (B-504) |
   | **Nowy ekran** | lista odbiorcy się zapełnia (kierowca nie potwierdza); klient widzi „Dostawy” i potwierdza odbiór; „Częściowa” nadal błąd (CHECK); domknięcie zamówienia 0 wierszy bez błędu; błędy zapisu widoczne | pełny przebieg N6 (W-28–W-32) |

4. **`katalog.sql` tylko dla obiektów N6**, z komentarzem „N6, ADR-019/ADR-020”:
   - lista polityk: 2 nowe wiersze `{authenticated}`; wiersze istniejących bez zmian; tymczasowa
     tabela `polityki_n6`; suma „reszty” polityk liczona bez N2–N6 ma tę samą wartość na `origin/main`
     i po migracji; osobna suma md5 dwóch polityk N6;
   - schemat `private`: lista funkcji z trzema nowymi (`zamowienia_odbiorcy` SECURITY DEFINER,
     `straz_potwierdzenia_odbioru` i `straz_zapotrzebowan_punktu` SECURITY INVOKER, wszystkie
     `search_path=""`); asercje wybierające funkcje i triggery wzorcem `straz_%` dostają dwa nowe
     wiersze; **`straz_zamowien_b2b` zmienia sumę treści** (jedyny obiekt wcześniejszego cyklu
     zmieniany przez N6): jego wiersz przechodzi do sum N6 z komentarzem, a sumy N3 i pozostałe N5 bez
     zmian; osobna suma treści `zamowienia_odbiorcy`; funkcje SECURITY DEFINER w `private` bez EXECUTE
     dla PUBLIC i `anon`, nowe funkcje z EXECUTE dla `authenticated` (W-33/K4);
   - CHECK `delivery_points_status_check`: `katalog.sql` nie utrwala ograniczeń (brak odczytu
     `pg_constraint`), więc definicję sprawdza asercja w `rls_dostawy_odbior.sql` (W-28/K3), bez
     nowej sekcji katalogu;
   - funkcje i granty `public` bez zmian.
5. **Dowody.** Job `baza`: `supabase db reset` od zera, pgTAP (`rls_dostawy_odbior.sql`,
   `rls_macierz.sql`, `katalog.sql`, pozostałe pliki zielone), `db lint` bez nowych błędów, `db
   advisors` porównany z ostatnim przebiegiem `baza` na kodzie z `main` (metoda T-37, T-43); nowe tylko
   wpisy z planu („Przewidywane ostrzeżenia advisors”). Job `test`: testy jednostkowe hooków (W-32,
   atrapa klienta Supabase). Jobs `integracja` i `e2e` (chromium, webkit) w CI. Lokalnie `shctl db
   reset`, `shctl db test --projekt lodovato`, `pnpm lint:prog`, `pnpm typecheck`, `pnpm test`,
   `pnpm build`.
6. **Chmura i Lovable.** Jak ADR-018 pkt 5: agenci nie stosują migracji poza lokalną bazą i CI i nie
   publikują w Lovable; propozycji zastosowania migracji w Lovable właściciel nie zatwierdza. Zmiany
   ekranu trafią do edytora Lovable przez synchronizację; publikacja tylko decyzją właściciela (po niej
   stara baza daje wiersz „Nowy ekran × Stara baza”).

## Rozważane opcje

- **A. Jedna migracja z całą zmianą bazy N6 i cztery pliki ekranu w tym samym zadaniu (wybrana).** Testy
  e2e B-502–B-505 zależą od obu warstw; jedna jednostka review i cofnięcia, wspólne pliki testów
  (`rls_macierz.sql`, `katalog.sql`, `F-23-…spec.ts`).
- **B. Dwie migracje (CHECK i potwierdzenie osobno od domykania).** Odrzucona: między nimi kierownik
  nie domyka zapotrzebowań, a podział tych samych plików testów daje konflikty.
- **C. Naprawa wyłącznie w bazie (bez zmian ekranu).** Odrzucona przez właściciela (pytanie 2): B-504
  nie ma naprawy w bazie, a B-614 wymaga zmiany hooków.
- **E. Zostawienie ścieżki zapasowej bez `order_id` w `useConfirmReceipt`.** Odrzucona (review PR
  #59): po N6 polityka odbiorcy dopuszcza zapis wiersza powiązanego z dowolną dostarczoną dostawą
  lokalizacji, więc zgadywany wiersz mógłby zostać domknięty przy potwierdzeniu innej dostawy (W-30 Z2).
- **D. Sprawdzanie liczby zmienionych wierszy w hookach.** Odrzucona (pytanie 4): na starej bazie
  fałszywe błędy po publikacji.

## Konsekwencje

- Stara baza w chmurze zachowuje braki bazy (B-405, domykanie B-503/B-505) do zlecenia nowej bazy
  produkcyjnej (ryzyko przyjęte); po publikacji nowego ekranu w Lovable naprawione są B-502 (lista),
  B-504 i część B-614.
- B-614 zostaje częściowo otwarty: błąd jest widoczny, ale kroki przed nim zostają zapisane; transakcja
  w N7 albo przy nowej bazie.
- Cofnięcie: nowa migracja (bez edycji migracji N6 po scaleniu): `drop trigger if exists` obu nowych
  triggerów, `drop policy if exists` dwóch polityk N6, przywrócenie treści `private.straz_zamowien_b2b()`
  z migracji N5, `drop function if exists` trzech nowych funkcji, przywrócenie CHECK
  `('pending','delivered')` tylko po decyzji właściciela o wierszach `partial`/`failed`. Ekran cofa się
  rewertem PR (działa na obu bazach).

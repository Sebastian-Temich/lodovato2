# ADR-022: Operacje wieloetapowe N7 w funkcjach bazy SECURITY INVOKER, z dwoma wyjątkami DEFINER

Status: proponowana
Data: 2026-12-06

## Kontekst

- Specyfikacja N7 (rewizja `91f7c96`), karty W-34–W-40, akceptacja właściciela 2026-12-06 (odpowiedzi
  1–7): ekran woła nowe funkcje bazy, a przy ich braku (stara baza) zapisuje krok po kroku (ADR-024).
- Obszar ryzyka **Auth i RLS** ma ocenę `tak`. Dziś zapisy tych operacji idą wprost z przeglądarki
  (`authenticated`) i podlegają politykom N3–N6 (ADR-010, ADR-016, ADR-020) oraz strażnikom
  `private.straz_*` (ADR-010, ADR-017, ADR-019, ADR-020) i triggerowi stanu `check_negative_stock`
  (ADR-011).
- Wszyscy strażnicy N3–N6 działają tylko dla `current_user = 'authenticated'` (np.
  `20261205232732_n5_logistyka_b2b.sql:160`, `20261206095804_n6_dostawy.sql:48`, `:165`, `:211`):
  ścieżki systemowe (SECURITY DEFINER, trigger rezerwacji, `service_role`) je pomijają. Funkcja
  SECURITY DEFINER zmienia `current_user` na właściciela funkcji, więc **pominęłaby wszystkich
  strażników i wszystkie polityki** i musiałaby je powtórzyć w treści (ryzyko „szerzej albo węziej niż
  dziś” ze specyfikacji).
- Wyjątki z kart: lista kierowców potrzebuje ról innych kont (`user_roles` czyta tylko właściciel
  wiersza i zarząd, W-38); edycja zamówienia B2B działa dziś jako `service_role` z kontrolą
  `is_admin_or_ceo` w funkcji serwerowej (W-40, ADR-005).
- ADR-013 (granty: bez EXECUTE dla PUBLIC i `anon`, `search_path = ''`), ADR-014 (kontrola wywołującego
  i aktualnej roli w funkcjach DEFINER, komunikaty `Not authenticated`, `NOT_AUTHORIZED:…` bez
  parametrów) obowiązują.

## Decyzja

1. **Funkcje operacji w schemacie `public`** (tylko ten schemat wystawia PostgREST dla
   `supabase.rpc`), nazwy po polsku jak funkcje `private` z N2–N6. Sygnatury ustala zadanie (parametry
   odpowiadają argumentom dzisiejszych mutacji) i wpisuje je do `src/integrations/supabase/types.ts`
   (ADR-024 pkt 4):

   | Funkcja | Wymaganie | Bezpieczeństwo | Kroki w jednej transakcji |
   |---|---|---|---|
   | `zarejestruj_partie` | W-34 | INVOKER | INSERT `production_batches` (numer z triggera, ADR-023), INSERT `inventory_moves` `production` do Mroźni Centralnej; zwraca partię z numerem |
   | `zmien_ilosc_partii` | W-35 | INVOKER | `for update` partii, odczyt ruchu `production` (brak: `P0001` „Brak ruchu produkcji dla partii”), UPDATE `quantity`, INSERT `correction` z wagą `waga × |różnica| / ilość_przed` ze znakiem różnicy albo `NULL`; ta sama ilość: nic |
   | `wydaj_z_mrozni` | W-37 | INVOKER | zlecenie, pozycja, ruch `transfer` mroźnia → auto, punkt trasy, pozycja punktu; zwraca id zlecenia |
   | `zaladuj_zamowienie_b2b` | W-38 | INVOKER | `safe_dispatch_move` dla każdej pozycji, UPDATE `b2b_orders` → `in_route` |
   | `skompletuj_zapotrzebowanie` | W-38 | INVOKER | INSERT `pos_request_items`, `safe_dispatch_move` dla każdej pozycji, UPDATE `pos_requests` → `ready_for_dispatch` |
   | `przypisz_trase` | W-38 | INVOKER | ruchy auto → auto (gdy inne auto, najstarsze partie), zlecenie z `order_id`, punkt trasy, pozycje punktu i zlecenia, UPDATE stanu → `in_route` |
   | `potwierdz_dostawe` | W-39 | INVOKER | `for update` punktu, stan `delivered`/`partial`/`failed`, podpis, ruchy `delivery` auto → odbiorca, stan zamówienia albo zapotrzebowania według N6 |
   | `potwierdz_odbior` | W-39 | INVOKER | `for update` punktu, `recipient_confirmed`, domknięcie powiązanego `in_route → delivered` |
   | `lista_kierowcow` | W-38 | DEFINER, `stable` | auta `truck` z `leader_id`, którego aktualna rola to `driver` albo `logistics`; imię z `profiles` |
   | `zamien_pozycje_zamowienia_b2b` | W-40 | DEFINER | `for update` zamówienia, DELETE i INSERT `b2b_order_items` oraz `b2b_reservations` |

   Jedna funkcja `potwierdz_dostawe` obsługuje oba hooki dostawy (kierowca bez `partial`/`failed` jak
   dziś na ekranie). Data „dziś” punktu trasy przychodzi z ekranu jak dziś (luka 19, N8).
2. **SECURITY INVOKER jako zasada.** Funkcja wykonuje te same zapisy co dzisiejszy ekran, jako
   wołający: polityki N3–N6, strażnicy i trigger stanu działają bez zmian, więc uprawnienia ról są
   dokładnie takie jak dziś (jedno źródło prawdy, bez kopii warunków w treści). Atomowość daje
   transakcja wywołania RPC: każdy wyjątek wycofuje wszystkie kroki. `set search_path = ''`, nazwy
   kwalifikowane. Do treści dochodzą tylko reguły z kart, których dziś nie ma:
   - **Liczba zmienionych wierszy (W-38 R3, W-39 R4, Z4, Z3):** po każdym UPDATE stanu `get
     diagnostics`; 0 wierszy to `42501 NOT_AUTHORIZED:Brak uprawnień` albo `P0001` „Stan nie pozwala na
     zmianę”, chyba że wiersz jest widoczny i już ma stan docelowy (wtedy bez błędu). Dostawa `failed`
     i dostawa bez `order_id` nie zmieniają zamówienia (N6).
   - **Kierowca z rolą (W-37 R4, W-38 R4):** `wydaj_z_mrozni` i `przypisz_trase` sprawdzają przed
     zapisem `public.has_role(kierowca, 'driver') or public.has_role(kierowca, 'logistics')` i to, że
     kierowca prowadzi wskazane auto; inaczej `42501`. Polityka N5 sprawdza rolę kierowcy tylko dla
     logistyki; dla magazynu to nowe zawężenie zgodne z odpowiedzią 5.
   - **Punkt klienta (W-38 R5):** `pos_locations` typu `b2b` albo `b2b_virtual` klienta, najstarszy
     (`order by created_at limit 1`); brak punktu: punkt trasy bez lokalizacji jak dziś.
   - **Ponowne potwierdzenie (W-39):** punkt już w stanie końcowym: `P0001` bez nowych ruchów.
3. **Wyjątki SECURITY DEFINER** (wzorzec ADR-014: `search_path = ''`, `_uid := (select auth.uid())`,
   `null` → `Not authenticated`, kontrola aktualnej roli przed odczytem, komunikat bez parametrów):
   - `lista_kierowcow`: wołający z rolą `logistics`, `warehouse` albo zarząd (`is_admin_or_ceo`);
     zwraca tylko `user_id`, imię, `truck_id`, nazwę auta (bez ról i e-maili, dane jak dziś).
   - `zamien_pozycje_zamowienia_b2b`: tylko `is_admin_or_ceo(_uid)`. Funkcja serwerowa woła ją
     klientem z tokenem użytkownika (nie `service_role`), więc `auth.uid()` to administrator; strażnik
     `b2b_orders` nie dotyczy (zmiana tylko pozycji i rezerwacji), trigger rezerwacji jak dziś.
     Ilość `> 0`, cena `>= 0`, smak istnieje (inaczej `P0001`/`23503`, wszystko wycofane); pusta lista:
     zamówienie bez pozycji i rezerwacji (W-40 Z2). Dane żądania tylko jako parametry `jsonb`.
   Trzecią funkcją SECURITY DEFINER N7 jest licznik `private.nastepny_numer_partii` (ADR-023 pkt 1):
   w schemacie `private`, niewystawiony w API, wołany tylko z triggera numeru partii i z funkcji
   korekt; innych funkcji DEFINER N7 nie dodaje.
4. **Granty wszystkich nowych funkcji:** `revoke all … from public, anon`; `grant execute … to
   authenticated`. **Odejście od rekomendacji specyfikacji** („Stack”: EXECUTE także dla
   `service_role` przy W-40): `zamien_pozycje_zamowienia_b2b` nie dostaje grantu dla `service_role`,
   bo funkcja serwerowa woła ją klientem z tokenem użytkownika (pkt 3), żeby `auth.uid()` wskazywał
   administratora i działała kontrola `is_admin_or_ceo`; wywołanie jako `service_role` miałoby
   `auth.uid() = null` i kończyło się `Not authenticated` (ADR-014). Zapis zapasowy funkcji serwerowej
   na starej bazie używa `service_role` tylko do tabel, jak dziś (ADR-024 pkt 5). Żadna inna ścieżka
   nie potrzebuje grantu dla `service_role`. INVOKER bez prawa tabeli kończy się `42501` z polityki;
   konto bez roli i `anon` nie mają dostępu.
5. **`safe_dispatch_move` (T-49, W-38 Z5):** `create or replace` z tą samą sygnaturą i treścią N4 plus
   kontrola na początku po kontroli roli: `_type` spoza wartości `public.inventory_move_type` →
   `raise exception … using errcode = '22023'` przed blokadą i zapisem.
6. **Dowody (minimum dla Auth i RLS):** dla każdej funkcji pgTAP z testem pozytywnym i negatywnymi
   dla każdej roli spoza uprawnionych, konta z rolą usuniętą w transakcji testu i `anon` (`42501`);
   każda asercja negatywna sprawdza błąd i brak nowych wierszy we wszystkich tabelach operacji
   (licznik jak `pg_temp.skutek_zamowienia` z T-37); test „wszystko albo nic” wymusza błąd ostatniego
   kroku (np. trigger testowy w podtransakcji albo stan ponad dostępny przy drugiej pozycji).
   `rls_macierz.sql` bez zmian (W-41/K4), testy N3–N6 (`rls_logistyka_b2b.sql`,
   `rls_dostawy_odbior.sql`, `rpc_*`) zielone bez zmian oczekiwań, e2e wszystkich paneli.

## Rozważane opcje

- **A. INVOKER z dwoma wyjątkami DEFINER (wybrana).** Uprawnienia identyczne z dzisiejszymi, strażnicy
  N3–N6 działają, mniej kodu do review; nowe reguły tylko z kart.
- **B. Wszystkie funkcje SECURITY DEFINER z kontrolą wywołującego (ADR-014).** Odrzucona: `current_user`
  właściciela wyłącza strażników N3–N6, więc każdą politykę i strażnika trzeba by powtórzyć w treści;
  każda różnica daje roli więcej albo mniej niż dziś, a dowód wymagałby testu każdej komórki macierzy
  dla każdej funkcji.
- **C. Lista kierowców przez nową politykę SELECT na `user_roles`.** Odrzucona: zmienia politykę tabeli
  (W-41/K4) i odsłania role wszystkich kont logistyce i magazynowi.
- **D. `zamien_pozycje_zamowienia_b2b` jako INVOKER z tokenem administratora.** Odrzucona: dziś zapis
  idzie jako `service_role`; INVOKER zależałby od polityk zarządu na `b2b_reservations`, których N7 nie
  sprawdza, i mógłby zmienić zachowanie edycji.

## Konsekwencje

- Uprawnienia na nowej bazie nie rosną; zawężenia tylko z kart (kierowca z rolą przy wydaniu, 0
  wierszy = błąd, lista kierowców tylko z rolą).
- `db advisors` może zgłosić nowe wpisy dla dwóch funkcji DEFINER w `public` (wersje CLI z lintem
  „security definer function executable”); przewidziane w planie, każdy inny nowy wpis to błąd zadania.
- Zmiana polityk lub strażników w przyszłości automatycznie obejmuje funkcje INVOKER.
- Cofnięcie: migracje cofające z `drop function if exists` nowych funkcji i przywróceniem treści
  `safe_dispatch_move` z N4 (ADR-024 pkt 7); ekran działa dalej zapisem zapasowym.

# ADR-014: Kontrola wywołującego i aktualnej roli w `safe_dispatch_move`, `verify_employee_pin` i `get_pos_live_shortages` (N4)

Status: proponowana
Data: 2026-12-05

## Kontekst

- Specyfikacja N4 (rewizja `ed80d5c`) i karty W-16, W-17, W-18. Odpowiedzi właściciela 2026-12-05:
  załadunek tylko `logistics`, `driver`, `admin`, `ceo` z aktualną rolą (1); PIN i braki punktu:
  kierownik tego punktu z aktualną rolą (rola i przypisanie) oraz `admin`/`ceo` (2, 4); limit prób
  PIN-u poza N4 (3). Założenia 7, 8, 9, 16: `_created_by` pomijany, odmowa ogólnym błędem bazy, rola z
  `user_roles` w chwili wywołania, pusty `auth.uid()` (także `service_role`) to odmowa.
- Obszary ryzyka **Auth i RLS** oraz **Dane osobowe** (PIN i imię pracownika) mają ocenę `tak`.
- Stan z repo:
  - `safe_dispatch_move(uuid, uuid, uuid, integer, text, text, text, uuid)` (`20260421153531`): plpgsql
    SECURITY DEFINER, `search_path = public`, bez kontroli wywołującego, `created_by = _created_by`;
    blokada partii `FOR UPDATE` i suma ruchów; trigger stanu z N3 działa dalej.
  - `verify_employee_pin(uuid, text) returns json` (`20260209230713`): plpgsql STABLE SECURITY DEFINER,
    `search_path = public`, `crypt(_pin, pin_hash)` bez schematu, a `pgcrypto` jest w `extensions` →
    `42883` dla każdego (B-120).
  - `get_pos_live_shortages(uuid) returns table (shortage_type, reference_key, optimal_qty,
    current_qty, shortage_qty, inventory_date, basis)` (`20260423113438`): `language sql` STABLE
    SECURITY DEFINER, `search_path = public`; wszystkie tabele i widoki z prefiksem `public.`. Funkcja
    `language sql` nie może zgłosić wyjątku przed zapytaniem, a warunek w `where` nie gwarantuje
    kolejności wyliczenia.
  - `is_pos_leader_for_location(uid, location)` sprawdza tylko `leader_id` i typ `pos` (nie rolę);
    zostaje bez zmian (używają jej polityki spoza N4).
  - Wzorzec komunikatów z N2 (`submit_b2b_order`): `Not authenticated`, `NOT_AUTHORIZED:…`; testy
    pgTAP rozpoznają odmowę wzorcem `pg_temp.odmowa` (`42501` albo `P0001` z tymi komunikatami).

## Decyzja

1. **Wspólny początek treści trzech RPC** (sygnatury, typy wyników, `STABLE`/`VOLATILE` i SECURITY
   DEFINER bez zmian; `create or replace`):
   - `set search_path = ''`, wszystkie nazwy kwalifikowane (`public.…`, `extensions.crypt`, typ
     `public.inventory_move_type`); jak `check_negative_stock` (ADR-011) i `private.has_any_role`
     (ADR-007).
   - `_uid uuid := (select auth.uid());` jeśli `_uid is null`: `raise exception 'Not authenticated'`
     (P0001), także dla `service_role` (założenie 16, W-16/K8).
   - Kontrola roli według `public.user_roles` w chwili wywołania, przez istniejące funkcje `public`
     (`has_role`, `is_admin_or_ceo`, `is_pos_leader_for_location`); bez nowych funkcji pomocniczych.
     Brak prawa: `raise exception 'NOT_AUTHORIZED:Brak uprawnień'` (P0001), komunikat bez parametrów
     wywołania (bez PIN-u, ilości i identyfikatorów).
   - Kontrole stoją przed jakimkolwiek odczytem i blokadą (`FOR UPDATE`, `point_employees`, braki).
2. **`safe_dispatch_move` (W-16).** Prawo: `public.has_role(_uid, 'logistics')` lub
   `public.has_role(_uid, 'driver')` lub `public.is_admin_or_ceo(_uid)`. Bez ograniczeń typu ruchu i
   lokalizacji (założenie 6). `created_by = _uid`; parametr `_created_by` zostaje w sygnaturze
   (frontend go podaje) i jest pomijany (założenie 7). Reszta treści (blokada partii, suma, komunikat
   `Insufficient stock: available=%, requested=%`, INSERT) bez zmian poza kwalifikacją nazw.
3. **`verify_employee_pin` (W-17).** Prawo: (`public.has_role(_uid, 'pos_leader')` i
   `public.is_pos_leader_for_location(_uid, _location_id)`) lub `public.is_admin_or_ceo(_uid)`. Dopiero
   potem odczyt `public.point_employees` z `pin_hash = extensions.crypt(_pin, pin_hash)`; wynik jak
   dziś: `json_build_object('employee_id', …, 'employee_name', …)` albo `NULL` (błędny PIN,
   nieaktywny pracownik, inny punkt). Zarząd dla lokalizacji spoza punktów dostaje `NULL`, kierownik
   odmowę (`is_pos_leader_for_location` fałsz). `_pin` nie trafia do żadnego komunikatu ani `raise
   notice`. Limit prób: poza N4 (odpowiedź 3; ryzyko w planie).
4. **`get_pos_live_shortages` (W-18).** Zmiana `language sql` → `language plpgsql` (dozwolona w `create
   or replace` przy tej samej sygnaturze i `returns table`), STABLE SECURITY DEFINER. Po kontroli
   (to samo prawo co pkt 3) `return query` z dotychczasowym zapytaniem bez zmian poza kwalifikacją
   nazw. Na początku treści `#variable_conflict use_column`: kolumny `returns table` są w plpgsql
   zmiennymi o nazwach jak kolumny zapytania (`shortage_type`, `current_qty`, …), a dyrektywa każe
   rozstrzygać je jako kolumny, czyli tak jak w wersji `sql`. Odmowa (nie pusta lista) dla każdego
   bez prawa, także konta bez roli (założenie 8, W-18/K1).
5. **Dowody.**
   - `rpc_safe_dispatch_move.sql`: B-111 (×3) i B-112 bez `todo`; nowe asercje z B-111 w nazwie:
     `warehouse`, `production_manager`, `b2b_client` (W-16/K2) i `driver` z rolą usuniętą w transakcji
     testu (W-16/K5); 1 szt. z Mroźni na auto dla `logistics`, `driver`, `admin`, `ceo` (id ruchu) i
     „Insufficient stock” ponad stan (W-16/K3); asercja z B-112: `service_role` bez `sub` w
     `request.jwt.claims` → `Not authenticated` i brak ruchu (W-16/K8). Każda odmowa sprawdza też brak
     nowego wiersza w `inventory_moves`.
   - `rpc_pos.sql`: B-115 (×3), B-120 (×2), B-116 (×2) bez `todo`; asercje B-116 zaostrzone do samej
     odmowy (bez alternatywy „pusty wynik”, W-18/K1, W-21/K1); nowe asercje z B-115/B-116 w nazwie:
     `logistics`, `b2b_client`, kierownik innego punktu (fikstura w transakcji testu), kierownik Rynku z
     rolą `pos_leader` usuniętą w transakcji testu (W-17/K3, K5; W-18/K2, K4); `admin` i `ceo`: PIN
     zwraca `employee_id`, braki Rynku jak u kierownika (W-17/K4, W-18/K3). Pełny zbiór wierszy braków
     Rynku (wszystkie kolumny poza `inventory_date`) porównany `results_eq` z wartościami odczytanymi na
     `origin/main` przed migracją i zapisanymi w teście (dowód „wynik bit w bit” po zmianie języka).
   - `tests/integracja/anon.test.ts`: B-205, B-206, B-207, B-213 jako zwykłe `test` z tymi samymi
     oczekiwaniami (401, `42501`, pracownik z seeda; W-16/K6, W-17/K6, W-18/K5).
   - `katalog.sql`: trzy funkcje z `prosecdef = true` i `proconfig = {search_path=""}`, osobne sumy md5
     treści (ADR-015 pkt 3).
   - Regresja e2e: F-16, F-17 (załadunek), F-20, F-22, F-11 (braki), F-24 bez zmian (panel PIN bez
     wejścia).

## Rozważane opcje

- **A. Kontrola w treści + pusty `search_path` + plpgsql dla braków (wybrana).** Sygnatury bez zmian,
  frontend bez zmian, odmowa przed odczytem danych, spójna z `submit_b2b_order` i
  `submit_pos_inventory*`.
- **B. `language sql` z warunkiem dostępu w `where` albo z funkcją pomocniczą w `private` rzucającą
  wyjątek.** Odrzucona: kolejność wyliczenia warunków nie jest gwarantowana, nieużyte CTE nie musi się
  wykonać; zwykły warunek dałby pustą listę zamiast odmowy (sprzeczne z założeniem 8).
- **C. `search_path = public` z `crypt` przez `extensions` w ścieżce (`set search_path = public,
  extensions`).** Odrzucona: nadal ścieżka zmienna względem obiektów tworzonych przez innych w
  `public`; pusty `search_path` z pełnymi nazwami to wzorzec N2/N3.
- **D. Funkcja pomocnicza `private.dostep_do_punktu(uuid)` wspólna dla PIN-u i braków.** Odrzucona:
  nowy obiekt w `private`, nowe granty i wpis w `katalog.sql` dla dwóch linii warunku.
- **E. `NULL` zamiast odmowy dla osoby bez prawa w `verify_employee_pin`.** Odrzucona: odmowa jest
  jednoznaczna w testach i logach; dla przyszłego panelu wynik jest ten sam („Błędny PIN”, karta W-17
  Z3).

## Konsekwencje

- Zalogowany bez prawa dostaje `P0001` z `Not authenticated` albo `NOT_AUTHORIZED:…`; ekrany tych
  wywołań nie wykonują (role trasy pokrywają się z prawami), więc bez nowego tekstu na ekranie.
- Konto z odebraną rolą traci dostęp od razu, nawet gdy jest wpisane jako kierownik punktu albo lider
  auta.
- Ruch z załadunku zawsze ma autora; proces serwisowy bez użytkownika nie może ładować (nic takiego
  dziś nie istnieje).
- `verify_employee_pin` zaczyna działać lokalnie i w CI; w starej bazie w chmurze nadal się wywraca
  (migracja tam niestosowana).
- Kierownik punktu i zarząd mogą próbować PIN-ów bez limitu do czasu zlecenia panelu sprzedaży (F-24).
- Cofnięcie: nowa migracja z poprzednimi treściami trzech funkcji (`search_path = public`, bez kontroli,
  `language sql` dla braków); testy B-111, B-112, B-115, B-116, B-120 wracają do `todo`, B-205–B-207,
  B-213 do `test.fails`.

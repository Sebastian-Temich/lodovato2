# Backlog drobnych uwag

Plik wspólny, aktualizuje orkiestrator. Zgłoszenia ⚪ z review i „Drobne uwagi” z raportów.

| Data | Źródło | Uwaga | Stan |
|---|---|---|---|
| 2026-12-04 | T-5 | Plik zostaje w historii; zawiera tylko adres i publiczny klucz `anon` starej bazy (bramka oznacza go jako `klucz_anon`, nieblokujący). | otwarta |
| 2026-12-04 | review PR #6 | Puste pola DoD 06-zadania bez notatki „po merge'u zakłada shctl”. | zamknięta (pola zaznaczone po task create) |
| 2026-12-04 | review PR #6 | Kryterium O-2 w T2 (#8): wypisać pary rola → ścieżka panelu albo odesłać do ROLE_ROUTES w src/. | otwarta |
| 2026-12-04 | T-16 | T2 (#8) też dopisuje wpisy do `.gitleaksignore` (hasła testowe seedu); dopisuje, nie nadpisuje. | otwarta |
| 2026-12-04 | T-7 | `supabase/.temp/cli-latest` jest śledzony w repo (plik roboczy CLI); do `.gitignore` w osobnym zadaniu. | otwarta |
| 2026-12-04 | T-7 | CLI 2.121 ostrzega o przestarzałej sekcji `[inbucket]`; przy aktualizacji CLI do v3 trzeba ją zmienić na `[local_smtp]`. | otwarta |
| 2026-12-04 | T-7 | `pnpm typecheck` obejmuje tylko `src/` (`tsconfig.app.json`). `e2e/`, `tests/` i `playwright.config.ts` sprawdza tylko ESLint i sam Playwright/Vitest przy uruchomieniu; warto dodać `tsconfig` dla testów. | otwarta |
| 2026-12-04 | T-7 | `supabase db lint`: `public.verify_employee_pin` woła `crypt(text, text)`, a funkcja nie widzi jej w swoim `search_path`. Kandydat na `B-NN` do sprawdzenia testem RPC w M2 (T3/T4, F-24). | otwarta |
| 2026-12-04 | T-7 | Advisors: 172 ostrzeżenia wydajności i `search_path`, lista w logu joba `baza`; do zadania po M1. | otwarta |
| 2026-12-04 | T-7 | Migracja `20260423124559_*` zapisuje prawdziwe adresy e-mail w `profiles` także lokalnie (znane z ADR-004); seed T2 nie powinien używać tych UUID. | otwarta |
| 2026-12-04 | review PR #18 | Waga niższa, bo w bazie ze stanem z chmury migracja jest no-opem (spełnia główną regułę ADR-004 pkt 2), a ryzyko opisano w raporcie. ADR-004 pkt 2 zakłada jednak w M1 tylko migrację logistics, a ta migracja wstawia dane do auth.users. Na nowej, pustej produkcji (ADR-002) założy 8 kont bez hasła z rolami ceo i admin z 20260423124559. Orkiestrator powinien zapisać to jako decyzję albo rewizję ADR-004 i dodać do zlecenia produkcyjnego krok usunięcia albo pominięcia tych kont. (`supabase/migrations/20260423124558_auth_users_reset_od_zera.sql:6`) | otwarta |
| 2026-12-04 | review PR #18 | Waga niższa, bo issue wymienia dokładnie trzy zmienne VITE_, a nowe zmienne są tylko dla testów i CI. SUPABASE_URL i SUPABASE_ANON_KEY (testy integracyjne) oraz BASE_URL (Playwright) nie mają wpisu ani komentarza w .env.example. Warto dopisać je jako zakomentowane zmienne testów. (`.env.example:5`) | otwarta |
| 2026-12-04 | review PR #18 | Sekcja [inbucket] jest przestarzała w CLI 2.121 (raport to odnotowuje). Przy aktualizacji Supabase CLI trzeba ją zmienić na [local_smtp]. (`supabase/config.toml:21`) | otwarta |
| 2026-12-04 | T-8 | `src/integrations/supabase/types.ts` nie zna kolumn i tabel z części migracji (np. 33 tabele w planie, mniej w typach); porównanie typów to ADR-004 pkt 5, poza T2. | otwarta |
| 2026-12-04 | T-8 | `verify_employee_pin` woła `crypt` z `search_path = public`, a `pgcrypto` w Supabase jest w schemacie `extensions`; RPC może się wywracać (do sprawdzenia w T3/T4, F-24). | otwarta |
| 2026-12-04 | T-8 | Ostrzeżenie CLI: sekcja `[inbucket]` w `supabase/config.toml` jest przestarzała (v3: `[local_smtp]`). | otwarta |
| 2026-12-04 | T-9 | `tsconfig.app.json` obejmuje tylko `src/`, więc `pnpm typecheck` nie sprawdza typów w `tests/` i `e2e/`. Testy z tego zadania sprawdza tylko eslint i uruchomienie w Vitest. | otwarta |
| 2026-12-04 | T-9 | Wątki bez testu (W-T04, W-T17, W-T18, W-T34, W-T53) i części W-T24, W-T36 i W-T40 to kandydaci na dodatkowe kryteria przy kolejnych zleceniach. Wymienia je dokument. | otwarta |
| 2026-12-04 | T-9 | `src/types/production.ts` zawiera kod demonstracyjny (`ICE_CREAM_FLAVORS`, `RECIPIENTS` z imionami kierowców, `generateBatchNumber`) używany tylko przez martwy `ProductionContext`. | zamknięta (N7, usunięte w #67) |
| 2026-12-04 | T-9 | Stwierdzenie z `raport.md` („`types.ts` nie zna tabel `b2b_*` i części RPC”) jest nieaktualne. Typy zgadzają się ze schematem (sekcja „Typy Supabase” dokumentu). | otwarta |
| 2026-12-04 | T-10 | Logistyka zapisuje alert ostrzeżenia przy wydaniu partii w dojrzewaniu (`LogisticsPickingQueue.tsx:169`), a polityka INSERT `alerts` dopuszcza tylko admina i prezesa: zapis po cichu nie przechodzi (kod łapie błąd). Do decyzji właściciela, czy logistyka ma zapisywać alerty. | otwarta |
| 2026-12-04 | T-10 | `delivery_points` nie ma polityki UPDATE dla admina, prezesa i magazynu (macierz: „nie”); do sprawdzenia, czy archiwizacja dostaw (F-13) i edycja przez admina działają w UI (T5–T7). | otwarta |
| 2026-12-04 | T-10 | W bazie są dwie wersje `submit_pos_inventory_v2` (5 i 6 argumentów) i stara `submit_pos_inventory`; wywołanie z 5 argumentami jest niejednoznaczne. Kandydat do usunięcia po M1. | otwarta |
| 2026-12-04 | T-10 | Polityki `profiles` się dublują („Admins can manage all profiles” ALL i „Admins can view all profiles” SELECT). | otwarta |
| 2026-12-04 | T-11 | `tsconfig.app.json` obejmuje tylko `src`, więc `pnpm typecheck` nie sprawdza `tests/integracja/` ani `e2e/`; typy testów sprawdzam ręcznie `tsc --strict` na plikach. | otwarta |
| 2026-12-04 | T-11 | Funkcje `qa-*` i `admin-users` używają `listUsers()` z domyślną stroną 50 kont; przy większej liczbie kont nie znajdą istniejącego i zwrócą błąd zamiast aktualizacji. | otwarta |
| 2026-12-04 | T-12 | „Dziennik” (`AdminLedger.tsx`) nie ma kolumny z powodem korekty; powód widać tylko w „Korekty” › „Historia” (F-08). | otwarta |
| 2026-12-04 | T-12 | `POSConfigPanel.tsx`: pole „Witryna (miejsca)” ma `defaultValue`, które nie odświeża się po zmianie punktu na liście; `Label` bez `htmlFor` (F-06). | otwarta |
| 2026-12-04 | T-12 | Wiele elementów admina nie ma nazw dostępnych (kosz w Użytkownikach i Lokalizacjach, zamknięcie alertu, menu archiwizacji, listy wyboru w Alokacjach bez etykiet), więc testy używają klas CSS i pozycji; po M1 warto dodać `aria-label`. | otwarta |
| 2026-12-04 | T-12 | Filtr wzorca ścieżki `e2e/admin/F-0[2-5]` w zsh wymaga cudzysłowu (glob), w CI bez znaczenia. | otwarta |
| 2026-12-04 | T-13 | `TodayProduction` pokazuje „DOJRZEWANIE” przy każdej dzisiejszej partii, bez sprawdzenia progu 18 h. | otwarta |
| 2026-12-04 | T-13 | `useTransferOut` zakłada `transfer_orders` i `transfer_order_items` przed ruchem; odrzucony ruch (trigger stanu) zostawia osierocone zlecenie. | otwarta |
| 2026-12-04 | T-13 | `useAssignToDriver` przenosi towar auto logistyka → auto kierowcy przed zapisem zlecenia; przy błędzie (B-404) towar zostaje na aucie kierowcy bez punktu trasy. | otwarta |
| 2026-12-04 | T-13 | `pnpm typecheck` nie obejmuje `e2e/` ani `tests/`; brak osobnego `tsconfig` dla testów. | otwarta |
| 2026-12-04 | T-14 | Toast „{n} braków zgłoszonych” i „Wykryto N braków” nie odmieniają liczebnika („1 braków”). | otwarta |
| 2026-12-04 | T-14 | `pnpm typecheck` obejmuje tylko `src/`, więc pliki `e2e/` sprawdza dopiero Playwright przy uruchomieniu. | otwarta |
| 2026-12-04 | review PR #25 | Test B-505 nie wywołuje hooka, tylko powtarza jego aktualizację b2b_orders przez ustawStatusZamowieniaSesja. Jeśli B-505 zostanie naprawiony w samym useConfirmReceipt (np. przez RPC albo zmianę ścieżki), ten test go nie wykryje. Po naprawie B-504 warto przenieść asercję statusu do przebiegu przez UI. (`e2e/pos-b2b/F-23-potwierdzanie-odbioru-dostaw.spec.ts:236`) | otwarta |
| 2026-12-05 | T-15 | `docs/wydanie/DoD.md` wymaga listy migracji i planu rollbacku w `techniczna/` oraz `CHANGELOG.md`; issue #15 ich nie obejmuje (poza zakresem: dokumentacja produkcji), więc do decyzji orkiestratora przy odbiorze etapu. | otwarta |
| 2026-12-05 | T-15 | `README.md`, krok 3 „Uruchomienia” mówi „seed `supabase/seed.sql` (gdy jest)”, a seed już jest (#8). | otwarta |
| 2026-12-05 | T-15 | `plan.md` zapowiadał dla F-24 test `skip` z `B-NN`; testy F-24/K1–K2 są zielone, a PIN (B-120, B-213) ma testy pgTAP i integracyjne. | otwarta |
| 2026-12-05 | T-15 | `e2e/logowanie/role.spec.ts` ma w nazwach testów adresy kont seeda (`@example.test`, syntetyczne); raport ich nie powtarza. | otwarta |
| 2026-12-05 | review PR #29 | ADR-005 pkt 2: B-208 i B-214 po usunięciu bootstrap_users zmieniają się w asercję z pkt 4 (400 „Nieznana akcja”, profil i role bez zmian), a nie w dzisiejszy test przepinania profilu. Do uwzględnienia w T10. | uwzględnione w #31 |
| 2026-12-05 | review PR #29 | `plan.md` O-2: oczekiwany wynik „401, 401 albo 403” doprecyzować jak w ADR-005 pkt 4 (bez nagłówka 401, anon 401, warehouse 403). Do uwzględnienia w T10. | uwzględnione w #31 |
| 2026-12-05 | review PR #30 | Kryteria T10 (#31) nie wymieniają regresji przypadków brzegowych karty W-01: update_role ostatniego admina, delete_user własnego konta, bootstrap_users z wieloma kontami lub adresem istniejącego admina; można je dopisać jako asercje „zachowanie jak dziś”. (`docs/06-zadania/zadania.yaml:47`) | otwarta |
| 2026-12-05 | T-31 | `scripts/lint-prog.mjs`: próg można obniżyć z 204 do 203 (usunięty kod miał 1 błąd eslint); poza zakresem. | otwarta |
| 2026-12-05 | T-31 | Testy integracyjne (`tests/`) nie są objęte `pnpm typecheck` (`tsconfig.app.json` ma tylko `src`); warto dodać osobny `tsconfig` dla testów. | otwarta |
| 2026-12-05 | T-37 | `tsconfig.app.json` obejmuje tylko `src`, więc `pnpm typecheck` nie sprawdza `tests/integracja` ani `e2e/`; błąd typów w teście integracyjnym wyjdzie dopiero w CI przy uruchomieniu. | otwarta |
| 2026-12-05 | T-37 | Job `baza` nie uruchamia się na pushu do `main` (`zakres` pomija), więc „ostatni przebieg na main” to w praktyce ostatni przebieg na PR zmieniającym `supabase/` (#31, run 47514937416). | otwarta |
| 2026-12-05 | T-37 | Skill `sh-stack-supabase` w przykładzie robi `revoke execute ... from authenticated` na funkcji pomocniczej używanej w polityce `to authenticated`; polityka wykonuje funkcję uprawnieniami wołającego, więc taki revoke dałby 42501. Tu wygrał ADR-007 (`grant execute ... to authenticated`). | otwarta |
| 2026-12-05 | orkiestrator | e2e `F-15/K3` (strata 2 szt.) niestabilne: `getByText('Odnotowano stratę 2 szt.')` znajduje 2 elementy albo żadnego (webkit fail, chromium flaky) na PR #38; ponowny przebieg zielony. Ustabilizować selektor (`.first()` albo rola toastu). | otwarta |
| 2026-12-05 | review PR #39 | `wydanie-N2.md` „Lista migracji”: faza „expand” dla migracji N2 myląca; to jednoetapowe zawężenie uprawnień, lepiej „nie dotyczy (zmiana uprawnień, bez zmian schematu)”. | otwarta |
| 2026-12-05 | intake N3 (PR #40) | Poza N3: klient hurtowy zmienia dowolne kolumny własnego zamówienia w statusie „złożone” (polityka UPDATE `b2b_orders`); kandydat do N5. | otwarta |
| 2026-12-05 | intake N3 (PR #40) | Poza N3: kierownik punktu zapisuje ruchy magazynowe dla cudzej lokalizacji; typy ruchów per rola do macierzy uprawnień (mapa w karcie W-09). | otwarta |
| 2026-12-05 | review PR #41 | ADR-011: asercja obecności `pg_advisory_xact_lock` w `prosrc` to „asercja strukturalna”, nie „deterministyczny dowód serializacji”; poprawić określenie. | otwarta |
| 2026-12-05 | T-43 | Job `baza` nie uruchamia się na pushu do `main` (`zakres` go pomija), więc „ostatni przebieg na main” to ostatni przebieg na PR zmieniającym `supabase/` (#38, run 47520503604), jak w T-37. | otwarta |
| 2026-12-05 | T-43 | Raport zamyka drugi commit PR (po odczycie CI, żeby porównanie advisors miało numer przebiegu). | otwarta |
| 2026-12-05 | T-43 | `rls_macierz.sql`: UPDATE `delivery_points` dla `admin`/`ceo` jest „nie” (brak polityki UPDATE zarządu), choć strażnik dostawy ma wyjątek dla zarządu; wyjątek nie zmienia dziś zachowania. | otwarta |
| 2026-12-05 | review PR #45 | Kolumna „Faza (expand/contract)” w listach migracji: N2 ma „expand”, N3 „nie dotyczy” dla migracji zmieniających tylko uprawnienia; ujednolicić regułę w szablonie wydania. | otwarta |
| 2026-12-05 | intake N4 (PR #46) | Poza N4: warunek aktualnej roli w `submit_pos_inventory*` i politykach `point_employees`/`delivery_points` (`is_pos_leader_for_location` sprawdza tylko przypisanie); do macierzy uprawnień. | otwarta |
| 2026-12-05 | intake N4 (PR #46) | Poza N4: limit prób PIN-u pracownika punktu; razem ze zleceniem udostępniającym panel sprzedaży F-24. | otwarta |
| 2026-12-05 | T-49 | `katalog.sql` przy każdej zmianie wymaga sumy md5 odczytanej z nieudanej asercji pgTAP albo sondy (`diag`); jak w T-43. | otwarta |
| 2026-12-05 | T-49 | Odmowa z kontroli roli w `safe_dispatch_move` następuje przed `for update` partii, ale po rozwiązaniu argumentów; `_type` spoza enuma dalej daje błąd typu dopiero przy INSERT (zakres N7, W-16 Z2). | otwarta |
| 2026-12-06 | intake N5 (PR #52) | Poza N5: magazyn (`warehouse`) zmienia dowolne kolumny każdego zamówienia B2B (polityka UPDATE `b2b_orders`); do macierzy uprawnień. | otwarta |
| 2026-12-06 | review PR #52 | Specyfikacja N5: drugie kryterium W-22 bez wyjątku dla kierowcy i jego punktu trasy; W-24 przypadek brzegowy: lista kierowców (`useDriversWithTrucks`) pokazuje liderów aut bez roli driver/logistics, przypisanie dostanie odmowę. Uwzględnić w planie. | otwarta |
| 2026-12-06 | plan N5 (PR #53) | N7: lista kierowców (`useDriversWithTrucks`) bez filtra roli driver/logistics; przypisanie konta bez roli dostaje odmowę po przeniesieniu towaru na auto. Dostawa zamówienia, które nie przeszło na in_route, dostaje odmowę bez komunikatu. | otwarta |
| 2026-12-06 | review PR #53 | ADR-016 odsyła do sekcji „Decyzje do rejestru” planu, której nie ma w plan.md; poprawić odwołanie. | otwarta |
| 2026-12-06 | review PR #54 | `zadania.yaml` T14: pole `cel` ma kilkadziesiąt linii i miesza cel z zakresem, ryzykiem i dokumentacją; w kolejnych zleceniach zostawić 2–3 zdania celu, resztę w osobnych polach. | otwarta |
| 2026-12-06 | T-55 | Lista kierowców w „Przypisz do kierowcy” (`useDrivers`) nie filtruje po roli; konto bez roli `driver` i `logistics` dostaje odmowę punktu trasy już po przeniesieniu towaru na auto (B-613, N7). Propozycja wpisu do backlogu (zmiana ekranu). | otwarta |
| 2026-12-06 | T-55 | `useIncomingDeliveries` (odbiorca B2B ustawia `delivered`) nadal daje 0 wierszy jak dziś (B-505): polityka klienta obejmuje tylko zamówienia złożone. | zamknięta (N6, PR #62) |
| 2026-12-06 | N6 #62 | e2e F-09/K3 (B-322, webkit) z test.fail czasem przechodzi („Expected to fail, but passed”) — niestabilne oczekiwane niepowodzenie, jak F-15/K3; naprawa przy N-zleceniu z B-322 albo stabilizacja testu | otwarta |
| 2026-12-06 | T-61 | `useB2BLocation` pomija `error` zapytania (klient przy błędzie zobaczy „Brak przypisanej lokalizacji B2B”); propozycja do backlogu. | otwarta |
| 2026-12-06 | T-61 | `scripts/lint-prog.mjs` podpowiada obniżenie progu z 204 do 200 (plik wspólny dla wszystkich zadań, nie zmieniany w N6). | otwarta |
| 2026-12-06 | T-61 | Ostrzeżenie `act(...)` w stderr testu `onSettled` (`renderHook` z TanStack Query); testy zielone. | otwarta |
| 2026-12-06 | review #62 | pgTAP rls_dostawy_odbior.sql: przypadek „b2b_client nie domyka zamówienia z dostawą failed (0 wierszy)” bez osobnego odczytu „dane bez zmian” (dodać wiersz po z pg_temp.zam) | otwarta |
| 2026-12-06 | T-67 | Stary ekran na nowej bazie nadal zapisuje partię i ruch osobno i liczy wagę korekty po staremu (B-610/B-611 znikają dopiero po wdrożeniu nowego ekranu). | otwarta |
| 2026-12-06 | T-67 | Ostrzeżenie Vite o rozmiarze paczki (>500 kB) istniało wcześniej. | otwarta |
| 2026-12-06 | review PR #71 | Raport iteracji 2 nie podaje numerów przebiegów CI, tylko „CI iteracji 2: wynik na PR #71”. Kryterium wymaga numerów przebiegów, więc dopisz je, gdy CI się zakończy. (`docs/07-realizacja/T-67.md:157`) | otwarta |
| 2026-12-06 | review PR #71 | R3 mówi o „wadze partii podzielonej przez jej dotychczasową ilość”, a to można odczytać jako starą formułę. Przy kolejnej rewizji karty doprecyzuj, że chodzi o wagę sztuki z ruchu production, jak w decyzji w raporcie T-67 i w karcie F-14. (`docs/00-intake/funkcje/W-35.md:48`) | otwarta |
| 2026-12-06 | review #71 | `private.nastepny_numer_partii` (DEFINER) ma EXECUTE dla authenticated bez sprawdzenia auth.uid(); potrzebne triggerowi INVOKER, schemat private poza API — dopisać uzasadnienie w komentarzu migracji albo raporcie | otwarta |
| 2026-12-06 | T-68 | `useDispatchToVehicle` z `isB2B: false` nie ma już wołających (kompletacja używa `skompletujZapotrzebowanie`), ale zostaje dla zgodności API hooka. | otwarta |
| 2026-12-06 | T-68 | Ostrzeżenie Vite o rozmiarze paczki (>500 kB) istniało wcześniej. | otwarta |
| 2026-12-06 | review PR #72 | Raport nie mówi, że wpisy w types.ts dopisano ręcznie i że supabase gen types nie był uruchamiany (sh-stack-supabase pkt 12). Dopisz jedno zdanie. (`docs/07-realizacja/T-68.md:200`) | otwarta |
| 2026-12-06 | review PR #72 | Brak explain dla zapytań nowych funkcji (current_stock według auta i smaku w przypisz_trase, pos_locations według leader_id i type), sh-kat-baza pkt 8. Te same zapytania wysyła dziś ekran, a tabele są małe, więc to tylko uwaga. Wystarczy krótka notatka w raporcie, że plany się nie zmieniły. (`docs/07-realizacja/T-68.md`) | otwarta |
| 2026-12-06 | review PR #72 | Plik komponentu eksportuje funkcję skompletujZapotrzebowanie, co daje nowe ostrzeżenie react-refresh/only-export-components. Przy najbliższej zmianie w zakresie lepiej przenieść ją do useLogistics.ts. (`src/components/logistics/POSOrderResolver.tsx:34`) | otwarta |
| 2026-12-06 | T-69 | Komunikaty błędów funkcji (`Dostawa już potwierdzona`, `Odbiór już potwierdzony`) nie trafiają na ekran: ekrany pokazują swój ogólny komunikat błędu, jak dziś. | otwarta |
| 2026-12-06 | review PR #73 | Nowe zapytanie filtruje `delivery_items` po `delivery_point_id` i `batch_id`. Ta tabela nie ma indeksu na kluczu obcym `delivery_point_id`, a raport nie zawiera `explain` (lista kontrolna sh-kat-baza, punkty 7 i 8). Daję wagę drobną zamiast istotnej, bo zapytanie dotyczy pozycji jednego punktu, ekrany już czytają tę tabelę po tym kluczu, a issue i ADR-024 ograniczają T18 do funkcji. Indeks z `explain` warto dodać osobnym zadaniem. (`supabase/migrations/20261206141849_n7_dostawy.sql:96`) | otwarta |
| 2026-12-06 | T-70 | Okno „Edycja zamówienia B2B” pozwala wpisać 0 (`Math.max(0, …)`); na nowej bazie taki zapis daje ogólny błąd. Ograniczenie pola do ≥ 1 albo osobny komunikat to zmiana ekranu poza N7. | otwarta |
| 2026-12-06 | T-70 | Odpowiedź 500 funkcji serwerowej zawiera komunikat bazy (np. nazwę ograniczenia klucza obcego) jak przed N7; ekran go nie pokazuje. | otwarta |
| 2026-12-06 | review PR #74 | Odpowiedź 500 przekazuje klientowi komunikat bazy, np. nazwę ograniczenia klucza obcego przy 23503 (lista kontrolna bezpieczeństwa, pkt 7). Karta W-40 wymaga zachowania tego zachowania, więc daję tylko ⚪. W nowym wydaniu warto zwracać ogólny komunikat i kod. (`supabase/functions/update-b2b-order/index.ts:68`) | otwarta |
| 2026-12-06 | review PR #74 | Raport podaje, że types.ts dostał wpis zamien_pozycje_zamowienia_b2b, ale nie pisze, że wpis dodano ręcznie, bez uruchomienia `supabase gen types` (lista kontrolna sh-stack-supabase, pkt 12). Warto to dopisać. (`docs/07-realizacja/T-70.md:111`) | otwarta |
| 2026-12-06 | review PR #74 | Brak testu dla pozycji bez flavorId: funkcja waliduje ilość i cenę, ale null w flavorId odrzuci dopiero ograniczenie NOT NULL tabeli. Warto dodać asercję albo jawną walidację z kodem 22023, żeby kody błędów były spójne. (`supabase/tests/n7_zamowienie_b2b.sql`) | otwarta |
| 2026-12-06 | T-79 | `useB2B.ts:159` (`new Date(o.delivery_date)`) i inne miejsca z czasem urządzenia zostają (odp. 7). | otwarta |
| 2026-12-06 | T-79 | `e2e/fikstury/dane-admin.ts` nadal liczy ±1 dobę w UTC (poza zakresem z ADR-026 pkt 2). | otwarta |
| 2026-12-06 | T-79 | Komentarze w `dzis-utc.test.ts` wskazują stare numery linii hooków w nazwach `describe` (bez zmian, by nie zmieniać nazw istniejących testów). | otwarta |
| 2026-12-06 | review PR #80 | Kryterium 4 wymaga w raporcie git diff seeda i wyniku grep dla e2e/. Raport opisuje je tylko słownie („17 linii zmienionych”, „brak dzisUtc”). Wklej faktyczne wyjście git diff --stat/-U0 supabase/seed.sql i polecenia grep. (`docs/07-realizacja/T-79.md:33`) | otwarta |
| 2026-12-06 | review PR #82 | Akapit o kontrakcie Z7 rozdziela tabelę walidacji w `docs/00-intake/funkcje/W-46.md:135`; wiersz „wybór smaków” wypada poza tabelę. Przenieść akapit pod tabelę. | otwarta |
| 2026-12-06 | intake N9 | Baza nie sprawdza braków liczonych na urządzeniu kierownika (poza zakresem N9). | otwarta |
| 2026-12-06 | intake N9 | Ponowne wysłanie tej samej inwentaryzacji pokazuje „Brak braków”, choć zapotrzebowanie z pierwszego wysłania istnieje (poza zakresem N9). | otwarta |
| 2026-12-06 | intake N9 | Wydawanie produktów suchych w kompletacji logistyki (poza zakresem N9). | otwarta |
| 2026-12-06 | intake N9 | Punkt bez lodów (wszystko sprzedane) nie zapisze inwentaryzacji; ewentualne osobne zlecenie (decyzja właściciela, pytanie 6). | otwarta |

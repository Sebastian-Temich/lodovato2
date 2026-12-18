# Wydanie N16: Dostawę potwierdza odbiorca, kierowca z uprawnieniami logistyka (techniczne)

Zlecenie N16, kamienie M25–M26, zadania T63–T68 i T66.1 (issue #220–#225, #230); ADR-039, ADR-040.
Wymagania W-85–W-88 (`docs/00-intake/specyfikacja.md`, karty `docs/00-intake/funkcje/W-85.md`–`W-88.md`).
Plan: `docs/04-plan/plan.md`. Raporty zadań: `docs/07-realizacja/T-220.md`–`T-225.md` i `T-230.md`. QA
kamienia M25: `docs/08-qa/raport-M25.md`. Po zamknięciu cyklu specyfikacja, karty, plan i ten dokument
przechodzą do `docs/cykle/M17-n16-dostawy-logistyka/`.

N16 ma dwie nowe migracje, nie ma nowych zależności, nowych zmiennych aplikacji, zmian w funkcjach
brzegowych ani zmian w konfiguracji i workflow CI.

## Co zmieniono

Kolejność według merge'a na `main`. Commity zadań na `main` to squash-merge PR. Punkt odniesienia
„przed N16”: `7e9f00b` (rodzic `0985121`, pierwszego commita cyklu).

| Zadanie (issue), PR, commit | Wymagania | Zmiana |
|---|---|---|
| T65 (#221), PR #226, `b951111` | W-88 | Napisy przycisków zawijają się zamiast ucinać (`button.tsx`, `tabs.tsx`); nazwy produktów suchych na tablicy logistyki („Produkt usunięty” bez nazwy) |
| T63 (#220), PR #227, `c6668d7` | W-85 (baza) | Migracja `20261218120000_n16_dostawa_odbiorcy.sql`: `delivery_points.truck_id`, `zaladuj_z_kierowca`, `potwierdz_dostawe_odbiorcy`, straże stanów, odmowa starych ścieżek, naprawa załadunków bez kierowcy |
| T66 (#223), PR #231, `729e954` | W-86 (baza) | Migracja `20261218132957_n16_kierowca_logistyka.sql`: `private.ma_uprawnienia_logistyki`, polityki i straże panelu logistyki dla kierowcy, trzy RPC, matryca widoków kierowcy |
| T64 (#222), PR #232, `d7bc32d` | W-85 (ekrany) | Okno „Załaduj na auto” z wyborem kierowcy; „Dostawy” odbiorcy z sekcjami „W drodze” i „Historia” (`DostawyOdbiorcy.tsx`); przystanek kierowcy bez potwierdzenia i podpisu |
| QA M25, PR #233, `7655a34` | O-1–O-5 | Raport `docs/08-qa/raport-M25.md`, test `e2e/qa/M25-dostawa-tylko-odbiorcy.spec.ts` |
| T66.1 (#230), PR #234, `a15e5a0` | W-86 (ekrany) | „Trasy” wszystkich kierowców z filtrem „Kierowca” (`useTrasyKierowcow`) |
| T67 (#224), PR #235, `18f41e0` | W-87 | Kolumna „Dostarczone” (7 dni) i znacznik „Czeka na potwierdzenie odbiorcy od N dni” na tablicy logistyki |
| T68 (#225) | O-8 | Instrukcje ról, nowe zrzuty, dokumentacja techniczna, ten dokument i dokument produktowy |

### Dostawa (ADR-039)

| Element | Przed N16 | Po N16 |
|---|---|---|
| „Załaduj” zamówienia B2B | `zaladuj_zamowienie_b2b` na auto logistyka, potem osobne okno „Przypisz do kierowcy” (można je było zamknąć bez kierowcy) | Jedno okno „Załaduj na auto” z listą „Kierowca”; `zaladuj_z_kierowca` w jednej transakcji: ruch z mroźni na auto kierowcy, zlecenie, przystanek z `truck_id`, stan `in_route`. `zaladuj_zamowienie_b2b` odmawia |
| Zapotrzebowanie punktu | `skompletuj_zapotrzebowanie`, potem `przypisz_trase` | Bez zmiany przebiegu; `przypisz_trase` zapisuje `truck_id` |
| Potwierdzenie dostawy | Kierowca: `potwierdz_dostawe` z podpisem, częściowa i nieudana dostawa; potem odbiorca `potwierdz_odbior` | Wyłącznie odbiorca: `potwierdz_dostawe_odbiorcy` (towar z auta do odbiorcy, przystanek i zamówienie `delivered`). `potwierdz_dostawe` odmawia; `potwierdz_odbior` tylko odbiorca i tylko dla przystanków dostarczonych przed N16 |
| Pilnowanie stanów | Polityki i straże N5, N6, N13 | Dodatkowo trigger `straz_n16_statusu_przystanku`; `straz_zamowien_b2b` i `straz_zapotrzebowan_punktu` nie przepuszczają `delivered` od logistyki i kierowcy |
| Ekran odbiorcy | „Dostawy do potwierdzenia” po dostawie kierowcy, „Potwierdź odbiór” | „W drodze” od załadunku z „Potwierdzam dostawę” i oknem Z1; „Historia” 30 dni; komunikaty z `KOMUNIKAT_DOSTAWY` |
| Ekrany kierowcy | „POTWIERDŹ DOSTAWĘ”, „Dostarczono w całości”, „Częściowa dostawa”, „Nie dostarczono”, podpis | Przystanek: odbiorca, pozycje, „Nawiguj”; bez przycisków potwierdzenia i pola podpisu |

Jednorazowa naprawa w migracji: zamówienia B2B `in_route` bez przystanku wracają do `ready_for_dispatch`,
a ich towar na aucie trafia do `private.zaladunki_bez_kierowcy`. Ponowne „Załaduj” przenosi go ze starego
auta na auto wybranego kierowcy, bez drugiego wydania z mroźni.

### Kierowca z uprawnieniami logistyka (ADR-040)

| Element | Po N16 |
|---|---|
| Funkcja roli | `private.ma_uprawnienia_logistyki(uuid)`: `logistics` albo `driver`; SQL, `STABLE`, `SECURITY DEFINER`, `EXECUTE` tylko `authenticated` |
| Polityki | 21 polityk panelu logistyki zmienionych przez `alter policy` (nazwa, polecenie i rola bez zmian) i nowa „Logistics view all delivery items (N16)”. Macierz RLS: 18 komórek `driver` z „nie” na „tak” (`supabase/tests/rls_macierz.sql`) |
| Straże | `straz_zamowien_b2b`, `straz_zapotrzebowan_punktu`, `straz_rezerwacji_klienta`: gałąź logistyka obejmuje kierowcę, bez przejść do `delivered` |
| RPC | `skompletuj_zapotrzebowanie`, `przypisz_trase`, `lista_kierowcow`: kontrola roli przez nową funkcję; `lista_kierowcow` zwraca też logistyków z autem |
| Matryca widoków | Każda para (widok panelu `logistyka`, `driver`) włączona jednorazowo, wpis w historii bez autora; liczba par bez zmian (74) |
| Role | `user_roles` bez zmian: `driver` i `logistics` zostają osobnymi rolami |
| Ekrany | „Kompletacja” kierowcy ze wszystkimi przyciskami; „Trasy” wszystkich kierowców z filtrem „Kierowca” (domyślnie „Wszyscy kierowcy”); „Auto” tylko własne auto |

### Tablica logistyki (W-87, W-88)

| Element | Po N16 |
|---|---|
| Kolumny | „Do przyjęcia”, „Do spakowania”, „Do załadunku”, „W trasie”, „Dostarczone”; siatka `md:2`, `xl:3`, `2xl:5` kolumn |
| „Dostarczone” | Zamówienia B2B i zapotrzebowania potwierdzone przez odbiorcę w ostatnich 7 dniach (`useZamowieniaDostarczone`), karta z „Potwierdzono DD.MM GG:MM”, bez przycisków |
| Znacznik czekania | Karta „W trasie” od 2 pełnych dób od utworzenia otwartego przystanku: „Czeka na potwierdzenie odbiorcy od N dni” |
| Przyciski | `whitespace-normal` w `button.tsx` i `tabs.tsx`: napis się zawija; test `e2e/wyglad/W-88-przyciski.spec.ts` sprawdza każdy widok każdej roli w 390, 900 i 1280 px |

### Zmiany na żywo

N16 nie dodaje tabel do publikacji Realtime. `src/lib/naZywo.ts` dostał klucz `incoming-deliveries` przy
`b2b_orders`, żeby załadunek i potwierdzenie odświeżały „Dostawy” odbiorcy.

## Instrukcje i zrzuty (T68)

| Plik | Zmiana |
|---|---|
| `docs/uzytkownik/logistyka.md` | „Kompletacja”: 5 kolumn, okno „Załaduj na auto”, znacznik czekania, „Dostarczone”; „Auto” i „Trasy” bez potwierdzania; „Trasy” wszystkich kierowców z filtrem; zmiany na żywo i komunikaty |
| `docs/uzytkownik/kierowca.md` | Uprawnienia logistyka; „Kompletacja” z załadunkiem; „Trasy” z filtrem; „Wydaj towar odbiorcy” zamiast potwierdzania; usunięte dostawy częściowe, nieudane i podpis |
| `docs/uzytkownik/klient-b2b.md`, `punkt-sprzedazy.md` | „Dostawy”: „W drodze”, „Potwierdzam dostawę”, okno Z1, „Historia” 30 dni, komunikaty W-85 |
| `docs/uzytkownik/administrator.md`, `prezes.md`, `README.md` | Stan „Dost.” tylko dla starych dostaw, korekta po pomyłce, uprawnienia kierowcy, główny przebieg |
| `e2e/zrzuty/` | Dwa dodatkowe zrzuty Kompletacji (`widoki.ts`, testy w `zrzuty.spec.ts`, bez zapisu w bazie): okno „Załaduj na auto” (`OKNO_ZALADUNKU`) i cała tablica w oknie 1600 px z 5 kolumnami (`TABLICA_KOMPLETACJI`, zrzut całej strony); `przygotuj-dane.sql` cofa załadunek przystanku DP1 o 3 dni, żeby karta „W trasie” miała znacznik czekania |
| `docs/uzytkownik/zrzuty/` | Komplet z artefaktu `zrzuty-dokumentacji`: 25 zrzutów zmienionych przez N16 (Kompletacja, Trasy, Dostawy, widoki punktu), nowe `logistyka/kompletacja_zaladuj.png` i `logistyka/kompletacja_kolumny.png` |

Wynik i przegląd masek: raport `docs/07-realizacja/T-225.md`, sekcja „Co zrobiono”.

## Granice N16 (scenariusz O-8)

Sprawdzenie: `git diff --name-status 7e9f00b 392f540` (`392f540` = `main` przy starcie T68). Samo T68
dodaje do tego pliki z tabeli „Instrukcje i zrzuty”, `docs/techniczna/`, `README.md`, dwa dokumenty wydania
i raport `T-225.md`.

| Sprawdzenie | Wynik |
|---|---|
| `git diff --name-status --diff-filter=MDR 7e9f00b 392f540 -- supabase/migrations` | Pusty: istniejące migracje bez zmian, tylko dwa nowe pliki (`A`) |
| `git diff --stat 7e9f00b 392f540 -- package.json pnpm-lock.yaml pnpm-workspace.yaml` | Pusty: bez nowych zależności i zmian wersji |
| `git diff --stat 7e9f00b 392f540 -- supabase/config.toml` | Pusty: porty bez zmian |
| To samo dla `.github`, `scripts`, `supabase/functions`, `index.html`, `.env.example`, `playwright.config.ts`, konfiguracji Vite, Vitest, ESLint, Tailwind i TypeScript | Pusty |
| `git diff --stat 85a79c6 392f540 -- src e2e tests supabase scripts .github package.json pnpm-lock.yaml playwright.config.ts docs/uzytkownik docs/techniczna` | Pusty: ostatni PR zadania (T67) ma kod równy `main` przy starcie T68 |

### Pliki zadań

**T65:** `src/components/ui/button.tsx`, `src/components/ui/tabs.tsx`,
`src/components/logistics/LogisticsPickingQueue.tsx`, `src/components/admin/AdminAdjustment.tsx`; testy
`src/components/logistics/NazwyBrakow.test.tsx` (nowy), `src/components/logistics/KompletacjaKolumny.test.tsx`,
`e2e/wyglad/W-88-przyciski.spec.ts` (nowy).

**T63:** `supabase/migrations/20261218120000_n16_dostawa_odbiorcy.sql`, `src/integrations/supabase/types.ts`;
testy pgTAP `supabase/tests/n16_dostawa_odbiorcy.sql` (nowy), `katalog.sql`, `l2_wydanie_zapotrzebowan.sql`,
`n12_numer_zamowienia.sql`, `n7_dostawy.sql`, `n7_wydanie_trasy.sql`, `rls_dostawy_odbior.sql`,
`rls_logistyka_b2b.sql`, `rls_luki.sql`; e2e `e2e/lancuch/lancuch.spec.ts`,
`e2e/operacje/F-17-logistyka-auto.spec.ts`, `F-18-kierowca-trasa.spec.ts`, `W-72-w-trasie.spec.ts`,
`e2e/pos-b2b/F-23-potwierdzanie-odbioru-dostaw.spec.ts`.

**T66:** `supabase/migrations/20261218132957_n16_kierowca_logistyka.sql`; testy pgTAP
`supabase/tests/n16_kierowca_logistyka.sql` (nowy), `000_smoke.sql`, `katalog.sql`, `n10_braki_suche.sql`,
`n13_uprawnienia.sql`, `n7_wydanie_trasy.sql`, `rls_dostawy_odbior.sql`, `rls_logistyka_b2b.sql`,
`rls_luki.sql`, `rls_macierz.sql`, `rls_wlasnosc.sql`.

**T64:** `src/components/dostawy/DostawyOdbiorcy.tsx` (nowy), `src/components/b2b/IncomingDeliveries.tsx`,
`src/components/pos/IncomingDeliveries.tsx`, `src/components/driver/DeliveryDetail.tsx`,
`src/components/logistics/LogisticsDriverRoute.tsx`, `LogisticsPickingQueue.tsx`, `LogisticsVehicle.tsx`,
`src/hooks/useDeliveries.ts`, `useIncomingDeliveries.ts`, `useLogistics.ts`, `src/lib/naZywo.ts`; testy
`src/components/b2b/IncomingDeliveries.test.tsx` i `src/components/pos/IncomingDeliveries.test.tsx` (nowe),
`DeliveryDetail.test.tsx`, `LogisticsPickingQueue.test.tsx`, pięć plików w `tests/jednostkowe/`
(`dostawy-bledy-zapisu`, `dostawy-operacje`, `l2-kompletacja-zapotrzebowan`, `potwierdzenia-akcji`,
`wydanie-trasy-operacje`), `e2e/dostawy/W-85-dostawy-odbiorcy.spec.ts` (nowy), `e2e/fikstury/dane-pos-b2b.ts`,
`e2e/pos-b2b/nawigacja.ts` i siedem specyfikacji e2e starego przebiegu dostawy.

**T66.1:** `src/components/logistics/LogisticsDriverRoute.tsx`, `src/hooks/useDeliveries.ts`,
`src/hooks/useLogistics.ts`; testy `tests/jednostkowe/w86-kierowca-panel.test.tsx`,
`e2e/operacje/W-86-kierowca.spec.ts` i `e2e/wspolne/trasy.ts` (nowe), cztery specyfikacje e2e tras.

**T67:** `src/components/logistics/LogisticsPickingQueue.tsx`, `src/hooks/useLogistics.ts`; testy
`KompletacjaKolumny.test.tsx`, `LogisticsPickingQueue.test.tsx`, `tests/integracja/dostarczone-historia.test.ts`
i `e2e/operacje/W-87-dostarczone.spec.ts` (nowe).

**T68:** `docs/uzytkownik/` (instrukcje i zrzuty), `e2e/zrzuty/` (`widoki.ts`, `zrzuty.spec.ts`,
`przygotuj-dane.sql`), `docs/techniczna/` (`README.md`, `architektura.md`, `baza-i-rls.md`, `migracje.md`,
`role-i-matryca.md`, `testy-i-ci.md`, `wdrozenie-i-przekazanie.md`, `zmiany-na-zywo.md`), `README.md`,
`docs/wydanie/techniczna/wydanie-N16.md`, `docs/wydanie/produktowa/N16.md`.

Każde zadanie ma też raport `docs/07-realizacja/T-NR.md`.

### Porównanie z „Zakresem autoryzacji” planu

| Pliki | Ocena |
|---|---|
| Migracje, ekrany, hooki i nowe testy z kolumny „Pliki” planu | W zakresie |
| Testy pgTAP poza listą T63: `l2_wydanie_zapotrzebowan.sql`, `n12_numer_zamowienia.sql`, `rls_luki.sql` | Poza listą issue, ta sama przyczyna (stara ścieżka dostawy odmawia). Decyzja w `T-220.md` |
| Testy pgTAP T66 poza `rls_macierz.sql` i `katalog.sql` | Asercje „kierowca nie może” zmienione na nową regułę; decyzja w `T-223.md` |
| Specyfikacje e2e starego przebiegu dostawy (T63, T64, T66.1) | Plan dopuszcza zmianę testów, które opisywały potwierdzenie przez kierowcę; decyzje w raportach zadań |
| `src/components/admin/AdminAdjustment.tsx` (T65) | W zakresie W-88 (ikony przycisków); decyzja w `T-221.md` |

### Pozostałe pliki w diffie (nie z zadań)

| Pliki | Skąd |
|---|---|
| `docs/00-intake/` (z kartami W-85–W-88), `docs/04-plan/` (z ADR-039, ADR-040), `docs/06-zadania/`, wiersze N16 w `AGENTS.md` | Etapy zlecenia, PR #217, #218, #219, #229 |
| `docs/08-qa/` | QA M25, PR #233 |
| `docs/cykle/M16-n15-dokumentacja/` i usunięcie tych plików z `docs/00-intake/`, `docs/04-plan/`, `docs/06-zadania/`, `docs/08-qa/`, `docs/wydanie/`; `docs/konfiguracja.md`; szablony `DoD.md` | Start cyklu `0985121`: przeniesienie dokumentów N15 bez zmiany treści |
| `CHANGELOG.md`, `docs/Projekt.md`, `docs/historia.md`, `docs/decyzje.md`, `docs/metryki.md`, `docs/backlog-drobne.md`, `docs/06-zadania/index.md` | Pliki wspólne orkiestratora |

## Testy i CI

Źródło: `gh pr view NR --json headRefOid,mergeCommit,statusCheckRollup` i `gh run view RUN --json jobs`.

| Zadanie | PR | Ostatni commit PR | CI | SH |
|---|---|---|---|---|
| T65 (#221) | #226 | `9fde9d5` | 50303887309: `e2e` czerwony (1 test, niżej), reszta zielona, `baza` pominięta; review PASS na `7f072ad` z zielonym 50300345059 | 50303889064 |
| T63 (#220) | #227 | `b3da12b` | 50301900666 zielony, z `baza` | 50301900663 |
| T66 (#223) | #231 | `bd84e3c` | 50309344655 zielony, z `baza` | 50309344702 |
| T64 (#222) | #232 | `2f3c890` | 50316735094 zielony, `baza` pominięta | 50316735043 |
| QA M25 | #233 | `300724f` | 50336753014 zielony, `baza` pominięta | nie dotyczy |
| T66.1 (#230) | #234 | `79b1123` | 50353379622 zielony, `baza` pominięta | 50353379740 |
| T67 (#224) | #235 | `85a79c6` | 50356278795 zielony, `baza` pominięta | 50356278825 |

„Zielony” oznacza joby `lint`, `typecheck`, `test`, `build`, `audit`, `integracja` i `e2e`. Job `baza`
działał w PR z migracjami (T63, T66): reset od zera, pgTAP, `db lint`, typy.

**Czerwony `e2e` w końcowym przebiegu T65:** 394 testy zielone, 1 czerwony:
`W-88/K1: PREZES, panel /warehouse` w webkit (`e2e/wyglad/W-88-przyciski.spec.ts:156`). Ten sam test był
zielony w przebiegu 50300345059 na `7f072ad` i w przebiegach kolejnych PR (T63, T66, T64, QA, T66.1, T67),
które uruchamiały cały `e2e` na kodzie z T65. Ostatni zielony przebieg na kodzie równym `main`:
50356278795 (PR #235).

**Baza:** `shctl db test` po T66: 29 plików, 2787 asercji (`T-223.md`); nowe pliki
`n16_dostawa_odbiorcy.sql` (53 asercje) i `n16_kierowca_logistyka.sql` (47).

Lokalnie na gałęzi T68:

| Komenda | Wynik | Przed N16 (`wydanie-N15.md`) |
|---|---|---|
| `pnpm lint:prog` | 134 błędy, próg 143 | 140 |
| `pnpm typecheck` | zielone | zielone |
| `pnpm test` | 80 plików, 1027 testów | 76 plików, 1018 testów |
| `pnpm build` | zielony | zielony |

## Migracje

| Plik | Co robi | Zgodność wstecz |
|---|---|---|
| `20261218120000_n16_dostawa_odbiorcy.sql` | Kolumna `delivery_points.truck_id` z indeksem; tabela `private.zaladunki_bez_kierowcy`; funkcje `zaladuj_z_kierowca`, `potwierdz_dostawe_odbiorcy`, `private.straz_statusu_przystanku`, `private.napraw_zaladunki_bez_kierowcy`; nowe treści `straz_zamowien_b2b`, `straz_zapotrzebowan_punktu`, `potwierdz_dostawe`, `potwierdz_odbior`, `zaladuj_zamowienie_b2b`, `przypisz_trase`; trigger `straz_n16_statusu_przystanku`; jednorazowa naprawa | Kolumna dopuszcza `NULL`, sygnatury i typy wyniku starych funkcji bez zmian. Stara aplikacja działa, ale jej „Załaduj” bez kierowcy i potwierdzenie kierowcy dostają czytelną odmowę (zamierzona zmiana reguły, W-85 R5, R7) |
| `20261218132957_n16_kierowca_logistyka.sql` | `private.ma_uprawnienia_logistyki`, `private.n16_wlacz_widoki_kierowcy`; `alter policy` 21 polityk, nowa polityka odczytu `delivery_items`; nowe treści trzech straży i trzech RPC; włączenie widoków kierowcy w matrycy | Tylko rozszerzenie uprawnień; tabele, kolumny, sygnatury bez zmian |

Lista wszystkich migracji z cofnięciem: `docs/techniczna/migracje.md`.

## Uruchomienie i wdrożenie

Uruchomienie lokalne bez zmian: `README.md`, „Uruchomienie”, albo `docs/techniczna/uruchomienie.md`. Po
przejściu na N16 trzeba wykonać nowe migracje: `shctl db reset --projekt lodovato` (od zera, z seedem) albo
`shctl db migrate --projekt lodovato`.

N16 niczego nie wdraża. Kod trafia do Lovable przez synchronizację z GitHubem, a publikuje go wyłącznie
właściciel po osobnej decyzji.

- **Stara baza w chmurze nie ma migracji N16.** Aplikacja z N16 nie ma tu zapisu zapasowego: „Załaduj”
  zamówienia hurtowego (`zaladuj_z_kierowca`) i potwierdzenie dostawy (`potwierdz_dostawe_odbiorcy`)
  kończą się błędem, a „Trasy” i kolumna „Dostarczone” pokazują dane według starych polityk. Publikacja
  wersji z N16 wymaga najpierw obu migracji w bazie docelowej (droga: `docs/techniczna/wdrozenie-i-przekazanie.md`).
- Kolejność przy wdrożeniu na bazę z danymi: kopia bazy, migracja `20261218120000` (z naprawą zamówień
  `in_route` bez przystanku), migracja `20261218132957`, publikacja aplikacji. Aplikacja sprzed N16 na nowej
  bazie nie załaduje zamówienia hurtowego i nie potwierdzi dostawy przez kierowcę, więc okno między migracją
  a publikacją trzeba skrócić do minimum.
- Po migracji: przystanki sprzed N16 w stanie „dostarczone, niepotwierdzone” są w „W drodze” odbiorcy i
  potwierdza je `potwierdz_odbior` (bez ruchu towaru, bo był przy dostawie).
- Administrator sprawdza w „Uprawnieniach”, czy włączone widoki kierowcy mu odpowiadają (migracja włącza
  wszystkie widoki panelu Logistyki).

## Cofnięcie

Cofnięcie zmienia regułę biznesową z powrotem (dostawę znów potwierdza kierowca), więc wymaga decyzji
właściciela i zawsze obejmuje razem aplikację i bazę: aplikacja sprzed N16 na bazie N16 nie załaduje
zamówienia hurtowego ani nie potwierdzi dostawy, a aplikacja N16 na bazie sprzed N16 nie ma funkcji
`zaladuj_z_kierowca` i `potwierdz_dostawe_odbiorcy`. Wyjątki (osobne cofnięcie bez bazy) są w tabeli „Tylko
część”. Istniejących plików migracji się nie usuwa ani nie zmienia: bazę cofają nowe migracje. Commity
zadań to squash-merge, więc `git revert SHA` bez `-m`.

**Całe N16**, w jednym PR, w tej kolejności:

1. Kopia bazy docelowej (właściciel), przed jakąkolwiek migracją.
2. `git rm e2e/qa/M25-dostawa-tylko-odbiorcy.spec.ts` (test QA z PR #233, `7655a34`; usuwamy sam plik, bo
   revert `7655a34` cofnąłby też raport QA).
3. `git revert 18f41e0` (T67: kolumna „Dostarczone” i znacznik).
4. `git revert a15e5a0` (T66.1: „Trasy” wszystkich kierowców).
5. `git revert d7bc32d` (T64: ekrany „Załaduj na auto” i „Dostawy” odbiorcy).
6. Pliki e2e zmienione przez T63 wracają do stanu sprzed N16, bo po kroku 9 stary przebieg znów działa:
   `git checkout 7e9f00b -- e2e/lancuch/lancuch.spec.ts e2e/operacje/F-17-logistyka-auto.spec.ts
   e2e/operacje/F-18-kierowca-trasa.spec.ts e2e/operacje/W-72-w-trasie.spec.ts
   e2e/pos-b2b/F-23-potwierdzanie-odbioru-dostaw.spec.ts`.
7. Nowa migracja `supabase/migrations/RRRRMMDDGGMMSS_n16_cofniecie_kierowcy.sql` według nagłówka
   `20261218132957_n16_kierowca_logistyka.sql`, „Cofnięcie”: warunki polityk z migracji źródłowych (`alter
   policy … using/with check` z `has_role(…, 'logistics')`), `drop policy if exists "Logistics view all
   delivery items (N16)" on public.delivery_items`, treści `straz_zamowien_b2b`, `straz_zapotrzebowan_punktu`
   i `przypisz_trase` z `20261218120000`, `straz_rezerwacji_klienta` z N3, `skompletuj_zapotrzebowanie` i
   `lista_kierowcow` z N7, na końcu `drop function` `private.ma_uprawnienia_logistyki(uuid)` i
   `private.n16_wlacz_widoki_kierowcy()`. Matrycy widoków nie cofa się migracją: administrator wyłącza
   widoki kierowcy na ekranie „Uprawnienia”.
8. Nowa migracja `RRRRMMDDGGMMSS_n16_cofniecie_dostawy.sql` (późniejsza niż z kroku 7) według nagłówka
   `20261218120000_n16_dostawa_odbiorcy.sql`: `straz_zamowien_b2b` z N13, `straz_zapotrzebowan_punktu` z N6,
   `drop trigger if exists straz_n16_statusu_przystanku on public.delivery_points`, `potwierdz_dostawe` z N7,
   `potwierdz_odbior` z N7 (`drop` i `create`, bo wraca `SECURITY INVOKER`; granty jak w N7),
   `zaladuj_zamowienie_b2b` z N12, `przypisz_trase` z N7. Kolumna `truck_id`, tabela
   `private.zaladunki_bez_kierowcy` i funkcje `zaladuj_z_kierowca`, `potwierdz_dostawe_odbiorcy`,
   `private.straz_statusu_przystanku`, `private.napraw_zaladunki_bez_kierowcy` zostają do kolejnego
   wydania (expand/contract). Naprawionych zamówień nie cofamy: wróciły na tablicę, co jest stanem
   poprawnym.
9. Testy pgTAP: `git rm supabase/tests/n16_dostawa_odbiorcy.sql supabase/tests/n16_kierowca_logistyka.sql`,
   potem `git checkout 7e9f00b --` dla plików z „Pliki zadań” T63 i T66 w `supabase/tests/` poza
   `katalog.sql`. W `katalog.sql` zostają wpisy obiektów, które cofnięcie zostawia (kolumna, tabela, cztery
   funkcje z kroku 8), a reszta wraca do stanu z `7e9f00b`.
10. `src/integrations/supabase/types.ts` zostaje w wersji N16: kolumna i funkcje, które opisuje, zostają w
    bazie.
11. Lokalnie `shctl db reset --projekt lodovato`, `shctl db test --projekt lodovato`, `pnpm typecheck`,
    `pnpm test`; PR z pełnym CI (zmiana w `supabase/` uruchamia `baza`).
12. Na produkcji migracje z kroków 7 i 8 wykonuje właściciel, potem publikuje aplikację.

Kolejność kroków 3–5 jest ważna: T67 i T66.1 zmieniają pliki T64 (`LogisticsPickingQueue.tsx`,
`useLogistics.ts`, `LogisticsDriverRoute.tsx`). Każdy rewert zgłasza konflikt na raporcie
`docs/07-realizacja/T-NR.md`, bo `shctl task close` dopisał w nim numer PR: raport zostawiamy (`git add`,
potem `git revert --continue`). Kolejność ustalono z list plików commitów (`git show --name-status`);
próbnych rewertów, migracji cofających i testów po cofnięciu nie uruchamiano.

Potem w tym samym PR poprawia się instrukcje ról (`docs/uzytkownik/`: logistyka, kierowca, klient-b2b,
punkt-sprzedazy, administrator, prezes, `README.md`), zrzuty (workflow „Zrzuty”), `docs/techniczna/`
(`baza-i-rls.md`, `role-i-matryca.md`, `architektura.md`, `migracje.md`, `zmiany-na-zywo.md`) i wiersze
N16 w `AGENTS.md` i `README.md`.

**Tylko część:**

| Co cofnąć | Jak |
|---|---|
| Sama kolumna „Dostarczone” i znacznik (T67) | `git revert 18f41e0`; bez bazy |
| Same „Trasy” wszystkich kierowców (T66.1) | `git revert a15e5a0` (po T67 albo z ręcznym rozwiązaniem konfliktu w `useLogistics.ts`); bez bazy. Kierowca widzi wtedy na ekranie tylko swoją trasę, choć RLS dalej daje mu wszystkie |
| Same uprawnienia kierowcy w bazie (T66) | Kroki 7, 9 (tylko pliki T66) i 11; aplikacja może zostać, ale kierowca dostanie odmowy w „Kompletacji” i pustą listę „Trasy” innych kierowców |
| Same przyciski (T65) | `git revert b951111`; bez bazy. Wraca ucinanie napisów W-88 |
| Treść instrukcji roli | Popraw plik w `docs/uzytkownik/`; bez zmiany kodu |
| Pomyłkowe potwierdzenie jednej dostawy | Bez cofania w aplikacji (W-85 Z3): administrator poprawia stany korektą |

## Znany stan

- Na starej bazie w chmurze N16 nie działa (sekcja „Uruchomienie i wdrożenie”).
- `SignatureCanvas` i kolumny podpisu zostały w kodzie i bazie, ale żaden ekran ich nie używa (`T-222.md`).
- Status „Dostarczone częściowo” (B2B) i „Dost.” (rejestr tras) pokazują już tylko dane sprzed N16; nowych
  takich stanów aplikacja nie tworzy.
- Lista kierowców w oknach i filtrze „Kierowca” nie odświeża się na żywo (jak przed N16).
- Zapotrzebowanie punktu nadal ładuje się na auto logistyka („Załaduj na pojazd”) i dopiero potem trafia do
  kierowcy przez „Przypisz do kierowcy”; logistyk bez auta dostaje „Brak przypisanego pojazdu”.
- Test `W-88/K1` (prezes, `/warehouse`, webkit) był raz czerwony w końcowym przebiegu PR #226; później
  zielony we wszystkich pełnych przebiegach `e2e`.

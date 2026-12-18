# Plan: N16 Dostawy i wspólny panel logistyki

Źródło: `docs/00-intake/specyfikacja.md` w rewizji `02db64a`. Wymagania przywołujemy numerami `W-NN`.
Etap `04-plan`: krótka architektura i plan kamieni milowych w jednym dokumencie. Zadania rozpisuje
etap `06-zadania` (`docs/06-zadania/zadania.yaml`).

Kolejny cykl (`M17-n16-dostawy-logistyka`): plan opisuje zmianę względem architektury po N15
(`docs/cykle/M16-n15-dokumentacja/04-plan/plan.md` i wcześniejsze cykle). Numeracja: ADR-039–040,
kamienie M25–M26, zadania T63–T68 (N15 skończyło na ADR-038, M24, T62).

Decyzje właściciela (2026-12-18): dostawę potwierdza wyłącznie odbiorca (klient B2B albo punkt
sprzedaży) przyciskiem „Potwierdzam dostawę”, bez podpisu i bez kliknięć kierowcy i logistyka;
odpowiedzi 1–6 na pytania intake „tak” poza 4: kierowca widzi i robi wszystko, co logistyk, także na
tablicy, „Auto” i „Trasy” zostają osobno; specyfikacja zaakceptowana z założeniami Z1–Z9.

## Architektura

Krótko: tyle, ile potrzeba do rozpisania zadań. Szczegóły w ADR-039 i ADR-040.

### Moduły i punkty wejścia

| Moduł / funkcja | Punkt wejścia (strona, trasa, komenda, endpoint) | Design (pliki) | Wymagania |
|---|---|---|---|
| „Załaduj” z wyborem kierowcy | Tablica `/logistics?widok=kompletacja` (`LogisticsPickingQueue.tsx`), okno z listą kierowców; RPC `zaladuj_z_kierowca` (ADR-039 pkt 2) | Kanban logistyki designu v2: `docs/cykle/M13-n12-id-design-uprawnienia/00-intake/zrodla/design-v2/` (karty i okna v2); okno wyboru: brak ramki, styl `AssignDriverModal.tsx` | W-85 |
| „Dostawy” klienta B2B | `/b2b?widok=dostawy` (`src/components/b2b/IncomingDeliveries.tsx`, `useIncomingDeliveries.ts`): „W drodze” z „Potwierdzam dostawę” i oknem Z1, „Historia” 30 dni; RPC `potwierdz_dostawe_odbiorcy` | Listy dostaw v2 (jak wyżej), okno potwierdzenia: brak ramki, Z1 | W-85 |
| „Dostawy” punktu sprzedaży | `/pos?widok=dostawy` (`src/components/pos/IncomingDeliveries.tsx`), ta sama sekcja i RPC | Jak wyżej | W-85 |
| Przystanek bez potwierdzenia i podpisu | „Trasy” i „Auto” w `/logistics` (`LogisticsDriverRoute.tsx`, `LogisticsVehicle.tsx`, `src/components/driver/DeliveryDetail.tsx`) | Bez zmian designu: usunięcie przycisku i pola podpisu | W-85 |
| Kierowca z panelem logistyka | `/logistics` dla roli `driver` (`src/lib/widoki.ts` bez zmian rejestru), matryca `uprawnienia_widokow` (migracja), „Trasy” wszystkich kierowców z filtrem (ADR-040 pkt 6) | Bez zmian (ten sam panel) | W-86 |
| Kolumna „Dostarczone” | Tablica `/logistics?widok=kompletacja`, piąta kolumna po „W trasie” (`LogisticsPickingQueue.tsx`, hook danych tablicy w `useLogistics.ts`), znacznik „Czeka na potwierdzenie odbiorcy od N dni” na „W trasie” | Kanban v2 (kropka, nazwa, licznik), zielony token sukcesu (Z7) | W-87 |
| Przyciski bez uciętego tekstu | `src/components/ui/button.tsx` (zawijanie zamiast `whitespace-nowrap`, Z8–Z9), etykiety w `PanelRejestracji.tsx` i na tablicy; każdy widok z `src/lib/widoki.ts` | Przyciski v2 (wielkie litery zostają, Z9) | W-88 |
| Nazwa produktu zamiast identyfikatora | Karta punktu na tablicy (`LogisticsPickingQueue.tsx:388-397`), wzorzec nazw z `ShortageView.tsx`, „Produkt usunięty” | Bez zmian designu | W-88 |

### Model danych

Zasada bez zmian: migracje zgodne wstecz (expand/contract), istniejących plików migracji nie
zmieniamy. Dwie migracje N16:

- `<ts>_n16_dostawa_odbiorcy.sql` (ADR-039): kolumna `delivery_points.truck_id` (opcjonalna); funkcje
  `zaladuj_z_kierowca` i `potwierdz_dostawe_odbiorcy` (SECURITY DEFINER z kontrolą wołającego);
  `create or replace` `przypisz_trase` (zapis auta), `zaladuj_zamowienie_b2b` i `potwierdz_dostawe`
  (odmowa), `potwierdz_odbior` (tylko odbiorca); straże zamówień B2B i zapotrzebowań bez przejścia
  logistyka do „dostarczone”, nowa straż statusu przystanku; jednorazowa naprawa zamówień „W trasie”
  bez przystanku (powrót do „Do załadunku”, tabela `private.zaladunki_bez_kierowcy`).
- `<ts>_n16_kierowca_logistyka.sql` (ADR-040): funkcja `private.ma_uprawnienia_logistyki`, polityki,
  straże i funkcje panelu logistyki dla kierowcy, odczyt `delivery_items` wszystkich tras, matryca
  kierowcy w panelu logistyki.

Historia „Dostarczone” (7 dni) i „Dostawy” odbiorcy (30 dni) to filtry zapytań po
`recipient_confirmed_at`; czas załadunku dla znacznika „Czeka na potwierdzenie odbiorcy od N dni”
(W-87 R5, Z6) to `delivery_points.created_at` (przystanek tworzą „Załaduj” i `przypisz_trase`); nic nie jest usuwane (W-87 R3). Zmiany na żywo: `delivery_points` i
`b2b_orders` w publikacji i mapie `src/lib/naZywo.ts` (ADR-033; zadanie sprawdza, czy już są).

### Integracje

Brak nowych.

### Bezpieczeństwo

- Potwierdzenie dostawy tylko przez odbiorcę lokalizacji przystanku (klient B2B tej lokalizacji,
  kierownik punktu z rolą `pos_leader`); kierowca, logistyk, administrator i prezes dostają odmowę
  (ADR-039 pkt 3, 5). Zwykły UPDATE statusu przystanku i zamówienia z aplikacji jest blokowany strażami
  (ADR-039 pkt 4), ruch towaru robi tylko funkcja bazy.
- Kierowca dostaje uprawnienia logistyka do danych panelu logistyki (ADR-040); inne role bez zmian.
  Testy uprawnień pozytywne i negatywne dla każdej roli (pgTAP, ADR-039 pkt 8, ADR-040 pkt 7).
- Dane osobowe: bez nowych pól; podpisy sprzed N16 zostają w bazie. Testy, dokumenty i zrzuty bez
  haseł, PIN-ów i adresów kont z seeda i `docs/tested_users.md`.
- Sekrety: bez nowych.

### Środowiska i droga na produkcję

| Środowisko | Opis w tym projekcie |
|---|---|
| LOCAL | `shctl db` (porty 55521–55529), bez zmian |
| PREVIEW | Brak (bez zmian, ADR-002) |
| STAGING | Przy produkcji, razem z właścicielem (decyzja 2026-12-14); N16 nic nie wdraża |
| PROD | Bez dostępu agentów; produkcja w Lovable i stara baza w chmurze bez zmian |

Migracje N16 działają tylko lokalnie i w CI (job `baza`, `e2e`, `integracja`). Odstępstwa od
`proces-v1.md`: jak w poprzednich cyklach (ADR-002).

### Decyzje

- ADR-039 Dostawę potwierdza odbiorca: „Załaduj” z kierowcą, jedna funkcja potwierdzenia, straże
  statusów, naprawa utkniętych zamówień.
- ADR-040 Kierowca z uprawnieniami logistyka: jedna funkcja roli w bazie, matryca, „Trasy” wszystkich.
- Obowiązują: ADR-013 i ADR-014 (granty i kontrola wołającego), ADR-025 (dzień w `Europe/Warsaw`),
  ADR-031 (matryca), ADR-032 (design v2), ADR-033 (zmiany na żywo), ADR-034 (kierownik punktu),
  ADR-037–038 (instrukcja i zrzuty), ADR-002 (lokalny Supabase, bez prod).

## Kamienie milowe

| Nr | Kamień milowy | Rezultat | Wymagania | Warunek startu |
|---|---|---|---|---|
| M25 | Dostawa B2B i przyciski | Logistyk ładuje zamówienie z wyborem kierowcy, odbiorca (klient B2B i punkt) widzi je „W drodze” i potwierdza jednym przyciskiem, towar przechodzi z auta do odbiorcy; stare potwierdzenia odmawiają; utknięte zamówienia wracają na tablicę; przyciski bez uciętego tekstu, nazwa produktu zamiast identyfikatora. Zadania T63–T65. Odbiór właściciela po kamieniu | W-85, W-88 (bez K3) | Plan zaakceptowany |
| M26 | Wspólny panel logistyki i kolumna „Dostarczone” | Kierowca robi wszystko, co logistyk, „Trasy” wszystkich kierowców; tablica ma piątą kolumnę „Dostarczone” (7 dni) i znacznik czekania; instrukcje ról, zrzuty i dokumentacja wydania N16. Zadania T66, T66.1, T67, T68 (migracja T66 może ruszyć wcześniej, decyzja 2026-12-18). Odbiór właściciela po kamieniu | W-86, W-87, W-88/K3 | M25 zamknięty i odebrany |

Zarys zadań (szczegóły w `06-zadania`):

| ID | Tytuł | Kamień | Kryteria | Zależy | db | Pliki (własne) |
|---|---|---|---|---|---|---|
| T63 | Migracja dostawy przez odbiorcę: „Załaduj” z kierowcą, potwierdzenie, straże, naprawa | M25 | W-85/K1 (pgTAP), K3–K6 (pgTAP); `shctl db reset` od zera, zgodność wstecz | — | tak | `supabase/migrations/<ts>_n16_dostawa_odbiorcy.sql`, `supabase/tests/n16_dostawa_odbiorcy.sql`, `supabase/tests/katalog.sql`, celowe zmiany oczekiwań w `supabase/tests/n7_dostawy.sql`, `rls_dostawy_odbior.sql`, `rls_logistyka_b2b.sql`, `n7_wydanie_trasy.sql`, `n7_zamowienie_b2b.sql`, `src/integrations/supabase/types.ts` |
| T64 | Ekrany dostawy: okno „Załaduj”, „Dostawy” odbiorcy, przystanek bez potwierdzenia | M25 | W-85/K1 (komponent), K2, K3–K4 (e2e), K6 (komponent), K7, K8; podpięcie: `/b2b?widok=dostawy`, `/pos?widok=dostawy`, tablica | T63, T65 | nie | `src/components/logistics/LogisticsPickingQueue.tsx` (okno), `LogisticsVehicle.tsx`, `src/components/driver/DeliveryDetail.tsx` (+ test), `src/hooks/useLogistics.ts` (wywołanie załadunku), `useDeliveries.ts`, `useIncomingDeliveries.ts`, `src/components/b2b/IncomingDeliveries.tsx`, `src/components/pos/IncomingDeliveries.tsx`, `src/components/b2b/IncomingDeliveries.test.tsx` i `src/components/pos/IncomingDeliveries.test.tsx` (nowe, W-85/K6, K8), `src/components/logistics/LogisticsPickingQueue.test.tsx` (okno „Załaduj”, W-85/K1), `src/lib/naZywo.ts`, `e2e/lancuch/lancuch.spec.ts`, `e2e/pos-b2b/F-23-*.spec.ts`, `e2e/operacje/F-17-*.spec.ts`, `F-18-*.spec.ts`, `W-72-*.spec.ts`, `e2e/dostawy/` (nowy) |
| T65 | Przyciski bez uciętego tekstu i nazwy produktów na tablicy | M25 | W-88/K1, K2, K4 | — | nie | `src/components/ui/button.tsx`, `src/components/production/PanelRejestracji.tsx`, `LogisticsPickingQueue.tsx` (nazwa produktu, etykiety), `src/components/logistics/NazwyBrakow.test.tsx` (nowy, test komponentu karty punktu, W-88/K4), `e2e/wyglad/W-88-*.spec.ts` (nowy) |
| T66 | Kierowca z uprawnieniami logistyka: migracja, matryca (bez ekranu) | M26 | W-86/K2 (baza), K3 (matryca), K4, K5; `shctl db reset` od zera, zgodność wstecz | T63 | tak | `supabase/migrations/<ts>_n16_kierowca_logistyka.sql`, `supabase/tests/n16_kierowca_logistyka.sql`, `supabase/tests/rls_macierz.sql`, `supabase/tests/katalog.sql`, `n12_uprawnienia_widokow.sql`, `rls_logistyka_b2b.sql`, `rpc_role.sql` (celowe zmiany oczekiwań), `src/integrations/supabase/types.ts` |
| T66.1 | „Trasy” wszystkich kierowców i kierowca z pełnym panelem na ekranie | M26 | W-86/K1, K2 (e2e), K3 (ekran), K6 | T64, T66 | nie | `src/components/logistics/LogisticsDriverRoute.tsx`, `src/hooks/useLogistics.ts` (zapytanie tras), `tests/jednostkowe/`, `e2e/operacje/W-86-*.spec.ts` (nowy) |
| T67 | Kolumna „Dostarczone” i znacznik czekania na tablicy | M26 | W-87/K1–K4, W-88/K3 | T64, T65, T66.1 | nie | `LogisticsPickingQueue.tsx` (kolumna, znacznik) i jego testy (`LogisticsPickingQueue.test.tsx`, `KompletacjaKolumny.test.tsx`), `src/hooks/useLogistics.ts` (dane tablicy), `tests/integracja/dostarczone-historia.test.ts` (nowy, W-87/K2: dane po 8 dniach w bazie), `e2e/operacje/W-87-*.spec.ts` (nowy) |
| T68 | Instrukcje ról, zrzuty i dokumentacja wydania N16 | M26 | wszystkie (granice); test pokrycia instrukcji, zrzuty z workflow `zrzuty` | T63–T67 | nie | `docs/uzytkownik/*.md`, `docs/uzytkownik/zrzuty/`, `e2e/zrzuty/` (nowe kroki, jeśli widok się zmienił), `docs/techniczna/` (uprawnienia, dostawy, N16 w tabeli), `docs/wydanie/techniczna/wydanie-N16.md`, `docs/wydanie/produktowa/N16.md`, `README.md` |

Pliki wspólne: `LogisticsPickingQueue.tsx` zmieniają T65, T64 i T67 w tej kolejności (zależności),
`LogisticsPickingQueue.test.tsx` T64, potem T67;
`src/hooks/useLogistics.ts` zmieniają T64, T66.1 i T67 kolejno (T66 podzielone decyzją właściciela
2026-12-18: migracja T66 startuje po T63 równolegle z T64, jeszcze w M25; ekran w T66.1); `supabase/tests/katalog.sql` i
`rls_logistyka_b2b.sql` T63, potem T66; obie migracje zmieniają straż zamówień B2B, więc T66 zależy od T63; `docs/uzytkownik/` i
`docs/techniczna/` tylko T68. Typy `src/integrations/supabase/types.ts` regeneruje T63 (T66 nie dodaje
tabel ani funkcji widocznych w typach poza pomocniczą w schemacie `private`).

## Zadania właściciela

| Zadanie | Przed | Uwagi |
|---|---|---|
| Akceptacja planu | `06-zadania` | Wiadomość do orkiestratora |
| Odbiór M25 (test lokalny: załaduj z kierowcą, potwierdzenie przez klienta B2B i punkt, przyciski) | startem M26 | Odbiór po kamieniu, jak w specyfikacji |
| Odbiór M26 i N16 (kierowca z panelem logistyka, kolumna „Dostarczone”, instrukcje) | wydaniem N16 | Test lokalny właściciela |
| Konta prod, staging, `STAGING_DB_URL`, domena, zmienne prod | produkcją (razem z właścicielem) | Bez zmian; poza N16 |

## Ryzyka

| Ryzyko | Skutek | Działanie (ADR, spike, dowody) | Właściciel |
|---|---|---|---|
| Ktoś inny niż odbiorca potwierdza dostawę (stara funkcja, zwykły UPDATE) | Fałszywa dostawa i stan towaru | ADR-039 pkt 3–5, pgTAP negatywny dla każdej roli i trzech funkcji oraz UPDATE wprost | orkiestrator |
| Towar przeniesiony z niewłaściwego auta albo dwa razy | Błędne stany auta i odbiorcy | `truck_id` w przystanku, blokada wiersza, test podwójnego potwierdzenia, test naprawy bez drugiego wydania (ADR-039 pkt 1, 3, 6) | orkiestrator |
| Naprawa utkniętych zamówień zmienia dane w złym zakresie | Zamówienia wracają na tablicę niepotrzebnie | Warunek „`in_route` bez przystanku” w jednym UPDATE, pgTAP na danych z seeda z takim zamówieniem; dotyczy tylko bazy lokalnej i przyszłej produkcji | orkiestrator |
| Kierowca widzi i zmienia więcej danych | Szerszy dostęp | Decyzja właściciela (W-86); ADR-040, testy negatywne dla ról spoza logistyki | właściciel |
| Zmiana przycisku (zawijanie) psuje układy w wielu widokach | Wyższe przyciski, przesunięcia | Test e2e szerokości wszystkich przycisków każdego widoku (W-88/K1), zrzuty w T68 | orkiestrator |
| Łańcuch e2e i testy F-17, F-18, F-23, W-72 zakładają stary przebieg | Czerwony job `e2e` | T64 przepisuje je w zakresie (zmiana oczekiwań opisana w raporcie) | orkiestrator |

## Scenariusze odbioru

| Nr | Scenariusz | Kroki | Oczekiwany wynik | Wymagania | Kamień |
|---|---|---|---|---|---|
| O-1 | „Załaduj” z kierowcą | Logistyk na tablicy klika „Załaduj” przy spakowanym zamówieniu B2B, bez wyboru i z wyborem kierowcy | Bez kierowcy „Wybierz kierowcę.”; z kierowcą karta w „W trasie”, przystanek na trasie kierowcy | W-85/K1 | M25 |
| O-2 | Potwierdzenie przez klienta B2B | Klient otwiera „Dostawy”, klika „Potwierdzam dostawę”, „Tak, potwierdzam” | „Dostawa potwierdzona.”, zamówienie w historii, stan auta maleje, stan klienta rośnie | W-85/K2, K3 | M25 |
| O-3 | Potwierdzenie przez punkt | Kierownik punktu potwierdza dostawę zapotrzebowania | Dostawa dostarczona, zapotrzebowanie zamknięte | W-85/K4 | M25 |
| O-4 | Nikt poza odbiorcą | Kierowca i logistyk otwierają przystanek w „Trasach” i „Auto”; pgTAP ról | Brak przycisku i podpisu; każda inna rola dostaje odmowę; drugie potwierdzenie: „Ta dostawa jest już potwierdzona.” | W-85/K5–K7 | M25 |
| O-5 | Przyciski i nazwy | Produkcja na telefonie (rejestracja partii), tablica logistyki na komputerze, braki suche na karcie punktu | Pełne napisy przycisków; nazwa produktu zamiast identyfikatora | W-88/K1, K2, K4 | M25 |
| O-6 | Kierowca jak logistyk | Kierowca otwiera panel, przyjmuje, pakuje i ładuje zamówienie, otwiera „Trasy”; administrator wyłącza mu „Kompletację” | Ten sam panel co logistyk, czynności działają, trasy wszystkich kierowców; po wyłączeniu brak pozycji tylko u kierowcy | W-86/K1–K6 | M26 |
| O-7 | Kolumna „Dostarczone” | Odbiorca potwierdza dostawę przy otwartej tablicy; dane z potwierdzeniem sprzed 8 dni; karta „W trasie” sprzed 3 dni | Karta przechodzi do „Dostarczone” bez odświeżania; sprzed 8 dni nie ma na tablicy; znacznik „Czeka na potwierdzenie odbiorcy od 3 dni”; „Przyjmij zamówienie” czytelne przy 5 kolumnach | W-87/K1–K4, W-88/K3 | M26 |
| O-8 | Granice N16 i dokumentacja | `git diff` po T68; instrukcje logistyka, kierowcy, klienta B2B i punktu; test pokrycia | Zmienione tylko pliki z „Zakresu autoryzacji”; instrukcje opisują nowy przebieg dostawy i kolumnę; zrzuty aktualne | W-85–W-88 | M26 |

## Zakres autoryzacji

Po akceptacji orkiestrator zapisuje go w `decyzje.md` przez `shctl decision add --rola wlasciciel`.

- Na co: kamienie M25 i M26 zlecenia N16 (zadania T63–T68 i ewentualne QA kamieni); M26 startuje po
  odbiorze M25 przez właściciela.
- Zakres: W-85–W-88 w granicach ADR-039 i ADR-040. Zmiany wyłącznie w plikach z kolumny „Pliki
  (własne)” zarysu zadań oraz w nowych plikach testów kryteriów swojego zadania (Vitest obok
  komponentu, `tests/`, `supabase/tests/`, `e2e/`), z nazwą w raporcie; istniejące testy (pgTAP, Vitest, e2e) tylko tam, gdzie zmienia się przebieg
  dostawy, uprawnienia kierowcy albo wygląd przycisku, z opisem celowych zmian oczekiwań w raporcie;
  dwie nowe migracje N16; `supabase/seed.sql` tylko o zamówienie „W trasie” bez przystanku dla testu
  naprawy (T63), jeśli fikstury testu tego nie robią; zrzuty PNG w `docs/uzytkownik/zrzuty/`;
  `docs/uzytkownik/`, `docs/techniczna/`, `docs/wydanie/*/N16*`, `README.md`, raporty
  `docs/07-realizacja/T-NR.md`. Bez zmian: istniejące pliki migracji, edge functions, porty, wersje
  zależności (`package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`), konfiguracje Vite, Vitest,
  ESLint i Playwright, workflow CI, pliki spoza listy. Dostępy: lokalny Supabase i runnery GitHuba.
  Płatne usługi: brak.
- Do kiedy: do odbioru zlecenia N16 przez właściciela.
- Wymaga nowej decyzji właściciela: usunięcie podpisów albo starych funkcji (contract); połączenie
  ról kierowcy i logistyka; częściowe potwierdzenie dostawy; kilku pracowników punktu poza
  kierownikiem i dodawanie widoków rolom (odłożone do akceptacji klienta); nowa zależność; dostęp do
  bazy w chmurze; publikacja albo zmiany w Lovable.

## Gotowość środowiska

`shctl doctor --json` o 2026-12-18T05:51Z (UTC): 0 błędów. Docker działa, gh, git, claude i codex
zalogowane, wolne 45 GB, `porty.md` jest. Uwagi bez wpływu na plan: Obsidian lodovato różni się od
`origin` (widok, orkiestrator), repo `sh-test-adopt` do usunięcia. E2E i zrzuty tylko w CI; lokalna
baza przez `shctl db`.

## Pytania do właściciela

Brak nowych pytań. Decyzje do wglądu przy akceptacji:

| Nr | Decyzja (propozycja) | Dlaczego | Skutek innego wyboru |
|---|---|---|---|
| 1 | „Trasy” u logistyka i kierowcy pokazują trasy wszystkich kierowców z filtrem „Kierowca” (dziś logistyk widzi tam tylko swoją) (ADR-040 pkt 6) | W-86/K6 zakłada „jak logistyk”; jedna lista tras pozwala przejąć trasę i sprawdzić, gdzie jest towar | Kierowca i logistyk widzą tylko swoją trasę (K6 bez zmiany ekranu) |
| 2 | Stare „Załaduj” bez kierowcy i potwierdzenie kierowcy w bazie odmawiają (ADR-039 pkt 2, 5); stara aplikacja w chmurze działa bez zmian, bo jej baza nie dostaje migracji N16 | Zamówienia bez przystanku były przyczyną błędu z testu | Stare funkcje działają dalej i mogą znów tworzyć zamówienia, których nikt nie potwierdzi |

## Następny krok

Właściciel akceptuje plan (ADR-039–040; kamienie M25–M26 z odbiorem po każdym; zadania T63–T68 z
zależnościami) wiadomością do orkiestratora „akceptuję plan N16”.

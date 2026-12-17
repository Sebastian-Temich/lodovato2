# Plan: N15 Dokumentacja

Źródło: `docs/00-intake/specyfikacja.md` w rewizji `c6b234f`. Wymagania przywołujemy numerami `W-NN`.
Etap `04-plan`: krótka architektura i plan kamieni milowych w jednym dokumencie. Zadania rozpisuje
etap `06-zadania` (`docs/06-zadania/zadania.yaml`).

Kolejny cykl (`M16-n15-dokumentacja`): plan opisuje zmianę względem architektury po N14
(`docs/cykle/M15-n14-mapa/04-plan/plan.md` i wcześniejsze cykle). Numeracja: ADR-037–038, kamienie
M23–M24, zadania T58–T62 (N14 skończyło na ADR-036, M22, T57).

Decyzje właściciela (2026-12-16, odpowiedzi 1–7; akceptacja specyfikacji 2026-12-17): jedna treść dla
dokumentu i aplikacji; „Instrukcja” poza matrycą, bez migracji; przełącznik ról tylko administrator i
prezes; bez nowej biblioteki; zrzuty z CI także w aplikacji; jeden dokument techniczny; pozycja
ostatnia w menu, także na telefonie. Założenia Z1–Z5 ze specyfikacji.

## Architektura

Krótko: tyle, ile potrzeba do rozpisania zadań. Szczegóły w ADR-037 i ADR-038.

### Moduły i punkty wejścia

| Moduł / funkcja | Punkt wejścia (strona, trasa, komenda, endpoint) | Design (pliki) | Wymagania |
|---|---|---|---|
| Pozycja „Instrukcja” w rejestrze widoków | Wpis `PANEL.instrukcja` (ostatni) w `src/lib/widoki.ts` dla 6 paneli, flaga `pozaMatryca`; `?widok=instrukcja` w `/admin`, `/production`, `/warehouse`, `/logistics`, `/pos`, `/b2b` (ADR-037 pkt 1, 5) | Menu boczne i układ dotykowy designu v2: `docs/cykle/M13-n12-id-design-uprawnienia/00-intake/zrodla/design-v2/ui_kits/` (ShellV2, Tabs, Sheet), `src/components/uklad/` | W-82 |
| Nawigacja z „Instrukcją” ostatnią i „Więcej” w pasku logistyki | `src/components/uklad/MenuBoczne.tsx` (grupa „Pomoc” na końcu), `UkladBiurowy.tsx` (pasek do 767 px z „Więcej” przy więcej niż 5 pozycjach), `UkladDotykowy.tsx` (bez zmian reguły) | Jak wyżej; „Więcej” jak w punkcie sprzedaży (W-67) | W-82 |
| Strona instrukcji z przełącznikiem ról | `src/components/instrukcja/StronaInstrukcji.tsx` (leniwie) w 6 dashboardach `src/pages/*Dashboard.tsx`; przełącznik „Pokaż instrukcję roli” tylko `admin`, `ceo` | Brak w designie: Z1 (karty i nagłówki v2: `NaglowekStrony`, `TytulSekcji`) | W-82 |
| Renderer Markdown | `src/lib/markdown.ts`, treść `src/components/instrukcja/tresc.ts` (`import.meta.glob` z `docs/uzytkownik/`) | — | W-82, W-83 |
| Automat zrzutów | Projekt Playwright `zrzuty` (`e2e/zrzuty/`), workflow `.github/workflows/zrzuty.yml`, artefakt `zrzuty-dokumentacji` → `docs/uzytkownik/zrzuty/` | — | W-83 |
| Dokumentacja użytkowa | `docs/uzytkownik/README.md` (spis) i 8 plików ról; ta sama treść w „Instrukcji” | — | W-83 |
| Dokumentacja techniczna | `docs/techniczna/README.md` i rozdziały; odnośnik w `README.md` | — | W-84 |

### Model danych

Bez zmian: N15 nie ma migracji (ADR-037 pkt 1). Treść instrukcji i zrzuty są plikami w repo, wczytanymi
w buildzie. Zasada migracji zgodnych wstecz (expand/contract) obowiązuje dalej, ale nie jest używana.

### Integracje

Brak nowych. Zrzuty z mapą używają atrapy OSM jak testy N14 (`page.route`), bez sieci do OSM z CI.

### Bezpieczeństwo

- Dostęp: „Instrukcja” jest dla każdej roli panelu i administratora; przełącznik ról tylko dla
  `admin` i `ceo`, parametr innej roli u pracownika ignorowany (ADR-037 pkt 4). Treść nie zawiera
  danych z bazy, więc RLS i matryca danych bez zmian.
- Renderer nie wstawia surowego HTML (ADR-038 pkt 3): treść z repo nie wykona skryptu.
- Dane osobowe: zrzuty tylko z danych syntetycznych, z maskowaniem e-maili, loginów, telefonów i
  PIN-ów (ADR-038 pkt 6). Dokumenty i zrzuty nie zawierają haseł, PIN-ów ani adresów kont z seeda
  i `docs/tested_users.md` (wskazanie pliku i linii zamiast wartości).
- Sekrety: workflow zrzutów używa tylko kluczy lokalnego Supabase z `supabase status`, jak job `e2e`.

### Środowiska i droga na produkcję

| Środowisko | Opis w tym projekcie |
|---|---|
| LOCAL | `shctl db` (porty 55521–55529), bez zmian |
| PREVIEW | Brak (bez zmian, ADR-002) |
| STAGING | Przy produkcji, razem z właścicielem (decyzja 2026-12-14); N15 nic nie wdraża |
| PROD | Bez dostępu agentów; produkcja w Lovable i stara baza w chmurze bez zmian |

Odstępstwa od `proces-v1.md`: jak w poprzednich cyklach (ADR-002). Nowy jest tylko workflow zrzutów,
który działa na lokalnym Supabase w runnerze i nie ma sekretów.

### Decyzje

- ADR-037 „Instrukcja” jako widok poza matrycą, ostatni w każdym wariancie nawigacji (z regułą „Więcej”
  dla paska logistyki i kierowcy).
- ADR-038 Jedna treść instrukcji w Markdown, wbudowany renderer i zrzuty ekranu z CI.
- Obowiązują: ADR-031 (matryca), ADR-032 (design v2 i układy), ADR-002 (lokalny Supabase, bez prod).

## Kamienie milowe

| Nr | Kamień milowy | Rezultat | Wymagania | Warunek startu |
|---|---|---|---|---|
| M23 | Instrukcja w aplikacji i zrzuty | Każda rola ma „Instrukcję” jako ostatnią pozycję w każdym wariancie menu, strona pokazuje treść z `docs/uzytkownik/` (obecną, rozbudowaną w M24), administrator i prezes przełączają role; workflow zrzutów robi zrzuty wszystkich widoków i są w repo. Zadania T58–T59 | W-82, W-83 (automat) | Plan zaakceptowany |
| M24 | Dokumentacja użytkowa, techniczna i wydanie | Rozdział na każdy widok każdej roli z przejściami i zrzutami (ta sama treść w aplikacji), dokument techniczny w `docs/techniczna/`, dokumentacja wydania N15. Zadania T60–T62 | W-83, W-84 | M23 zamknięty (zrzuty i renderer) |

Zarys zadań (szczegóły w `06-zadania`):

| ID | Tytuł | Kamień | Kryteria | Zależy | db | Pliki (własne) |
|---|---|---|---|---|---|---|
| T58 | „Instrukcja” w menu każdej roli: rejestr poza matrycą, nawigacja, strona z rendererem i przełącznikiem | M23 | W-82/K1, K2 (nagłówek „Instrukcja: Kierowca”, spis rozdziałów, brak przełącznika; obraz w treści sprawdzony testem renderera na przykładowym pliku), K3–K6; „Brak dostępnych widoków” bez zmian (ADR-037 pkt 5) | — | nie | `src/lib/widoki.ts`, `src/types/auth.ts` (`widokiRoli`, `sciezkaStartowa`), `src/pages/BrakWidokow.tsx`, `src/components/ProtectedRoute.tsx`, `src/components/uklad/MenuBoczne.tsx`, `UkladBiurowy.tsx`, `uklad.test.tsx`, `src/components/admin/AdminUprawnienia.tsx`, `src/pages/*Dashboard.tsx` (6), `src/components/instrukcja/` (nowy), `src/lib/markdown.ts` (+ test), `tests/jednostkowe/widoki*.test.ts`, `e2e/wspolne/menu.ts`, `e2e/instrukcja/W-82-*.spec.ts` |
| T59 | Automat zrzutów ekranu w CI i pierwsze zrzuty | M23 | W-83 (zrzuty, maski, telefon i tablet) | T58 | nie | `playwright.config.ts` (projekt `zrzuty` tylko przy `ZRZUTY=1`), `e2e/zrzuty/` (nowy), `.github/workflows/zrzuty.yml` (nowy), `docs/uzytkownik/zrzuty/` (nowy) |
| T60 | Dokumentacja użytkowa ról ze zrzutami i test pokrycia | M24 | W-83 (rozdział na widok, przejścia, zrzuty); W-82/K2 (część: co najmniej jeden zrzut w „Instrukcji” kierowcy, e2e) | T59 | nie | `docs/uzytkownik/*.md`, `tests/jednostkowe/instrukcja-pokrycie.test.ts` (nowy), `e2e/instrukcja/W-82-zrzut.spec.ts` (nowy) |
| T61 | Dokumentacja techniczna stanu po N1–N14 | M24 | W-84 | T58 | nie | `docs/techniczna/` (nowy) |
| T62 | Dokumentacja wydania N15 | M24 | wszystkie (granice) | T58–T61 | nie | `docs/wydanie/techniczna/wydanie-N15.md`, `docs/wydanie/produktowa/N15.md`, `README.md` (odnośniki do dokumentacji, „Środowiska”) |

Pliki wspólne: `docs/uzytkownik/*.md` zmienia tylko T60 (T58 je czyta, T59 dodaje tylko katalog
`zrzuty/`); `playwright.config.ts` tylko T59; `README.md` tylko T62; test pokrycia tylko T60 (obejmuje
też odnośniki `docs/techniczna/`, dlatego T61 i T62 sprawdzają go jako komendę, bez zmian pliku).

## Zadania właściciela

| Zadanie | Przed | Uwagi |
|---|---|---|
| Akceptacja planu | `06-zadania` | Wiadomość do orkiestratora |
| Odbiór dokumentacji (przeczytanie rozdziałów ról i zrzutów, „Instrukcja” w aplikacji przy teście lokalnym) | odbiorem N15 | Test lokalny właściciela po N15 |
| Konta prod, staging, `STAGING_DB_URL`, domena, zmienne prod | produkcją (razem z właścicielem) | Bez zmian; poza N15 |

## Ryzyka

| Ryzyko | Skutek | Działanie (ADR, spike, dowody) | Właściciel |
|---|---|---|---|
| Dane osobowe na zrzucie (e-mail konta testowego, PIN) | Wyciek w publicznym repo | Maski w `e2e/zrzuty/maski.ts`, test zrzutów sprawdza, że maski istnieją na widokach z danymi kont; review T59 i QA oglądają artefakt | orkiestrator |
| „Instrukcja” znika przy matrycy bez widoków roli albo pojawia się w „Uprawnieniach” | Sprzeczność z decyzją 2 | ADR-037 pkt 1 i 5, testy pozytywne i negatywne (T58), test `sciezkaStartowa` dla matrycy bez widoków, pgTAP bez zmian liczb | orkiestrator |
| Pasek logistyki na telefonie zmienia się na „Więcej” | Pracownicy logistyki szukają widoku | ADR-037 pkt 3, opis w instrukcji logistyki (T60) i w dokumentacji wydania | orkiestrator |
| Zrzuty niestabilne (data, animacje, mapa) | Różne obrazy przy każdym przebiegu | `page.clock`, wyłączone animacje (`reducedMotion`), atrapa OSM (ADR-038 pkt 5, 6) | orkiestrator |
| Rozjazd instrukcji z aplikacją po przyszłych zmianach | Nieaktualne rozdziały | Test pokrycia (ADR-038 pkt 4) blokuje CI przy nowym widoku bez rozdziału; zrzuty odświeża workflow | orkiestrator |

## Scenariusze odbioru

| Nr | Scenariusz | Kroki | Oczekiwany wynik | Wymagania | Kamień |
|---|---|---|---|---|---|
| O-1 | „Instrukcja” ostatnia w menu | Zaloguj się każdą z 8 ról na komputerze i telefonie | „Instrukcja” jest ostatnią pozycją menu, paska albo listy „Więcej” (job `e2e`, testy układów T58) | W-82/K1 | M23 |
| O-2 | Instrukcja swojej roli | Kierowca otwiera „Instrukcję”; pracownik wpisuje adres z inną rolą | Nagłówek „Instrukcja: Kierowca”, spis rozdziałów, bez przełącznika; inna rola ignorowana (M23); zrzut w treści (po T60) | W-82/K2, K4 | M23, M24 |
| O-3 | Przełącznik ról | Administrator i prezes wybierają „Magazyn” w „Pokaż instrukcję roli” | Instrukcja magazynu; po powrocie znowu własna | W-82/K3 | M23 |
| O-4 | Poza matrycą | Administrator otwiera „Uprawnienia”; matryca wyłącza widoki prezesa | Brak „Instrukcji” w matrycy; prezes dalej ją widzi; liczby par bez zmian; rola z matrycą bez widoków widzi „Brak dostępnych widoków” | W-82/K5 | M23 |
| O-5 | Zrzuty z CI | Workflow `zrzuty` na PR T59 | Artefakt ze zrzutem każdego widoku każdego panelu, ścieżki `zrzuty/<panel>/<zakladka>` (telefon i tablet dla punktu i B2B, telefon dla kierowcy), maski na danych kont | W-83 | M23 |
| O-6 | Dokumentacja użytkowa | Właściciel czyta `docs/uzytkownik/` i tę samą treść w „Instrukcji” | Rozdział na każdy widok z przejściami i zrzutem; test pokrycia zielony | W-82/K6, W-83 | M24 |
| O-7 | Dokumentacja techniczna | Programista czyta `docs/techniczna/README.md` i wykonuje „Uruchomienie” | Wszystkie rozdziały z W-84; komendy te same co w CI; odnośniki działają | W-84 | M24 |
| O-8 | Granice N15 | `git diff` po T62, `grep -rn dangerouslySetInnerHTML src/components/instrukcja src/lib/markdown.ts` | Zmienione tylko pliki z „Zakresu autoryzacji”, bez migracji i nowych zależności, renderer bez surowego HTML | W-82–W-84 | M24 |

## Zakres autoryzacji

Po akceptacji orkiestrator zapisuje go w `decyzje.md` przez `shctl decision add --rola wlasciciel`.

- Na co: kamienie M23 i M24 zlecenia N15 (zadania T58–T62 i ewentualne QA kamieni).
- Zakres: W-82–W-84 w granicach ADR-037 i ADR-038. Zmiany wyłącznie w plikach z kolumny „Pliki
  (własne)” zarysu zadań; istniejące testy tylko tam, gdzie zmienia się nawigacja (pasek logistyki z
  „Więcej”, ostatnia pozycja menu) albo liczba widoków rejestru, z opisem w raporcie; nowy workflow
  `.github/workflows/zrzuty.yml` i projekt `zrzuty` w `playwright.config.ts` (job `e2e` i pozostałe
  workflow bez zmian); zrzuty PNG w `docs/uzytkownik/zrzuty/`; `docs/techniczna/`,
  `docs/wydanie/*/N15*`, `README.md` (odnośniki, „Środowiska”), raporty `docs/07-realizacja/T-NR.md`.
  Bez zmian: migracje, `seed.sql`, polityki, RPC, edge functions, porty, wersje zależności
  (`package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`), konfiguracje Vite, Vitest i ESLint,
  pliki spoza listy. Dostępy: lokalny Supabase i runnery GitHuba. Płatne usługi: brak.
- Do kiedy: do odbioru zlecenia N15 przez właściciela.
- Wymaga nowej decyzji właściciela: nowa zależność (biblioteka Markdown, PDF); strona www z
  dokumentacją; zmiana funkcji aplikacji poza „Instrukcją” i paskiem logistyki; zmiany uprawnień i
  matrycy; dostęp do bazy w chmurze; publikacja albo zmiany w Lovable.

## Gotowość środowiska

`shctl doctor --json` o 2026-12-17T07:43Z (UTC): 0 błędów. Docker działa, gh, git, claude i codex
zalogowane, wolne 53 GB, `porty.md` jest, Obsidian lodovato czysty. Uwaga bez wpływu na plan: repo
`sh-test-adopt` do usunięcia (orkiestrator). Zrzuty i e2e tylko w CI; lokalna baza przez `shctl db`.

## Pytania do właściciela

Brak nowych pytań. Decyzja do wglądu przy akceptacji:

| Nr | Decyzja (propozycja) | Dlaczego | Skutek innego wyboru |
|---|---|---|---|
| 1 | Pasek logistyki i kierowcy na telefonie: 4 pozycje i „Więcej” z resztą widoków, „Instrukcja” na końcu listy (ADR-037 pkt 3) | 7 pozycji nie mieści się na 390 px z wygodnymi celami dotyku; „Więcej” znają z punktu sprzedaży | 7 wąskich pozycji (trudne trafienie palcem) albo przewijany pasek (ukryte pozycje) |

## Następny krok

Właściciel akceptuje plan (ADR-037–038; kamienie M23–M24; zadania T58–T62 z zależnościami) wiadomością
do orkiestratora „akceptuję plan N15”.

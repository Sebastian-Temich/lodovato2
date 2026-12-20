# Plan: N17 Poprawki przed produkcją

Źródło: `docs/00-intake/specyfikacja.md` w rewizji `7a3139f`. Wymagania przywołujemy numerami `W-NN`.
Etap `04-plan`: krótka architektura i plan kamieni milowych w jednym dokumencie. Zadania rozpisuje
etap `06-zadania` (`docs/06-zadania/zadania.yaml`).

Kolejny cykl (`M18-n17-poprawki-przed-produkcja`): plan opisuje zmianę względem architektury po N16
(`docs/cykle/M17-n16-dostawy-logistyka/04-plan/plan.md` i wcześniejsze cykle). Numeracja: ADR-041–042,
kamień M27, zadania T69–T72 (N16 skończyło na ADR-040, M26, T68 i T66.1).

Decyzje właściciela (2026-12-20): rola prezes znika, zostaje Administrator dla wielu kont; tablica
zawsze w jednym rzędzie (wariant A), kolumny co najmniej 280 px i rozciągane na szerokim ekranie; menu
klienta B2B z sześcioma pozycjami bez „Więcej”; pracownicy punktu bez zmian; jeden kamień, potem QA,
odbiór i produkcja razem z właścicielem.

## Architektura

Krótko: tyle, ile potrzeba do rozpisania zadań. Szczegóły w ADR-041 i ADR-042.

### Moduły i punkty wejścia

| Moduł / funkcja | Punkt wejścia (strona, trasa, komenda, endpoint) | Design (pliki) | Wymagania |
|---|---|---|---|
| Jedna rola administratora: lista ról i lider punktu | `/admin?widok=admin.uzytkownicy` (`AddUserModal.tsx`, `UsersList.tsx`), `/admin?widok=admin.lokalizacje` (`EditLocationModal.tsx`); edge function `admin-users` | Panel administratora designu v2: `docs/cykle/M13-n12-id-design-uprawnienia/00-intake/zrodla/design-v2/` (`AdminV2.jsx`), bez nowych ekranów | W-89 |
| „Uprawnienia” bez kolumny Prezes | `/admin?widok=admin.uprawnienia` (`AdminUprawnienia.tsx`) | Jak wyżej | W-89 |
| Instrukcja administratora z treścią prezesa | „Instrukcja” panelu administratora (`src/components/instrukcja/tresc.ts`, `StronaInstrukcji.tsx`, `docs/uzytkownik/administrator.md`) | Strona instrukcji N15 (bez nowych ekranów) | W-89 |
| Migracja ról i blokada `ceo` | `supabase/migrations/<ts>_n17_jedna_rola_administratora.sql` (ADR-041) | — | W-89 |
| Tablica w jednym rzędzie | `/logistics?widok=logistyka.kompletacja` (`LogisticsPickingQueue.tsx`) | Kanban logistyki designu v2 (`LogisticsV2.jsx`) z kolumną „Dostarczone” (N16) | W-90 |
| Menu klienta B2B bez „Więcej” | `/b2b` (`B2BDashboard.tsx`, `src/components/uklad/UkladDotykowy.tsx`) | Panel klienta designu v2 (`B2BV2.jsx`), pasek W-68 | W-91 |

### Model danych

Zasada bez zmian: migracje zgodne wstecz (expand/contract), istniejących plików migracji nie
zmieniamy. Jedna migracja N17 (ADR-041): zamiana `user_roles.role` `ceo` → `admin` bez duplikatów,
wyzwalacz `private.straz_roli_bez_prezesa` blokujący nadanie `ceo` przez API. Bez zmian schematu tabel;
wartość `ceo` w `app_role`, pomocnik `is_admin_or_ceo` i pary `ceo` w matrycy zostają do kontrakcji w
kolejnym wydaniu. Seed: konto prezesa z rolą `admin`.

### Integracje

Brak nowych.

### Bezpieczeństwo

- Dawni prezesi dostają pełny dostęp administratora, w tym „Uprawnienia” (decyzja właściciela). Rolę
  `ceo` odrzuca edge function `admin-users` i wyzwalacz w bazie dla `authenticated` i `service_role`
  (ADR-041 pkt 2, 6). Testy pozytywne i negatywne (pgTAP, test integracyjny `admin-users`).
- Pozostałe role bez zmian uprawnień; W-90 i W-91 zmieniają tylko układ.
- Dane osobowe: bez nowych pól. Testy, dokumenty i zrzuty bez haseł, PIN-ów i adresów kont z seeda i
  `docs/tested_users.md`.
- Sekrety: bez nowych.

### Środowiska i droga na produkcję

| Środowisko | Opis w tym projekcie |
|---|---|
| LOCAL | `shctl db` (porty 55521–55529), bez zmian |
| PREVIEW | Brak (bez zmian, ADR-002) |
| STAGING | Przy produkcji, razem z właścicielem; N17 nic nie wdraża |
| PROD | Bez dostępu agentów; produkcja w Lovable i stara baza w chmurze bez zmian |

Migracja N17 działa tylko lokalnie i w CI. Przy produkcji wchodzi po migracjach N16 (kolejność w
dokumentacji wydania N17).

### Decyzje

- ADR-041 Jedna rola administratora: zamiana kont, blokada nadania `ceo`, `ceo` i `is_admin_or_ceo`
  zostają do kontrakcji.
- ADR-042 Menu klienta B2B bez „Więcej” i tablica w jednym rzędzie (wyjątek od limitu ADR-032 pkt 6 i
  ADR-037 dla B2B; próg telefonu < 768 px).
- Obowiązują: ADR-031 (matryca), ADR-032 (design v2), ADR-037–038 (instrukcja i zrzuty), ADR-039–040
  (dostawy, kierowca), ADR-002 (lokalny Supabase, bez prod).

## Kamienie milowe

| Nr | Kamień milowy | Rezultat | Wymagania | Warunek startu |
|---|---|---|---|---|
| M27 | Jedna rola, tablica i menu B2B | Konta prezesa są administratorami, roli prezes nie da się nadać, „Uprawnienia” bez kolumny Prezes, jedna instrukcja; tablica logistyki w jednym rzędzie na każdym ekranie; klient B2B ma sześć pozycji menu bez „Więcej”; instrukcje, zrzuty i dokumentacja wydania N17. Zadania T69–T72. Odbiór właściciela po kamieniu | W-89, W-90, W-91 | Plan zaakceptowany |

Zarys zadań (szczegóły w `06-zadania`):

| ID | Tytuł | Kamień | Kryteria | Zależy | db | Pliki (własne) |
|---|---|---|---|---|---|---|
| T69 | Jedna rola administratora: migracja, `admin-users`, ekrany, instrukcja | M27 | W-89/K1–K7; `shctl db reset` od zera, zgodność wstecz | — | tak | `supabase/migrations/<ts>_n17_jedna_rola_administratora.sql`, `supabase/tests/n17_jedna_rola.sql` (nowy), `supabase/tests/katalog.sql`, `supabase/seed.sql`, `supabase/functions/admin-users/index.ts`, `tests/integracja/edge-admin-users.test.ts`, `tests/integracja/fikstury/srodowisko.ts`, `src/types/auth.ts`, `src/components/admin/AddUserModal.tsx`, `UsersList.tsx`, `EditLocationModal.tsx`, `AdminUprawnienia.tsx` (+ testy), `src/components/instrukcja/tresc.ts`, `StronaInstrukcji.tsx` (+ testy), `src/lib/widoki.ts` (tylko odwołania do `ceo`), `docs/uzytkownik/administrator.md`, `docs/uzytkownik/prezes.md` (usunięty), `docs/uzytkownik/README.md`, `tests/jednostkowe/instrukcja-pokrycie.test.ts`, `widoki.test.ts`, `widoki-rejestr.test.ts`, `w81-mapa-punktow.test.tsx`, `src/hooks/useWidokiRoli.test.tsx`, `src/components/admin/pulpit/PanelAdmina.test.tsx`, `e2e/fikstury/konta.ts`, `dane-admin.ts`, `dane-operacje.ts`, `dane-lancuch.ts`, `e2e/admin/W-69-*.spec.ts`, `W-63-*.spec.ts`, `F-03-*.spec.ts`, `e2e/instrukcja/W-82-*.spec.ts`, `e2e/lancuch/lancuch.spec.ts`, `e2e/wyglad/W-88-przyciski.spec.ts` (tylko odwołania do prezesa), `src/integrations/supabase/types.ts` |
| T70 | Tablica logistyki w jednym rzędzie | M27 | W-90/K1–K4 | — | nie | `src/components/logistics/LogisticsPickingQueue.tsx` (klasy układu, kontener) i jego testy, `e2e/operacje/W-90-*.spec.ts` (nowy) |
| T71 | Menu klienta B2B bez „Więcej” | M27 | W-91/K1–K4 | — | nie | `src/components/uklad/UkladDotykowy.tsx`, `src/components/uklad/uklad.test.tsx`, `src/pages/B2BDashboard.tsx`, `src/components/b2b/PanelKlienta.test.tsx`, `e2e/pos-b2b/W-91-*.spec.ts` (nowy) |
| T72 | Instrukcje, zrzuty i dokumentacja wydania N17 | M27 | wszystkie (granice); test pokrycia instrukcji, zrzuty z workflow `zrzuty` | T69–T71 | nie | `docs/uzytkownik/*.md` (poza zmianami T69), `docs/uzytkownik/zrzuty/`, `e2e/zrzuty/` (jeśli widok się zmienił), `docs/techniczna/` (role, matryca, funkcje brzegowe, baza i RLS, N17 w tabeli), `docs/wydanie/techniczna/wydanie-N17.md`, `docs/wydanie/produktowa/N17.md`, `README.md` |

Pliki wspólne: `e2e/wyglad/W-88-przyciski.spec.ts` zmienia tylko T69 (odwołania do prezesa); T70
dopisuje własny test W-90. `docs/uzytkownik/` zmienia T69 (administrator, prezes, README), potem T72
(zależność). `LogisticsPickingQueue.tsx` tylko T70, `UkladDotykowy.tsx` tylko T71. T70 i T71 są
niezależne od T69 i mogą iść równolegle (limit slotów `max_local`).

## Zadania właściciela

| Zadanie | Przed | Uwagi |
|---|---|---|
| Akceptacja planu | `06-zadania` | Wiadomość do orkiestratora |
| Odbiór M27 i N17 (test lokalny: konto dawnego prezesa jako administrator, tablica na laptopie i telefonie, menu klienta B2B) | wydaniem N17 | Test lokalny właściciela |
| Konta prod, staging, `STAGING_DB_URL`, domena, zmienne prod; uzupełnienie `docs/tested_users.md` o zmianę roli konta prezesa | produkcją (razem z właścicielem) | Bez zmian; poza N17 (plik prywatny właściciela, agent go nie zmienia) |

## Ryzyka

| Ryzyko | Skutek | Działanie (ADR, spike, dowody) | Właściciel |
|---|---|---|---|
| Ktoś nadaje rolę `ceo` z pominięciem ekranu | Konto z niepełnym dostępem, niespójna rola | ADR-041 pkt 2, 6; pgTAP negatywny dla `authenticated` i `service_role`, test integracyjny `admin-users` | orkiestrator |
| Migracja ról tworzy duplikat albo gubi administratora | Konto bez roli albo podwójna rola | `delete` przed `update` w jednej transakcji, pgTAP dla `ceo`, `admin`+`ceo`, jedynego administratora | orkiestrator |
| Testy e2e i Vitest zakładają konto prezesa | Czerwony job `e2e` | T69 zmienia je w zakresie (lista celowych zmian oczekiwań w raporcie) | orkiestrator |
| Przewijanie tablicy w bok utrudnia pracę na laptopie | Gorsza ergonomia przy 1024–1439 px | Decyzja właściciela (wariant A); widoczny początek następnej kolumny, fokus klawiaturą (W-90/K4) | właściciel |
| Sześć pozycji paska na telefonie 360 px | Ciasne etykiety | Zawijanie do dwóch linii, e2e 360 px (W-91/K4) | orkiestrator |

## Scenariusze odbioru

| Nr | Scenariusz | Kroki | Oczekiwany wynik | Wymagania | Kamień |
|---|---|---|---|---|---|
| O-1 | Dawny prezes jako administrator | `shctl db reset`, logowanie kontem dawnego prezesa z seeda | Panel administratora z „Uprawnieniami”, rola Administrator w „Użytkownikach” | W-89/K1, K2 | M27 |
| O-2 | Brak roli Prezes | Administrator dodaje i edytuje użytkownika, edytuje punkt sprzedaży; zapis `ceo` z pominięciem ekranu (test integracyjny) | Brak „Prezes” na listach; zapis odrzucony | W-89/K3 | M27 |
| O-3 | „Uprawnienia” i ostatni administrator | Administrator otwiera „Uprawnienia”; próba zmiany roli jedynego administratora | Brak kolumny Prezes; „Nie można usunąć ostatniego administratora” | W-89/K4, K5 | M27 |
| O-4 | Jedna instrukcja | Administrator otwiera „Instrukcję” | Treść dawnej instrukcji prezesa w instrukcji administratora, przełącznik bez Prezesa | W-89/K6 | M27 |
| O-5 | Tablica w jednym rzędzie | Logistyk otwiera „Kompletację” na 390, 1024, 1280 i 1920 px | Zawsze 5 kolumn w jednym rzędzie; przy 1024 px przewijanie w bok; na 1920 px kolumny wypełniają szerokość | W-90/K1–K4 | M27 |
| O-6 | Menu klienta B2B | Klient B2B na 360 px i 1280 px; punkt sprzedaży na 390 px | Sześć pozycji bez „Więcej”, Dostawy jednym kliknięciem; POS z „Więcej” jak dziś | W-91/K1–K4 | M27 |
| O-7 | Granice N17 i dokumentacja | `git diff` po T72; instrukcje administratora, logistyka, klienta B2B; test pokrycia | Zmienione tylko pliki z „Zakresu autoryzacji”; zrzuty aktualne; dokument wydania z kolejnością migracji przy produkcji | W-89–W-91 | M27 |

## Zakres autoryzacji

Po akceptacji orkiestrator zapisuje go w `decyzje.md` przez `shctl decision add --rola wlasciciel`.

- Na co: kamień M27 zlecenia N17 (zadania T69–T72 i ewentualne QA kamienia).
- Zakres: W-89–W-91 w granicach ADR-041 i ADR-042. Zmiany wyłącznie w plikach z kolumny „Pliki
  (własne)” zarysu zadań oraz w nowych plikach testów kryteriów swojego zadania (Vitest obok
  komponentu, `tests/`, `supabase/tests/`, `e2e/`), z nazwą w raporcie; istniejące testy tylko tam,
  gdzie sprawdzają rolę prezesa, układ tablicy albo menu klienta B2B, z opisem celowych zmian oczekiwań
  w raporcie; jedna nowa migracja N17; `supabase/seed.sql` tylko rola konta prezesa i jego komentarz;
  edge function `admin-users` (lista ról, ochrona ostatniego administratora); zrzuty PNG w
  `docs/uzytkownik/zrzuty/`; `docs/uzytkownik/`, `docs/techniczna/`, `docs/wydanie/*/N17*`,
  `README.md`, raporty `docs/07-realizacja/T-NR.md`. Bez zmian: istniejące pliki migracji, inne edge
  functions, porty, wersje zależności (`package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`),
  konfiguracje Vite, Vitest, ESLint i Playwright, workflow CI, pliki spoza listy. Dostępy: lokalny
  Supabase i runnery GitHuba. Płatne usługi: brak.
- Do kiedy: do odbioru zlecenia N17 przez właściciela.
- Wymaga nowej decyzji właściciela: usunięcie wartości `ceo` z bazy i zmiana nazwy `is_admin_or_ceo`
  (kontrakcja); zmiana menu punktu sprzedaży; kilku pracowników punktu i dodawanie widoków rolom;
  nowa zależność; dostęp do bazy w chmurze; publikacja albo zmiany w Lovable.

## Gotowość środowiska

`shctl doctor --json` o 2026-12-20T21:44Z (UTC): 0 błędów. Docker działa, gh, git, claude i codex
zalogowane, wolne 50 GB, `porty.md` jest. Uwagi bez wpływu na plan: Obsidian lodovato różni się od
`origin` (widok, orkiestrator), repo `sh-test-adopt` do usunięcia. E2E i zrzuty tylko w CI; lokalna
baza przez `shctl db`.

## Pytania do właściciela

Brak nowych pytań. Decyzja do wglądu przy akceptacji:

| Nr | Decyzja (propozycja) | Dlaczego | Skutek innego wyboru |
|---|---|---|---|
| 1 | Rola prezes zostaje w bazie jako nieużywana wartość, a jej usunięcie przechodzi do kolejnego wydania (ADR-041 pkt 3) | Usunięcie od razu wymaga przebudowy ok. 30 reguł dostępu w migracji produkcyjnej; po zamianie kont nikt tej roli nie ma i nie da się jej nadać | Usunięcie w N17: większe zadanie bazy i większe ryzyko przy wdrożeniu |

## Następny krok

Właściciel akceptuje plan (ADR-041–042; kamień M27 z odbiorem; zadania T69–T72) wiadomością do
orkiestratora „akceptuję plan N17”.

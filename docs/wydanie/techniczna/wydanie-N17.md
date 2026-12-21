# Wydanie N17: Jedna rola administratora, tablica w jednym rzędzie, menu klienta B2B (techniczne)

Zlecenie N17 „Poprawki przed produkcją”, kamień M27, zadania T69–T74 (issue #242–#245, #250, #255); ADR-041,
ADR-042. Wymagania W-89–W-91 (`docs/00-intake/specyfikacja.md`, karty `docs/00-intake/funkcje/W-89.md`–`W-91.md`).
Plan: `docs/04-plan/plan.md`. Raporty zadań: `docs/07-realizacja/T-242.md`–`T-245.md`, `T-250.md` i `T-255.md`. Po
zamknięciu cyklu specyfikacja, karty, plan i ten dokument przechodzą do
`docs/cykle/M18-n17-poprawki-przed-produkcja/`.

N17 ma jedną nową migrację i zmienia funkcję brzegową `admin-users`. Nie ma nowych zależności, nowych
zmiennych aplikacji, zmian portów ani zmian w konfiguracji i workflow CI.

## Co zmieniono

Kolejność według merge'a na `main`. Commity zadań na `main` to squash-merge PR. Punkt odniesienia „przed
N17”: `e11a4da` (rodzic `0ec34e8`, pierwszego commita cyklu).

| Zadanie (issue), PR, commit | Wymagania | Zmiana |
|---|---|---|
| Orkiestrator, PR #249, `c813494` | — | Odnośniki do wydania N16 w `docs/techniczna/migracje.md` i `wdrozenie-i-przekazanie.md` po przeniesieniu N16 do `docs/cykle/` (start cyklu `0ec34e8` zostawił martwe odnośniki) |
| T71 (#244), PR #247, `12a3b99` | W-91 | `UkladDotykowy` z parametrem `limitPozycji`; klient B2B: 6 pozycji w pasku i w szynie, bez „Więcej”, etykiety zawijane przy ponad 5 pozycjach |
| T69 (#242), PR #248, `4442089` | W-89 | Migracja `20261221120000_n17_jedna_rola_administratora.sql`, `admin-users` bez `ceo`, listy ról, „Uprawnienia” bez kolumny Prezes, jedna instrukcja administratora (`prezes.md` usunięty) |
| T70 (#243), PR #246, `677f18a` | W-90 | Tablica „Kompletacja” w jednym rzędzie: kontener „Tablica zamówień” przewijany w bok, kolumny `minmax(280px, 1fr)`, poniżej 768 px `85vw` z przyciąganiem; tytuły kart zawijane zamiast ucinane (decyzja orkiestratora) |
| T73 (#250), PR #251, `710e0f6` | W-90/K3 | Widok „Kompletacja” na całą szerokość okna (`pelnaSzerokosc` w `DashboardLayout`, tylko ten widok): pięć kolumn bez przewijania od ok. 1720 px (decyzja właściciela 2026-12-21) |
| T72 (#245) | O-7 | Instrukcje ról, zrzuty, dokumentacja techniczna, ten dokument i dokument produktowy |
| T74 (#255), PR #256, `fe13274` | W-91 (zmiana R5, K4) | Punkt sprzedaży bez „Więcej”: 8 pozycji w pasku i w szynie, napisy bez ucinania, łamane tylko między wyrazami albo na miękkim łączniku (`MIEJSCA_PODZIALU` w `widoki.ts`), także u klienta B2B; instrukcja i zrzuty punktu; dopisek w ADR-042 (decyzja właściciela 2026-12-21 przy odbiorze) |

### Jedna rola administratora (W-89, ADR-041)

| Element | Przed N17 | Po N17 |
|---|---|---|
| Role zarządu | `admin` (Administrator) i `ceo` (Prezes), obie z panelem `/admin`; Prezes bez „Uprawnień” | Tylko `admin`, wiele kont; dawne konta prezesa mają `admin` z „Uprawnieniami” |
| Zamiana kont | — | `private.n17_zamien_prezesa_na_administratora()` w migracji: konto z `admin` i `ceo` traci wiersz `ceo`, pozostałe `ceo` → `admin` |
| Nadanie `ceo` | Możliwe z ekranu i przez API | Wyzwalacz `straz_roli_bez_prezesa` (`BEFORE INSERT OR UPDATE OF role` na `user_roles`, `SECURITY INVOKER`): `authenticated`, `anon` i `service_role` dostają P0001 „Rola prezes nie istnieje. Wybierz Administrator.”; `postgres` przechodzi |
| `admin-users` | Wołający `admin` albo `ceo`; `ceo` na liście ról; `create_user` bez walidacji roli | Wołający tylko `admin`; `ceo` → 400 „Nieprawidłowa rola” w `create_user` i `update_role`; ochrona ostatniego administratora liczy tylko `admin` |
| Ekrany | „Prezes” na listach ról („Użytkownicy”, lider lokalizacji), kolumna Prezes w „Uprawnieniach”, przełącznik instrukcji z Prezesem | Bez „Prezes”: `UserRole` i `ROLE_LABELS` bez `ceo`, rejestr widoków bez `ceo` (31 par zamiast 74), „Uprawnienia” 6 kolumn |
| Instrukcja | `administrator.md` i `prezes.md` | `administrator.md` z treścią dawnej instrukcji prezesa; 7 ról instrukcji |
| Zostaje do kontrakcji | — | Wartość `ceo` w `app_role`, `public.is_admin_or_ceo`, 43 pary `ceo` w `uprawnienia_widokow`, wpisy historii z rolą `ceo` |
| Seed | Konto …02 z rolą `ceo` | Konto …02 z rolą `admin` (dane konta bez zmian) |

### Tablica w jednym rzędzie (W-90, ADR-042 pkt 2)

| Element | Przed N17 (N16) | Po N17 |
|---|---|---|
| Układ kolumn | Siatka `md:2`, `xl:3`, `2xl:5` kolumn (3 + 2 na laptopie), na telefonie jedna pod drugą | Zawsze 5 kolumn w jednym rzędzie: `grid-flow-col`, od 768 px `minmax(280px, 1fr)`, poniżej `85vw` z `snap-x` |
| Kontener | — | `role="region"` „Tablica zamówień”, `tabIndex=0`, `overflow-x-auto`, pierścień fokusu; strzałki przewijają z klawiatury |
| Szerokość treści | `container` (maks. 1400 px): tablica ok. 1110 px, przewijana także na 1920 px | Widok „Kompletacja” bez limitu (`DashboardLayout` z `pelnaSzerokosc`, przez `UkladBiurowy`); nagłówek strony i inne widoki bez zmian |
| Przewijanie w bok | — | Od ok. 1720 px okna brak (5 × 280 px + 4 × 12 px + menu 232 px + marginesy 32 px); przy 1024 px i 1280 px przewijanie kontenera, nagłówek i menu na miejscu |
| Karty | Tytuł ucinany (`truncate`) | Tytuł zawijany (`break-words`); dane i przyciski bez zmian |

### Menu klienta B2B (W-91, ADR-042 pkt 1)

| Element | Przed N17 | Po N17 |
|---|---|---|
| Pasek telefonu i szyna tabletu | 4 pozycje i „Więcej” (Dostawy, Instrukcja pod „Więcej”) | 6 pozycji: Start, Katalog, Koszyk, Zamówienia, Dostawy, Instrukcja; bez „Więcej” |
| Etykiety | Ucinane | Przy ponad 5 pozycjach `nav` ma `data-zawijanie`: etykieta do dwóch linii, `hyphens-auto` |
| Punkt sprzedaży (T74) | 4 pozycje i „Więcej” (z „Wyloguj” w stopce) | 8 pozycji bez „Więcej” (`limitPozycji={widoki.length}` w `POSDashboard.tsx`), wylogowanie w nagłówku |
| Łamanie napisów (T74) | `overflow-wrap:anywhere`, `hyphens-auto`: słowa dzielone w dowolnym miejscu | Tylko między wyrazami albo na miękkim łączniku z widocznym „-”; napis do dwóch linii, w gęstym pasku mniejsza czcionka; także pasek klienta B2B |

## Instrukcje i zrzuty (T72)

| Plik | Zmiana |
|---|---|
| `docs/uzytkownik/logistyka.md` | „Kompletacja”: pięć kolumn w jednym rzędzie, cała szerokość okna, przewijanie w bok (nowy podrozdział „Przewiń tablicę w bok”: Shift z kółkiem, gładzik, Tab i strzałki, palec) |
| `docs/uzytkownik/kierowca.md` | „Kompletacja” na telefonie: kolumna na prawie cały ekran, przesuwanie palcem (podrozdział „Przejdź do innej kolumny”) |
| `docs/uzytkownik/klient-b2b.md` | Menu: sześć pozycji paska bez „Więcej”; „Dostawy” jednym dotknięciem |
| `docs/uzytkownik/README.md` | Panele dotykowe: „Więcej” tylko w Punkcie sprzedaży; droga do „Instrukcji” klienta B2B |
| `docs/uzytkownik/produkcja.md` | Bez wzmianek o Prezesie (uwaga z review PR #248): „Administrator” |
| `tests/jednostkowe/instrukcja-pokrycie.test.ts` | Nowy test „%s: bez wzmianki o roli Prezes” dla każdego pliku `docs/uzytkownik/*.md` |
| `e2e/zrzuty/widoki.ts`, `zrzuty.spec.ts` | `kompletacja_kolumny.png` w oknie 1920×1000 (było 1600): przy 1600 px „Dostarczone” wychodziło poza kontener; test sprawdza brak przewijania w bok i „Dostarczone” w oknie |
| `docs/uzytkownik/zrzuty/` | 13 zrzutów z artefaktu `zrzuty-dokumentacji` (workflow „Zrzuty”, run 50814671317 na PR #252): `admin/uprawnienia.png`, osiem `b2b/*`, `logistyka/kompletacja.png`, `kompletacja-telefon.png`, `kompletacja_kolumny.png`, `kompletacja_zaladuj.png` |

Pięć innych plików różniło się od repo tylko szumem pikseli (ten sam obraz: `logistyka/trasy-telefon.png`,
`pos/braki-tablet.png`, `historia-tablet.png`, `inwentaryzacja-tablet.png`, `start-tablet.png`) i zostały bez
zmian. Przegląd masek i treści: `docs/07-realizacja/T-245.md`.

## Granice N17 (scenariusz O-7)

Sprawdzenie: `git diff --stat e11a4da 88061d3` (`88061d3` = `main` przy starcie T72): 112 plików. Samo T72
dodaje pliki z tabeli „Instrukcje i zrzuty”, `docs/techniczna/`, `README.md`, dwa dokumenty wydania i raport
`T-245.md`. Dalej do `fe13274` (`git diff --stat 88061d3 fe13274 -- src e2e tests supabase package.json
pnpm-lock.yaml .github`): pliki T72 (`e2e/zrzuty/`, `instrukcja-pokrycie.test.ts`), test QA
`e2e/qa/M27-tablica-menu-b2b-przeplyw.spec.ts` i pliki T74 z „Plików zadań”; bez `supabase/`, zależności i
workflow. Podstawą jest decyzja
właściciela z 2026-12-21 (menu punktu sprzedaży bez „Więcej”).

| Sprawdzenie | Wynik |
|---|---|
| `git diff --name-status --diff-filter=MDR e11a4da 88061d3 -- supabase/migrations` | Pusty: istniejące migracje bez zmian, jeden nowy plik (`A`) |
| `git diff --name-status e11a4da 88061d3 -- supabase/functions supabase/migrations supabase/seed.sql` | `M admin-users/index.ts`, `A 20261221120000_n17_jedna_rola_administratora.sql`, `M seed.sql` (rola konta …02) |
| `git diff --stat e11a4da 88061d3 -- package.json pnpm-lock.yaml pnpm-workspace.yaml supabase/config.toml .github scripts index.html .env.example playwright.config.ts vite.config.ts vitest.config.ts vitest.integracja.config.ts eslint.config.js tailwind.config.ts tsconfig.json tsconfig.app.json tsconfig.test.json tsconfig.node.json` | Pusty: bez zależności, portów, workflow i konfiguracji |
| `supabase/functions/update-b2b-order` | Bez zmian (nadal `is_admin_or_ceo`) |

### Pliki zadań

**T69:** `supabase/migrations/20261221120000_n17_jedna_rola_administratora.sql`, `supabase/seed.sql`,
`supabase/functions/admin-users/index.ts`, `src/types/auth.ts`, `src/lib/widoki.ts`,
`src/components/admin/AddUserModal.tsx`, `EditLocationModal.tsx`, `AdminUprawnienia.tsx`,
`src/components/instrukcja/tresc.ts`, `StronaInstrukcji.tsx`, `docs/uzytkownik/administrator.md`, `README.md`,
`prezes.md` (usunięty); testy pgTAP `n17_jedna_rola.sql` (nowy), `katalog.sql`, `n12_uprawnienia_widokow.sql`,
`n14_widok_mapa_punktow.sql`, `n16_dostawa_odbiorcy.sql`, `rls_macierz.sql`, `rpc_role.sql`; integracyjne
`edge-admin-users.test.ts`, `fikstury/srodowisko.ts`; jednostkowe `w89-listy-rol.test.tsx` (nowy),
`instrukcja-pokrycie.test.ts`, `widoki.test.ts`, `widoki-rejestr.test.ts`, `w81-mapa-punktow.test.tsx`,
`useWidokiRoli.test.tsx`, `AdminUprawnienia.test.tsx`, `PanelAdmina.test.tsx`, `tresc.test.ts`,
`StronaInstrukcji.test.tsx`; e2e `W-89-jedna-rola.spec.ts` (nowy), `F-03`, `W-63`, `W-69`, `W-82-menu`,
`W-82-strona`, `M23-M24-instrukcja-przeplyw`, `lancuch.spec.ts`, `W-88-przyciski.spec.ts`, fikstury `konta.ts`,
`dane-admin.ts`, `dane-lancuch.ts`, `dane-operacje.ts`.

**T71:** `src/components/uklad/UkladDotykowy.tsx`, `src/pages/B2BDashboard.tsx`; testy `uklad.test.tsx`,
`PanelKlienta.test.tsx`, e2e `W-91-menu-b2b.spec.ts` (nowy), `W-68-klient-b2b-v2.spec.ts`.

**T70:** `src/components/logistics/LogisticsPickingQueue.tsx`; testy `LogisticsPickingQueue.test.tsx`,
`KompletacjaKolumny.test.tsx`, e2e `W-90-tablica.spec.ts` (nowy), `W-87-dostarczone.spec.ts`.

**T73:** `src/components/DashboardLayout.tsx`, `src/components/uklad/UkladBiurowy.tsx`,
`src/pages/LogisticsDashboard.tsx`; testy `DashboardLayout.test.tsx` (nowy), `PanelLogistyki.test.tsx`, e2e
`W-90-tablica.spec.ts`, `e2e/zrzuty/zrzuty.spec.ts`.

**T72:** `docs/uzytkownik/` (instrukcje i 13 zrzutów), `e2e/zrzuty/` (`widoki.ts`, `zrzuty.spec.ts`),
`tests/jednostkowe/instrukcja-pokrycie.test.ts`, `docs/techniczna/` (`README.md`, `architektura.md`,
`baza-i-rls.md`, `funkcje-brzegowe.md`, `migracje.md`, `role-i-matryca.md`, `testy-i-ci.md`,
`wdrozenie-i-przekazanie.md`), `README.md`, `docs/wydanie/techniczna/wydanie-N17.md`,
`docs/wydanie/produktowa/N17.md`.

**T74** (po QA M27, decyzja właściciela z 2026-12-21 w `docs/decyzje.md`): `src/components/uklad/UkladDotykowy.tsx`,
`PozycjaMenu.tsx`, `src/lib/widoki.ts`, `src/pages/POSDashboard.tsx`; testy `uklad.test.tsx`,
`PanelPunktu.test.tsx`, `widoki.test.ts`, `dostepnosc-n13.test.tsx`; e2e `W-91-menu-b2b.spec.ts`, `W-82-menu`,
`F-20`, `F-24`, `W-67-punkt-v2`, `M23-M24-instrukcja-przeplyw`, pomocniki `e2e/pos-b2b/nawigacja.ts`,
`e2e/wspolne/menu.ts`; `docs/uzytkownik/punkt-sprzedazy.md`, `docs/uzytkownik/README.md`, 14 zrzutów
`docs/uzytkownik/zrzuty/pos/`, uzupełnienie ADR-042 i wiersz N17 w `AGENTS.md`.

Każde zadanie ma też raport `docs/07-realizacja/T-NR.md`.

### Porównanie z „Zakresem autoryzacji” planu

| Pliki | Ocena |
|---|---|
| Migracja, `admin-users`, seed, ekrany, instrukcje i nowe testy z kolumny „Pliki (własne)” planu | W zakresie |
| Testy pgTAP T69 poza listą planu (`n12_*`, `n14_*`, `n16_*`, `rls_macierz`, `rpc_role`) | Sprawdzają rolę prezesa (plan dopuszcza zmianę takich testów); decyzja w `T-242.md` |
| `e2e/operacje/W-87-dostarczone.spec.ts`, `KompletacjaKolumny.test.tsx` (T70); `e2e/pos-b2b/W-68-klient-b2b-v2.spec.ts` (T71) | Testy układu tablicy i menu klienta B2B (dopuszczone planem); decyzje w `T-243.md` i `T-244.md` |
| `DashboardLayout.tsx`, `UkladBiurowy.tsx`, `LogisticsDashboard.tsx` i ich testy (T73) | Poza listą planu; zadanie T73 dodał orkiestrator po decyzji właściciela z 2026-12-21 (`docs/decyzje.md`, commit `4dbe820`); `UkladBiurowy.tsx` z decyzją w `T-250.md` |
| `e2e/zrzuty/` (T73, T72) | W zakresie T72 planu („jeśli widok się zmienił”) |
| `tests/jednostkowe/instrukcja-pokrycie.test.ts` (T72) | Test kryterium 1 issue #245; decyzja w `T-245.md` |
| Pliki T74 (menu punktu sprzedaży, `POSDashboard.tsx`, testy i zrzuty `pos/`) | Poza planem; zadanie dodał orkiestrator po QA M27 na decyzję właściciela z 2026-12-21 (`docs/decyzje.md`, commit `1631fbd`); zakres i decyzje w `T-255.md` |

### Pozostałe pliki w diffie (nie z zadań)

| Pliki | Skąd |
|---|---|
| `docs/00-intake/` (z kartami W-89–W-91), `docs/04-plan/` (z ADR-041, ADR-042), `docs/06-zadania/`, wiersze N17 w `AGENTS.md` | Etapy zlecenia, PR #239, #240, #241 |
| `docs/techniczna/migracje.md`, `docs/techniczna/wdrozenie-i-przekazanie.md`, jeden wiersz `docs/techniczna/README.md` | PR #249 (`c813494`, orkiestrator): odnośniki do wydania N16 po starcie cyklu |
| `docs/cykle/M17-n16-dostawy-logistyka/` i usunięcie tych plików z `docs/00-intake/`, `docs/04-plan/`, `docs/06-zadania/`, `docs/08-qa/`, `docs/wydanie/`; `docs/konfiguracja.md`; szablony `DoD.md` | Start cyklu `0ec34e8`: przeniesienie dokumentów N16 bez zmiany treści |
| `CHANGELOG.md`, `docs/Projekt.md`, `docs/historia.md`, `docs/decyzje.md`, `docs/metryki.md`, `docs/backlog-drobne.md`, `docs/06-zadania/index.md` | Pliki wspólne orkiestratora |

## Migracje i kolejność przy produkcji

| Plik | Co robi | Zgodność wstecz |
|---|---|---|
| `20261221120000_n17_jedna_rola_administratora.sql` | Funkcja `private.n17_zamien_prezesa_na_administratora()` (`SECURITY INVOKER`, pusty `search_path`, bez grantów dla ról API) wołana raz: zamiana `ceo` → `admin` bez duplikatów; funkcja `private.straz_roli_bez_prezesa()` i wyzwalacz `straz_roli_bez_prezesa` na `public.user_roles` | Tabele, kolumny, polityki, sygnatury i typ `app_role` bez zmian. Aplikacja sprzed N17 działa na nowej bazie (rola `admin` istniała), tylko wybór „Prezes” na jej ekranie kończy się błędem wyzwalacza |

Lista wszystkich migracji z cofnięciem: `docs/techniczna/migracje.md`.

**N17 niczego nie wdraża.** Kod trafia do Lovable przez synchronizację z GitHubem, a publikuje go wyłącznie
właściciel po osobnej decyzji. Stara baza w chmurze nie ma migracji z repo (także N16).

**Aplikacja N17 wymaga migracji N17 w bazie docelowej.** Aplikacja nie zna roli `ceo`: rejestr widoków nie
daje jej żadnego panelu, więc konto prezesa na bazie bez migracji N17 trafia na „Brak dostępnych widoków”
(wynika z `widokiRoli` i `sciezkaStartowa` w `src/types/auth.ts`; na starej bazie niesprawdzone). Dlatego
migracja idzie przed publikacją aplikacji.

Kolejność przy produkcji (zlecenie produkcyjne, razem z właścicielem):

1. Kopia bazy docelowej (właściciel), przed jakąkolwiek migracją.
2. Wszystkie wcześniejsze migracje z repo po kolei, w tym obie migracje N16 (`20261218120000`,
   `20261218132957`; kolejność i warunki w [wydaniu N16](../../cykle/M17-n16-dostawy-logistyka/wydanie/techniczna/wydanie-N16.md)).
3. Migracja `20261221120000_n17_jedna_rola_administratora.sql`. Sprawdzenie: `select role, count(*) from
   public.user_roles group by role` nie ma wiersza `ceo`; konta dawnych prezesów mają `admin`.
4. Funkcja brzegowa `admin-users` z tego repo (skrypt wdrożenia nie wdraża funkcji: robi to właściciel
   osobno, `docs/techniczna/funkcje-brzegowe.md`). Stara wersja funkcji przyjęłaby `ceo` w `create_user` i
   `update_role`, a zapis kończyłby się dopiero błędem wyzwalacza zamiast komunikatu „Nieprawidłowa rola”.
5. Publikacja aplikacji.
6. Kontrola: każdy administrator loguje się i widzi „Uprawnienia”; na liście ról nie ma „Prezes”; tablica
   „Kompletacja” na komputerze logistyka i menu klienta B2B na telefonie.

Okno między krokiem 3 a 5 nie wymaga pośpiechu: stara aplikacja działa na bazie po N17, a dawni prezesi
widzą w niej pełny panel administratora.

**Kontrakcja w kolejnym wydaniu** (osobne zlecenie, decyzja właściciela, ADR-041 pkt 4): usunięcie wartości
`ceo` z `app_role` (wymaga przebudowy ok. 30 polityk i funkcji używających `is_admin_or_ceo`), zmiana nazwy
pomocnika, usunięcie 43 par `ceo` z `uprawnienia_widokow`. Warunek: na produkcji działa aplikacja z N17 i nic
nie czyta tych obiektów.

## Testy i CI

Źródło: `gh pr view NR --json headRefOid,mergeCommit,statusCheckRollup`.

| Zadanie | PR | Ostatni commit PR | CI | SH | Zrzuty |
|---|---|---|---|---|---|
| Orkiestrator | #249 | `37babe7` | 50788003093: tylko `zakres` (same docs), joby testowe pominięte | 50788003102 | nie dotyczy |
| T71 (#244) | #247 | `6140985` | 50788615072 zielony, `baza` pominięta | 50788615091 | nie dotyczy |
| T69 (#242) | #248 | `83ad3a6` | 50789697461 zielony, z `baza` | 50789697311 | 50789700960 zielony (zrzutów nie commitowano) |
| T70 (#243) | #246 | `732dfc2` | 50804205644 zielony, `baza` pominięta | 50804205512 | nie dotyczy |
| T73 (#250) | #251 | `05d94a1` | 50809744659 zielony, `baza` pominięta | 50809744682 | 50809744852 zielony |
| T72 (#245) | #252 | wynik w raporcie `T-245.md` | — | — | 50814671317 zielony, artefakt pobrany |
| T74 (#255) | #256 | `ae67137` | 50901435860 zielony (po dwóch naprawach CI testu napisów), `baza` pominięta | — | 50901435862 zielony, zrzuty punktu z 50897513453 |

„Zielony” oznacza joby `lint`, `typecheck`, `test`, `build`, `audit`, `integracja` i `e2e`. Job `baza` działał w
PR z migracją (T69): reset od zera, pgTAP, `db lint`, typy.

Wcześniejsze przebiegi z czerwonym jobem (opis w raportach zadań):

- `test` na PR #246 i #247 (runy 50784110204, 50784108132): martwe odnośniki do wydania N16 w
  `docs/techniczna/` po starcie cyklu, czyli błąd `main`, naprawiony w PR #249.
- `e2e` na PR #246: strict mode w nowym teście W-90 i ucięte tytuły kart przy 280 px (runy 50788196526,
  50793747508), potem `W-87-dostarczone.spec.ts` po zawijaniu tytułów (50799060706); poprawki w T70 i dwie
  decyzje orkiestratora.
- Testy niestabilne w webkit (W-82/K4, W-86/K3, F-09/K3, F-15/K4) przechodziły w powtórce.

**QA M27:** PASS (`docs/08-qa/raport-M27.md`, PR #253, testowany `b3a5061`). Run 50823423970:

- E2E: chromium 216/216, webkit 216/216, `lancuch` 1/1. W webkit F-15/K4 był niestabilny i przeszedł w powtórce (znany przypadek).
- Integracja: 93/93 w 13 plikach.
- Nowy test przepływu `e2e/qa/M27-tablica-menu-b2b-przeplyw.spec.ts` (W-90, W-91 i dostawa N16) przeszedł w obu przeglądarkach.
- W-89–W-91 są spełnione, O-1–O-7 sprawdzone. Nie ma zgłoszeń 🔴 ani 🟡.
- gitleaks na commitach N17 nie znalazł wycieków.

Job `e2e` po commicie raportu padł raz przy pobieraniu obrazów Supabase (`toomanyrequests`) i przeszedł w powtórce.

T74 doszło po QA M27, z odbioru właściciela. Sprawdza je pełny job `e2e` na PR #256: 445 testów w chromium,
webkit i `lancuch`, razem z `e2e/qa/M27-tablica-menu-b2b-przeplyw.spec.ts`. Review dało PASS. Osobnego QA
kamienia nie powtarzano.

**Baza:** `shctl db test` po T69: 30 plików, 2808 asercji (`T-242.md`), w tym `n17_jedna_rola.sql` (21).

Lokalnie na gałęzi T72:

| Komenda | Wynik | Przed N17 (`wydanie-N16.md`) |
|---|---|---|
| `pnpm lint:prog` | 134 błędy, próg 143 | 134 |
| `pnpm typecheck` | zielone | zielone |
| `pnpm test` | 81 plików, 1045 testów | 80 plików, 1027 testów |
| `pnpm build` | zielony | zielony |
| `bash scripts/check-dod.sh` | OK (tryb M) | OK |

## Uruchomienie i wdrożenie

Uruchomienie lokalne bez zmian: `README.md`, „Uruchomienie”, albo `docs/techniczna/uruchomienie.md`. Po
przejściu na N17 trzeba wykonać nową migrację: `shctl db reset --projekt lodovato` (od zera, z seedem) albo
`shctl db migrate --projekt lodovato`. Konto …02 z seeda loguje się wtedy jako administrator.

Wdrożenie: sekcja „Migracje i kolejność przy produkcji”.

## Cofnięcie

Commity zadań to squash-merge, więc `git revert SHA` bez `-m`. Każdy rewert może zgłosić konflikt na raporcie
`docs/07-realizacja/T-NR.md` (numer PR dopisany przez `shctl task close`): raport zostawiamy (`git add`, potem
`git revert --continue`). Kolejność ustalono z list plików commitów (`git show --stat`); próbnych rewertów i
migracji cofającej nie uruchamiano.

| Co cofnąć | Jak | Baza |
|---|---|---|
| Menu punktu bez „Więcej” (T74) | `git revert fe13274` | Bez bazy. Punkt wraca do 4 pozycji i „Więcej” z „Wyloguj” w stopce, napisy znów łamią się w dowolnym miejscu; zrzuty punktu z workflow „Zrzuty” |
| Tablica na całą szerokość (T73) | `git revert 710e0f6` | Bez bazy. Wraca limit 1400 px: tablica przewija się w bok także na 1920 px. Zrzut `kompletacja_kolumny.png` (okno 1920 px) pokaże wtedy tylko część tablicy |
| Tablica w jednym rzędzie (T70) | Po T73: `git revert 677f18a` (T73 zmienia ten sam `W-90-tablica.spec.ts`) | Bez bazy. Wraca układ 3 + 2 i ucinanie tytułów |
| Menu klienta B2B (T71) | Po T74: najpierw `git revert fe13274`, potem `git revert 12a3b99` (T74 zmienia te same fragmenty `UkladDotykowy.tsx`, `uklad.test.tsx` i `W-91-menu-b2b.spec.ts` i używa `limitPozycji` z T71 w `POSDashboard.tsx`) | Bez bazy. Wraca „Więcej” u klienta B2B i w punkcie sprzedaży; menu klienta nie da się cofnąć osobno bez menu punktu |
| Jedna rola administratora (T69) | Decyzja właściciela. `git revert 4442089` (wraca `prezes.md`, „Prezes” na listach, testy), potem nowa migracja według nagłówka `20261221120000_n17_jedna_rola_administratora.sql`: `drop trigger if exists straz_roli_bez_prezesa on public.user_roles`, `drop function` `private.straz_roli_bez_prezesa()` i `private.n17_zamien_prezesa_na_administratora()`; `supabase/tests/n17_jedna_rola.sql` usunąć, wpisy w `katalog.sql` cofnąć; `shctl db reset`, `shctl db test`, PR z jobem `baza` | Zamiany kont nie da się cofnąć automatycznie (baza nie pamięta, które `admin` były `ceo`): rolę `ceo` wskazanym kontom przywraca ręcznie właściciel. Bez cofnięcia bazy aplikacja sprzed N17 działa (konta są `admin`), tylko nie nada roli Prezes |
| Instrukcje i zrzuty (T72) | Rewert PR #252 albo poprawka pliku w `docs/uzytkownik/` | Bez bazy |

Po cofnięciu kodu w tym samym PR poprawia się instrukcje (`docs/uzytkownik/`), zrzuty (workflow „Zrzuty”),
`docs/techniczna/` (`role-i-matryca.md`, `funkcje-brzegowe.md`, `baza-i-rls.md`, `architektura.md`,
`migracje.md`) i wiersze N17 w `AGENTS.md` i `README.md`.

## Znany stan

- Na starej bazie w chmurze N17 (tak jak N16) nie działa w pełni: sekcja „Migracje i kolejność przy
  produkcji”.
- W bazie zostają `ceo` w `app_role`, `is_admin_or_ceo` i 43 pary `ceo` w matrycy; historia zmian uprawnień
  pokazuje dawne wpisy z surową wartością `ceo`.
- „Uprawnienia”: grupa „Administracja” ma same wyszarzone pola (żadna rola poza administratorem nie ma tych
  widoków).
- Gęsty pasek telefonu (punkt sprzedaży, 8 pozycji): napis ma 9,5 px. Ikony stoją na dwóch wysokościach,
  bo napisy mają jedną albo dwie linie, a odstęp między liniami jest większy niż zamierzony (`leading-tight`
  znosi `tailwind-merge`). Uwagi z review PR #256 są w backlogu.
- Zrzuty `docs/uzytkownik/zrzuty/b2b/*-telefon.png` powstały przed T74 i pokazują dawne łamanie napisów
  („KATALO/G”). Kod po T74 łamie je tylko między wyrazami albo w miękkim łączniku (W-91 w `uklad.test.tsx`
  i `W-91-menu-b2b.spec.ts`); zrzuty odświeży kolejny przebieg workflow „Zrzuty” (backlog).
- W widoku „Kompletacja” na szerokim ekranie nagłówek strony (logo, maks. 1400 px) jest węższy niż treść
  (`T-250.md`, „Drobne uwagi”; widać na `logistyka/kompletacja_kolumny.png`).
- `TruckInventory` („Na pace”) w „Trasach” pokazuje auto zalogowanego przy filtrze innego kierowcy (sprzed N17).

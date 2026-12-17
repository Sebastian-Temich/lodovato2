# Wydanie N15: Instrukcja w menu i dokumentacja (techniczne)

Zlecenie N15, kamienie M23–M24, zadania T58–T62 (issue #205–#209); ADR-037, ADR-038. Wymagania
W-82–W-84 (`docs/00-intake/specyfikacja.md`, karta `docs/00-intake/funkcje/W-82.md`). Plan:
`docs/04-plan/plan.md`. Raporty zadań: `docs/07-realizacja/T-205.md`–`T-209.md`. Po zamknięciu cyklu
specyfikacja, karta, plan i ten dokument przechodzą do `docs/cykle/M16-n15-dokumentacja/`.

N15 nie ma migracji, nowych zależności, nowych zmiennych aplikacji ani zmian w funkcjach brzegowych.

## Co zmieniono

Kolejność według merge'a na `main`. Commity zadań na `main` to squash-merge PR. Punkt odniesienia
„przed N15”: `2d4e3c6` (ostatni commit `main` przed startem cyklu, rodzic `37e8434`).

| Zadanie (issue), PR, commit | Wymagania | Zmiana |
|---|---|---|
| T58 (#205), PR #210, `3b9f63e` | W-82/K1–K6 | „Instrukcja” jako ostatni widok każdego z 6 paneli, poza matrycą uprawnień; strona instrukcji z rendererem Markdown i przełącznikiem ról; „Więcej” w pasku logistyki i kierowcy na telefonie |
| T61 (#207), PR #212, `8059049` | W-84 | Dokumentacja techniczna `docs/techniczna/`: spis i 10 rozdziałów |
| T59 (#206), PR #211, `992f4f8` | W-83 | Automat zrzutów: projekt Playwright `zrzuty`, workflow `zrzuty.yml`, 61 zrzutów PNG |
| T60 (#208), PR #213, `ee79eb4` | W-83, W-82/K2 | Instrukcje 8 ról z rozdziałem i zrzutem na każdy widok; test pokrycia |
| T62 (#209) | O-8 | Ta dokumentacja, `README.md` („Dokumentacja”, „Środowiska”), sprawdzenie granic |

### „Instrukcja” w aplikacji (ADR-037)

| Element | Jak działa |
|---|---|
| Rejestr | `src/lib/widoki.ts` dokłada na końcu każdego panelu wpis `PANEL.instrukcja` (grupa „Pomoc”) z flagą `pozaMatryca`. Adres: `?widok=instrukcja` |
| Dostęp | `widokiRoli` (`src/types/auth.ts`) pokazuje „Instrukcję” w panelu, w którym rola ma co najmniej jeden widok matrycy. Wpisy matrycy jej nie dotyczą, a bez matrycy (stara baza) działa tak samo |
| Matryca | Bez zmian: 43 widoki i 74 pary. Ekran „Uprawnienia” i porównanie rejestru z migracjami pomijają `pozaMatryca` (`wMatrycy`) |
| Rola bez widoków | Nadal `/brak-widokow`: `sciezkaStartowa` i `ProtectedRoute` nie liczą „Instrukcji” |
| Treść | `src/components/instrukcja/tresc.ts` wczytuje `docs/uzytkownik/<rola>.md` i zrzuty w czasie budowania. Dokument w repo i strona w aplikacji to ten sam plik |
| Renderer | `src/lib/markdown.ts`: własny, bez biblioteki i bez surowego HTML (znacznik z pliku jest tekstem) |
| Przełącznik ról | „Pokaż instrukcję roli” tylko dla `admin` i `ceo`. Wybór w stanie komponentu, odświeżenie wraca do własnej roli; parametr adresu jest ignorowany |

### Nawigacja na telefonie

| Panel | Przed N15 | Po N15 |
|---|---|---|
| Logistyka, kierowca (do 767 px) | Pasek z 6 pozycjami | Pulpit, Kompletacja, Auto, Trasy i „Więcej” (Zwroty i puste, Stan mroźni, Instrukcja) |
| Klient B2B (telefon i tablet) | Start, Katalog, Koszyk, Zamówienia, Dostawy | Start, Katalog, Koszyk, Zamówienia i „Więcej” (Dostawy, Instrukcja) |
| Punkt sprzedaży | Cztery pozycje i „Więcej” | Bez zmian, „Instrukcja” na końcu listy „Więcej” |
| Panele z menu bocznym | Grupy widoków | Na końcu nowa grupa „Pomoc” z „Instrukcją” |

Reguła jest wspólna: najwyżej 5 pozycji w pasku (`POZYCJE_PASKA`), reszta w „Więcej”.

## Workflow zrzutów

`.github/workflows/zrzuty.yml` („Zrzuty”) robi zrzut każdego widoku z rejestru na lokalnym Supabase w
runnerze. Nie łączy się z chmurą i nie używa GitHub Secrets.

| Element | Wartość |
|---|---|
| Start | PR ze zmianą w `e2e/zrzuty/` albo `docs/uzytkownik/`, oraz ręcznie (Run workflow) |
| Test | Projekt Playwright `zrzuty` (chromium), dodawany tylko przy `ZRZUTY=1`, poza `pnpm test:e2e` i jobem `e2e` |
| Lista | Z `src/lib/widoki.ts` (`e2e/zrzuty/widoki.ts`): nowy widok daje nowy zrzut |
| Wynik | 61 plików: admin 19, produkcja 4, magazyn 4, logistyka 6 i 6 `-telefon`, pos 7 `-telefon` i 7 `-tablet`, b2b 4 `-telefon` i 4 `-tablet` |
| Rozmiary | Komputer 1280×800, telefon 390×844, tablet 900×1200 |
| Dane | Seed z datami przesuniętymi na 15.12.2026 12:00 (`przygotuj-dane.sql`, tylko baza runnera), atrapa OpenStreetMap |
| Dane osobowe | `e2e/zrzuty/maski.ts` zasłania e-maile, nazwę zalogowanego konta, telefony, hasła i PIN-y. Brak wymaganej maski czerwieni test |
| Artefakt | `zrzuty-dokumentacji`, dostępny 14 dni |

**Odświeżenie po zmianie wyglądu aplikacji:**

1. Uruchom „Zrzuty” ręcznie na gałęzi ze zmianą (GitHub, Actions, Run workflow).
2. Pobierz artefakt: `gh run download NUMER_PRZEBIEGU -n zrzuty-dokumentacji`. W środku są ścieżki jak w
   repo (`docs/uzytkownik/zrzuty/…`).
3. Obejrzyj nowe pliki pod kątem danych osobowych, podmień je w repo i otwórz PR.

Workflow nie rusza sam po zmianie w `src/`, a zrzutów nie commituje.

## Granice N15 (scenariusz O-8)

Sprawdzenie: `git diff --name-status 2d4e3c6 962f1d0` (`962f1d0` = `main` przy starcie T62). Samo T62
dodaje do tego `README.md`, dwa dokumenty wydania i raport `T-209.md`.

| Sprawdzenie | Wynik |
|---|---|
| `git diff --stat 2d4e3c6 962f1d0 -- supabase/migrations package.json pnpm-lock.yaml` | Pusty |
| To samo dla całego `supabase/`, `pnpm-workspace.yaml`, `scripts/`, `index.html`, `.env.example`, konfiguracji Vite, Vitest, ESLint, Tailwind i TypeScript | Pusty |
| `.github/` | Tylko nowy `workflows/zrzuty.yml`; `ci.yml` i `sh.yml` bez zmian |
| `grep -rn dangerouslySetInnerHTML src/components/instrukcja src/lib/markdown.ts` | Brak wyników |

### Pliki zadań

**T58**

- Aplikacja: `src/lib/widoki.ts`, `src/lib/markdown.ts` (nowy), `src/types/auth.ts`,
  `src/components/ProtectedRoute.tsx`, `src/components/admin/AdminUprawnienia.tsx`,
  `src/components/uklad/UkladBiurowy.tsx`, `src/components/instrukcja/` (nowy: `StronaInstrukcji.tsx`,
  `WidokInstrukcji.tsx`, `tresc.ts`), `src/pages/`: `AdminDashboard.tsx`, `B2BDashboard.tsx`,
  `LogisticsDashboard.tsx`, `POSDashboard.tsx`, `ProductionDashboard.tsx`, `WarehouseDashboard.tsx`.
- Nowe testy: `src/lib/markdown.test.ts`, `src/components/instrukcja/StronaInstrukcji.test.tsx`,
  `src/components/instrukcja/tresc.test.ts`, `e2e/instrukcja/W-82-menu.spec.ts`,
  `e2e/instrukcja/W-82-strona.spec.ts`.
- Zmienione testy: `src/components/uklad/uklad.test.tsx`, `src/components/admin/AdminUprawnienia.test.tsx`,
  `src/components/admin/pulpit/PanelAdmina.test.tsx`, `src/components/b2b/PanelKlienta.test.tsx`,
  `src/components/logistics/PanelLogistyki.test.tsx`, `src/components/pos/PanelPunktu.test.tsx`,
  `src/components/production/PanelProdukcji.test.tsx`, `src/components/warehouse/PanelMagazynu.test.tsx`,
  `src/hooks/useWidokiRoli.test.tsx`, `src/pages/BrakWidokow.test.tsx`,
  `tests/jednostkowe/widoki.test.ts`, `tests/jednostkowe/widoki-rejestr.test.ts`, `e2e/wspolne/menu.ts`,
  `e2e/admin/W-63-panel-v2.spec.ts`, `e2e/admin/W-69-uprawnienia.spec.ts`,
  `e2e/operacje/W-64-magazyn-v2.spec.ts`, `e2e/operacje/W-65-logistyka-v2.spec.ts`,
  `e2e/operacje/W-66-produkcja-v2.spec.ts`, `e2e/pos-b2b/W-67-punkt-v2.spec.ts`,
  `e2e/pos-b2b/W-68-klient-b2b-v2.spec.ts`, `e2e/pos-b2b/F-24-brak-ekranow-raportu-dziennego.spec.ts`.

**T59:** `.github/workflows/zrzuty.yml`, `playwright.config.ts`, `e2e/zrzuty/` (`maski.ts`,
`przygotuj-dane.sql`, `widoki.ts`, `zrzuty.spec.ts`), 61 plików PNG w `docs/uzytkownik/zrzuty/`.

**T60:** `docs/uzytkownik/` (`README.md`, `administrator.md`, `kierowca.md`, `klient-b2b.md`,
`logistyka.md`, `magazyn.md`, `prezes.md`, `produkcja.md`, `punkt-sprzedazy.md`),
`tests/jednostkowe/instrukcja-pokrycie.test.ts`, `e2e/instrukcja/W-82-zrzut.spec.ts`,
`src/components/instrukcja/StronaInstrukcji.test.tsx`.

**T61:** `docs/techniczna/` (`README.md`, `architektura.md`, `baza-i-rls.md`, `funkcje-brzegowe.md`,
`mapy.md`, `migracje.md`, `role-i-matryca.md`, `testy-i-ci.md`, `uruchomienie.md`,
`wdrozenie-i-przekazanie.md`, `zmiany-na-zywo.md`).

**T62:** `docs/wydanie/techniczna/wydanie-N15.md`, `docs/wydanie/produktowa/N15.md`, `README.md`.

Każde zadanie ma też raport `docs/07-realizacja/T-NR.md`.

### Porównanie z „Zakresem autoryzacji” planu

| Pliki | Ocena |
|---|---|
| Pliki z kolumny „Pliki (własne)” i nowe testy | W zakresie |
| Istniejące testy menu, paska i liczby widoków (T58) | W zakresie: plan dopuszcza zmianę tam, gdzie zmienia się nawigacja albo liczba widoków |
| `src/hooks/useWidokiRoli.test.tsx`, `F-24-brak-ekranow-raportu-dziennego.spec.ts` | Poza listą z issue, ta sama przyczyna (pełna lista widoków). Decyzja w `T-205.md` |
| `StronaInstrukcji.test.tsx` zmieniony w T60 | Plik T58; jedna asercja o nagłówku. Decyzja w `T-208.md` |
| `src/pages/BrakWidokow.tsx`, `src/components/uklad/MenuBoczne.tsx` | W zakresie, ale zmiana okazała się niepotrzebna |

### Pozostałe pliki w diffie (nie z zadań)

| Pliki | Skąd |
|---|---|
| `docs/00-intake/`, `docs/04-plan/` (z ADR-037, ADR-038), `docs/06-zadania/`, wiersz N15 w `AGENTS.md` i w tabeli „Stack” `README.md` | Etapy zlecenia, PR #202–#204 |
| `docs/cykle/M15-n14-mapa/` i usunięcie tych plików z `docs/00-intake/`, `docs/04-plan/`, `docs/06-zadania/`, `docs/08-qa/`, `docs/wydanie/`; `docs/konfiguracja.md`; szablony `DoD.md` | Start cyklu `37e8434`: przeniesienie dokumentów N14 bez zmiany treści |
| `CHANGELOG.md`, `docs/Projekt.md`, `docs/historia.md`, `docs/decyzje.md`, `docs/metryki.md`, `docs/backlog-drobne.md`, `docs/06-zadania/index.md` | Pliki wspólne orkiestratora |

## Testy i CI

Źródło: `gh pr view NR --json headRefOid,mergeCommit,statusCheckRollup`.

| Zadanie | PR | Ostatni commit PR | CI | SH | Zrzuty |
|---|---|---|---|---|---|
| T58 (#205) | #210 | `116cfab` | 50050507830 zielony | 50050507853 | nie dotyczy |
| T59 (#206) | #211 | `154b0ed` | 50058542485 zielony | 50058542383 | 50058542553 zielony |
| T61 (#207) | #212 | `fe397a5` | 50056104861, same dokumenty: joby testowe pominięte | 50056104843 | nie dotyczy |
| T60 (#208) | #213 | `e85af1e` | 50069696939 zielony | 50069696967 | 50069696935 zielony |

„Zielony” oznacza joby `lint`, `typecheck`, `test`, `build`, `audit`, `integracja` i `e2e`. Job `baza`
był pominięty w każdym PR, bo N15 nie zmienia `supabase/`.

**Przebieg na kodzie równym `main`:** 50069696939 (PR #213). `git diff --stat e85af1e 962f1d0` dla
`src`, `e2e`, `tests`, `supabase`, `scripts`, `.github`, `package.json`, `pnpm-lock.yaml`,
`playwright.config.ts`, `docs/uzytkownik` i `docs/techniczna` jest pusty. Wynik e2e: 353 testy, 352 zielone i
1 niestabilny, zielony przy ponowieniu (F-03/K1 w webkit, test sprzed N15). Zrzuty: 61 z 61.

Lokalnie na gałęzi T62:

| Komenda | Wynik | Przed N15 (`wydanie-N14.md`) |
|---|---|---|
| `pnpm lint:prog` | 140 błędów, próg 143 | 140 |
| `pnpm typecheck` | zielone | zielone |
| `pnpm test` | 76 plików, 1018 testów | 72 pliki, 808 testów |
| `pnpm build` | zielony, główna paczka JS 1 412 kB (gzip 399 kB) | 1 409 kB (gzip 398 kB) |

Strona instrukcji to osobny plik JS (126 kB, gzip 39 kB), pobierany dopiero po wejściu w „Instrukcję”.
Zrzuty dodają do `dist/` 61 obrazów (3,8 MB); przeglądarka pobiera je przy wyświetleniu rozdziału.

### Co pilnuje zgodności instrukcji z aplikacją

`tests/jednostkowe/instrukcja-pokrycie.test.ts` (131 testów) wymaga rozdziału, zrzutu i przejścia dla
każdego widoku z rejestru oraz sprawdza obrazy i odnośniki w `docs/uzytkownik/` i `docs/techniczna/`. Nowy
widok bez rozdziału czerwieni `pnpm test`. Test nie porównuje opisu z ekranem: po zmianie przycisku albo
komunikatu tekst poprawia się ręcznie.

PR zmieniający tylko `docs/` nie uruchamia w CI jobów `test` i `build`, choć `docs/uzytkownik/` trafia do
aplikacji. Przed takim PR uruchom `pnpm test` i `pnpm build` lokalnie.

## Migracje

Brak. Lista wszystkich migracji z cofnięciem: `docs/techniczna/migracje.md`.

## Uruchomienie i wdrożenie

Uruchomienie lokalne bez zmian: `README.md`, „Uruchomienie”, albo `docs/techniczna/uruchomienie.md`. Po
przejściu na N15 nie trzeba resetować bazy. Droga na produkcję, `scripts/deploy-prod.sh` i przekazanie do
eksploatacji: `docs/techniczna/wdrozenie-i-przekazanie.md`.

N15 niczego nie wdraża. Kod trafia do Lovable przez synchronizację z GitHubem, a publikuje go wyłącznie
właściciel po osobnej decyzji.

- „Instrukcja” nie czyta bazy, więc działa też na starej bazie w chmurze.
- Publikacja obejmuje cały kod z `main`, także wcześniejsze zlecenia, których migracji stara baza nie ma.
  Skutki dla N14: `docs/cykle/M15-n14-mapa/wydanie/techniczna/wydanie-N14.md`.
- Treść instrukcji i zrzuty są plikami aplikacji, dostępnymi bez logowania dla osoby, która zna adres
  pliku. Repo też jest publiczne, więc nie wolno w nich umieszczać haseł, PIN-ów ani danych osobowych.

## Cofnięcie

Bez migracji i bez wpływu na dane: cofa się sam kod, nowym PR z pełnym CI. Commity zadań to squash-merge,
więc `git revert SHA` bez `-m`.

**Całe N15 w aplikacji**, w tej kolejności, w jednym PR:

1. `git rm e2e/qa/M23-M24-instrukcja-przeplyw.spec.ts` (test QA z PR #215, `6960da1`; usuwamy sam plik,
   bo revert `6960da1` cofnąłby też raporty QA `docs/08-qa/`).
2. `git revert ee79eb4` (T60: instrukcje ról i test pokrycia).
3. `git revert 992f4f8` (T59: workflow, projekt `zrzuty`, obrazy).
4. `git revert 3b9f63e` (T58: „Instrukcja” i „Więcej” w pasku).

Kolejność jest ważna: test QA używa widoków `pos.instrukcja` i `admin.instrukcja` z T58 (bez kroku 1
`typecheck` i `e2e` są czerwone), test pokrycia z T60 używa obrazów z T59 i renderera z T58. Każdy rewert
zgłasza konflikt tylko na raporcie `docs/07-realizacja/T-NR.md`, bo `shctl task close` dopisał w nim
numer PR: raport zostawiamy (`git add`, potem `git revert --continue`).

Sprawdzone próbnie 2026-12-17 na gałęzi T62 (przed QA), bez commita: po trzech rewertach
`git diff --stat 2d4e3c6` dla `src`, `e2e`, `tests`, `supabase`, `scripts`, `playwright.config.ts`,
`.github`, `package.json` i `docs/uzytkownik` był pusty. Na `main` po QA jedynym innym commitem w tych
katalogach jest `6960da1` (`git log 2d4e3c6..main -- …`), a jego plik w `e2e/` usuwa krok 1; po czterech
krokach diff jest więc pusty. Testów po cofnięciu nie uruchamiano.

Potem w tym samym PR poprawia się wzmianki o „Instrukcji” i zrzutach w `README.md`, `AGENTS.md` i
`docs/techniczna/` (`README.md`, `role-i-matryca.md`, `testy-i-ci.md`). Dokumentacja techniczna może zostać.

**Tylko część:**

| Co cofnąć | Jak |
|---|---|
| Sam automat zrzutów | Usuń `zrzuty.yml`, `e2e/zrzuty/` i projekt `zrzuty` z `playwright.config.ts`. Obrazy zostaw, bo wymaga ich test pokrycia. Nie używaj tu rewertu `992f4f8`: skasowałby obrazy |
| Sama treść instrukcji roli | Popraw plik w `docs/uzytkownik/`; bez zmiany kodu |
| Samo „Więcej” w pasku logistyki | Bez osobnego cofnięcia: 7 pozycji nie mieści się na telefonie (ADR-037). Inny układ to nowa decyzja właściciela |

## Znany stan

- Nieaktualne zdania o N15 „w toku” w `docs/techniczna/README.md` i `testy-i-ci.md` poprawione w PR
  wydania.
- Kotwice `{#panel-zakladka}` działają w aplikacji. Na GitHubie widać je jako tekst w nagłówku, a
  odnośniki do rozdziałów nie przewijają strony.
- Odnośniki do instrukcji innych ról są w aplikacji zwykłym tekstem; administrator i prezes używają
  przełącznika.
- Kierownik punktu bez przypisanego punktu widzi „Brak przypisanej lokalizacji” bez menu, więc nie otworzy
  „Instrukcji” (zachowanie sprzed N15).
- Pola dat na zrzutach mają format mm/dd/yyyy (przeglądarka w CI); instrukcje podają format polski.
- Usterki wyglądu widoczne na zrzutach są w `docs/backlog-drobne.md` (wpisy T-206 i T-208). Po ich
  naprawie trzeba odświeżyć zrzuty.

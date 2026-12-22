# Testy i CI

[Spis treści](README.md)

## Rodzaje testów

| Rodzaj | Gdzie | Komenda | Wymaga |
|---|---|---|---|
| Jednostkowe i komponentów | `src/**`, `tests/jednostkowe/` | `pnpm test` | Niczego |
| Baza (pgTAP) | `supabase/tests/` | `shctl db test --projekt lodovato` albo `supabase test db` | Lokalnej bazy |
| Integracyjne | `tests/integracja/` | `pnpm test:integracja` | Lokalnej bazy i edge functions |
| End-to-end | `e2e/` | `pnpm test:e2e` | Lokalnej bazy z seedem, buildu i przeglądarek |

### Baza

- `rls_macierz.sql`: dostęp każdej roli do każdej tabeli ([Baza i RLS](baza-i-rls.md)).
- `katalog.sql`: lista polityk, funkcji, ich ustawień i grantów. Każda zmiana obiektu bazy wymaga
  świadomej zmiany tego pliku.
- `rls_*`, `rpc_*`: własność wierszy i zachowanie funkcji.
- `n7_*`–`n18_*`, `l2_*`: reguły dodane w kolejnych zleceniach. N16: `n16_dostawa_odbiorcy.sql`
  (potwierdzenie tylko przez odbiorcę, załadunek z kierowcą, straże, naprawa) i
  `n16_kierowca_logistyka.sql` (kierowca z uprawnieniami logistyka, matryca widoków). N17:
  `n17_jedna_rola.sql` (zamiana `ceo` → `admin`, odmowa nadania `ceo`, ten sam dostęp dawnego prezesa i
  administratora). N18: `n18_hasla.sql` (konto tymczasowe i stary token bez dostępu dla każdej roli, granty RPC,
  konta sprzed migracji).
- Konto wstawione w pgTAP jako `postgres` ma własne hasło, nie tymczasowe, więc testy nie muszą nic ustawiać.
- Seed od N17 nie ma konta z rolą `ceo`. Testy, które sprawdzają zachowanie bazy dla tej wartości
  (`n12_uprawnienia_widokow`, `n14_widok_mapa_punktow`, `n16_dostawa_odbiorcy`, `rls_macierz`, `rpc_role`),
  nadają ją kontu …02 w swojej transakcji jako `postgres`; wyzwalacz przepuszcza tę rolę.

### Integracyjne

Sprawdzają to, czego nie widać w jednej sesji bazy: edge functions, dostęp bez logowania, odrzuconą
rejestrację oraz równoległe zapisy (wydania, zamówienia, numery partii i zamówień). Od N18 także blokadę sesji
(`n18-blokada.test.ts`), zmianę hasła (`edge-konto-haslo.test.ts`) i utratę dostępu na drugim urządzeniu
(`w94-dwa-urzadzenia.test.ts`).

Test, który zakłada konto przez Auth admin API, woła wcześniej RPC `konto_zgoda_zalozenia`, a potem
`haslo_zakoncz_zmiane`, żeby konto nie zostało z hasłem tymczasowym. Robią to gotowe fikstury w
`tests/integracja/fikstury/` i `e2e/fikstury/`.

### End-to-end

Playwright, jeden worker, w CI jedno ponowienie.

| Projekt | Przeglądarka | Zakres |
|---|---|---|
| `chromium`, `webkit` | Chromium, WebKit | Wszystkie testy poza łańcuchem |
| `lancuch` | Chromium | `e2e/lancuch/`: od produkcji do odbioru, zrzut po każdym kroku |

`BASE_URL` kieruje testy na działającą aplikację. Bez niej Playwright sam podaje zbudowaną aplikację.
Pliki nazwane `F-NN` i `W-NN` odpowiadają kartom funkcji i wymagań. Mapy używają atrapy OpenStreetMap.

## Znany błąd w teście

Błąd wykryty testem, którego nie naprawia bieżące zlecenie, dostaje oznaczenie oczekiwanej porażki z
numerem `B-NN`: `test.fails` w Vitest, `test.fail()` w Playwright, `todo` w pgTAP. Naprawa zdejmuje
oznaczenie, a test zostaje jako regresja
([ADR-003](../04-plan/adr/ADR-003-testy-stanu-obecnego-i-uprawnien.md)).

## Workflow `ci.yml`

[ci.yml](../../.github/workflows/ci.yml) działa na każdym PR, po zmianie `main` i ręcznie. Korzysta
tylko z lokalnego Supabase w runnerze, bez chmury i bez GitHub Secrets.

| Job | Co uruchamia | Blokuje |
|---|---|---|
| `zakres` | `scripts/ci-zakres.sh`: wybiera joby według zmienionych plików | Tak |
| `lint` | `pnpm lint:prog` | Tak |
| `typecheck` | `pnpm typecheck` | Tak |
| `test` | `pnpm test` | Tak |
| `build` | `pnpm build` | Tak |
| `audit` | `pnpm audit` | Nie, raport |
| `baza` | Start i reset od zera, `supabase test db`, `supabase db lint --local`, typy bazy | Tak |
| `baza`, krok „Advisors” | `supabase db advisors --local` | Nie, raport |
| `integracja` | `supabase functions serve`, `pnpm test:integracja` | Tak |
| `e2e` | Build z kluczami lokalnymi, `pnpm test:e2e` | Tak |

Każdy job aplikacji zaczyna od `pnpm install --frozen-lockfile`.

**Dobór jobów na PR:**

- sama dokumentacja (`docs/`, `*.md`, `.lovable/`): żaden job testowy;
- same skrypty, testy jednostkowe, integracyjne albo pgTAP: bez `e2e`;
- `baza` tylko przy zmianie w `supabase/`, `package.json`, `pnpm-lock.yaml` albo `ci.yml`.

**Po scaleniu na `main`** działa tylko job `zakres`, a pozostałe są pomijane, bo pełne testy przeszły na
PR. Zielony wynik commita na `main` nie znaczy więc, że uruchomiono na nim testy. **Uruchomienie
ręczne** włącza wszystko.

Uwaga: pliki `docs/uzytkownik/*.md` trafiają do aplikacji
(„Instrukcja”), ale PR z samą dokumentacją nie uruchamia `test` ani `build`. Przed takim PR uruchom
lokalnie `pnpm test` i `pnpm build`.

### Artefakty

| Nazwa | Kiedy | Zawartość |
|---|---|---|
| `typy-lokalne` | Job `baza` | Typy TypeScript z bazy po migracjach, do porównania z `types.ts` |
| `playwright-report` | Czerwony `e2e` | Raport, zrzuty i ślady błędów |
| `lancuch-zrzuty` | Każdy `e2e` | Zrzuty testu łańcucha |

## Workflow `sh.yml`

[sh.yml](../../.github/workflows/sh.yml) pilnuje procesu: `check-dod` sprawdza dokumenty etapów, a
`gitleaks` szuka sekretów w repo.

## Zrzuty do dokumentacji

Zrzuty ekranu w instrukcjach użytkownika robi CI, nie człowiek. Zasady ustala
[ADR-038](../04-plan/adr/ADR-038-jedna-tresc-instrukcji-i-zrzuty-z-ci-n15.md), a wdraża je osobne
zadanie N15 (T59, #206, PR #211); workflow jest na `main`.

| Element | Wartość |
|---|---|
| Workflow | `.github/workflows/zrzuty.yml` |
| Uruchomienie | PR ze zmianą w `e2e/zrzuty/` albo `docs/uzytkownik/`, oraz ręcznie |
| Projekt Playwright | `zrzuty` (`e2e/zrzuty/`, Chromium), włączany zmienną `ZRZUTY=1`, poza `pnpm test:e2e` |
| Dane | Lokalny Supabase z seedem, atrapa OpenStreetMap, stała data |
| Artefakt | `zrzuty-dokumentacji` |
| Miejsce w repo | `docs/uzytkownik/zrzuty/<panel>/<zakladka>.png`, warianty `-telefon` i `-tablet`; zrzut okna w widoku: `<zakladka>_<opis>.png` (od N16 `logistyka/kompletacja_zaladuj.png`, `OKNO_ZALADUNKU` w `e2e/zrzuty/widoki.ts`). Od N18 logowanie i hasła w `konto/` oraz `admin/uzytkownicy_dodaj.png` i `uzytkownicy_resetuj.png` (`ZRZUTY_KONTA`) |
| Rozmiary okna | Komputer 1280×800, telefon 390×844, tablet 900×1200; cała tablica Kompletacji `logistyka/kompletacja_kolumny.png` w oknie 1920×1000 (`TABLICA_KOMPLETACJI`, od N17), bo tablica przestaje przewijać się w bok dopiero od ok. 1720 px |

Odświeżenie po zmianie wyglądu: uruchom workflow, pobierz artefakt, zamień pliki w
`docs/uzytkownik/zrzuty/` i otwórz PR. Adresy e-mail, loginy, telefony i PIN-y są na zrzutach zakryte;
nowy ekran z takimi danymi wymaga dopisania maski w `e2e/zrzuty/maski.ts`. Formularze haseł nie mają maski pól,
żeby było je widać: test wymaga za to, żeby każde pole było puste, i niczego nie zapisuje. Zmiana w nagłówku
panelu (np. „Zmień hasło” w N18) zmienia wszystkie zrzuty paneli.

## Próg lintu

`scripts/lint-prog.mjs` liczy błędy ESLint i porównuje je z progiem zapisanym w tym pliku. Wynik
powyżej progu czerwieni CI. Projekt przejęto z 204 błędami, więc próg pozwala je usuwać stopniowo. Po
porządkach obniż próg, nigdy go nie podnoś.

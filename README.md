# Welcome to your Lovable project

## Stack

| Obszar | Wartość |
|---|---|
| Aplikacja | React 18 + Vite 5 + TypeScript, shadcn/ui + Tailwind, TanStack Query (SPA z Lovable) |
| Backend | Supabase: Postgres z RLS, Auth, Realtime, edge functions (Deno) |
| Pakiety | pnpm (od zadania szkieletu M1, `docs/04-plan/adr/ADR-001-menedzer-pakietow.md`) |
| Testy | Vitest, pgTAP (`supabase/tests/`), Playwright 1.61.1 (chromium + webkit, w CI) |
| Rozwój | Wyłącznie lokalny Supabase (`shctl db`, porty 55521–55529), `docs/04-plan/adr/ADR-002-lokalny-supabase-i-droga-na-produkcje.md` |
| Hosting | Lovable (publikuje wyłącznie właściciel) |
| Dokumentacja (N15) | Markdown w repo: `docs/uzytkownik/` (też „Instrukcja” w aplikacji, wbudowany renderer), `docs/techniczna/`; zrzuty z CI (workflow `zrzuty`, ADR-038) |

## Dokumentacja

| Dla kogo | Gdzie zacząć |
|---|---|
| Użytkownik aplikacji | [Instrukcje ról](docs/uzytkownik/README.md): rozdział ze zrzutem na każdy ekran. Ta sama treść jest w aplikacji, w pozycji „Instrukcja” na końcu menu |
| Programista, wdrożenie, utrzymanie | [Dokumentacja techniczna](docs/techniczna/README.md): architektura, baza i RLS, testy i CI, migracje z cofnięciem, wdrożenie, historia wydań |

## Uruchomienie

Wyłącznie lokalnie, bez bazy w chmurze (ADR-002). Wymagania: Node LTS (fnm), pnpm w wersji z pola
`packageManager` w `package.json`, Docker i `shctl` (serwer SH).

```sh
# 1. Zależności (pnpm, ADR-001)
pnpm install --frozen-lockfile

# 2. Lokalny Supabase (porty 55521–55529: API 55521, DB 55522, Studio 55523, Mailpit 55524)
shctl db start --projekt lodovato

# 3. Baza od zera: migracje z supabase/migrations i seed supabase/seed.sql (dane syntetyczne)
shctl db reset --projekt lodovato

# 4. Adres API i lokalne klucze do .env.local
shctl db status --projekt lodovato
```

Plik `.env.local` (wzór: `.env.example`, poza repo) wypełniasz wartościami z `shctl db status`:

```sh
VITE_SUPABASE_URL=http://127.0.0.1:55521
VITE_SUPABASE_PUBLISHABLE_KEY=<Klucz anon (lokalny) z shctl db status>
VITE_SUPABASE_PROJECT_ID=lokalny
```

`.env.local` ma pierwszeństwo przed innymi plikami `.env*`, więc aplikacja łączy się z lokalnym API.
Nigdy nie wpisujesz tam adresu ani kluczy z chmury.

```sh
# 5. Aplikacja na porcie 55526 (vite.config.ts bez zmian, port z linii poleceń)
pnpm dev --port 55526 --strictPort

# Na koniec pracy
shctl db stop --projekt lodovato
```

Aplikacja: <http://localhost:55526>, `/` przekierowuje na `/login`. Konta testowe opisuje nagłówek
`supabase/seed.sql`. Od N18 nie ma rejestracji ani e-maili z linkiem: konta zakłada i hasła resetuje administrator
w „Użytkownicy”.

Testy i sprawdzenia:

| Komenda | Co sprawdza | Gdzie |
|---|---|---|
| `pnpm lint:prog` | ESLint z progiem 143 błędów (`scripts/lint-prog.mjs`; `pnpm lint`: sam ESLint) | lokalnie, CI |
| `pnpm typecheck` | TypeScript: `tsconfig.app.json` (aplikacja) i `tsconfig.test.json` (`tests/`, `e2e/`) | lokalnie, CI |
| `pnpm test` | Vitest: `src/**` i `tests/jednostkowe/**` | lokalnie, CI |
| `pnpm build` | build Vite | lokalnie, CI |
| `shctl db test --projekt lodovato` | pgTAP z `supabase/tests/` | lokalnie, CI (`baza`) |
| `pnpm test:integracja` | Vitest na lokalnym Supabase (`SUPABASE_URL`, `SUPABASE_ANON_KEY`) | CI (`integracja`) |
| `pnpm test:e2e` | Playwright 1.61.1, chromium i webkit | CI (`e2e`) |

## Środowiska

Stan po zleceniach N1–N18 (ADR-002). Droga na produkcję i lista kontrolna:
[Wdrożenie i przekazanie](docs/techniczna/wdrozenie-i-przekazanie.md).

| Środowisko | Stan | Opis |
|---|---|---|
| LOCAL | jest | Lokalny Supabase przez `shctl db` (porty 55521–55529) ze wszystkimi migracjami z repo, Vite na 55526, `.env.local` z `shctl db status`, seed z danymi syntetycznymi. Jedyne środowisko pracy wykonawców; bez bazy w chmurze |
| CI | jest | GitHub Actions na lokalnym Supabase w runnerze, bez chmury i bez GitHub Secrets. `ci.yml`: lint, typy, testy, build, audit, `integracja` (`functions serve`), `e2e` (Playwright) i `baza` (reset od zera, pgTAP) przy zmianie `supabase/` lub zależności. PR z samą dokumentacją nie uruchamia testów, a push na `main` tylko job `zakres`; pełny przebieg daje „Run workflow”. `zrzuty.yml`: zrzuty ekranu do dokumentacji. Szczegóły: [Testy i CI](docs/techniczna/testy-i-ci.md) |
| PREVIEW | brak | Brak podglądu dla PR. Podgląd edytora Lovable po synchronizacji widzi tylko właściciel |
| STAGING | brak | Powstanie razem z produkcją (decyzja właściciela 2026-12-14); `staging_url` pusty, brak `STAGING_DB_URL` |
| PROD | Lovable | Aplikacja publikowana z Lovable, ze starą bazą Supabase Cloud, bez dostępu agentów. Stara baza nie ma migracji z tego repo od M1, więc zmiany N1–N18 w bazie działają tylko w LOCAL i CI; „Instrukcja” (N15) nie potrzebuje bazy. Od N16 „Załaduj” zamówienia hurtowego i potwierdzenie dostawy przez odbiorcę nie mają zapisu zapasowego: publikacja tej wersji wymaga migracji N16 w bazie docelowej (`docs/cykle/M17-n16-dostawy-logistyka/wydanie/techniczna/wydanie-N16.md`). Od N17 aplikacja nie ma roli Prezes: przed publikacją baza docelowa potrzebuje też migracji N17 (zamiana kont `ceo` na `admin`), inaczej konta prezesa nie zobaczą żadnego panelu; kolejność w `docs/cykle/M18-n17-poprawki-przed-produkcja/wydanie/techniczna/wydanie-N17.md`. Od N18 migracja, trzy funkcje brzegowe i publikacja aplikacji idą w jednym kroku, a wszystkie istniejące konta dostają hasło tymczasowe: `docs/wydanie/techniczna/wydanie-N18.md`. Publikuje wyłącznie właściciel (Publish, Share, własna domena), po decyzji w `docs/decyzje.md`. Nowa baza i hosting to osobne zlecenie (ADR-002) |

Agenci nie publikują w Lovable, nie zmieniają ustawień projektu Lovable i nie łączą się z bazą w
chmurze. Synchronizacja Lovable z GitHubem zostaje włączona.

### Realtime (od N13)

Zmiany na żywo między panelami (W-71, `docs/04-plan/adr/ADR-033-odswiezanie-na-zywo-n13.md`)
korzystają z Supabase Realtime (Postgres Changes):

| Środowisko | Realtime |
|---|---|
| LOCAL | Działa w lokalnym Supabase (`shctl db start`); publikację `supabase_realtime` z tabelami łańcucha zakłada migracja `20261209180100_n13_publikacja_realtime.sql` przy `shctl db reset` |
| CI | Działa w Supabase runnera (`supabase start` bez studio, imgproxy, logflare, vector); propagację między panelami sprawdza test łańcucha (`e2e/lancuch/`, projekt Playwright `lancuch`, tylko chromium) w jobie `e2e` |
| PROD | Stara baza w chmurze nie ma migracji N13: publikacja ma tylko 5 tabel sprzed N13, więc reszta widoków odświeża się jak dawniej albo co 30 s (zapas ADR-033 pkt 4). Pełne działanie wymaga migracji publikacji w bazie docelowej, a przed produkcją sprawdzenia limitu połączeń Realtime planu Supabase (jedno połączenie na otwartą kartę zalogowanej osoby). Decyzja właściciela przy zleceniu produkcyjnym |

Jeden kanał na zalogowaną sesję otwiera `src/hooks/useOdswiezanieNaZywo.ts` (montowany w
`DashboardLayout.tsx`); mapa tabela → klucze zapytań jest w `src/lib/naZywo.ts`. Nowa tabela łańcucha
wymaga wpisu w publikacji (nowa migracja) i w mapie. Szczegóły, zgodność ze starą bazą i cofnięcie:
`docs/cykle/M14-porzadki-e2e/wydanie/techniczna/wydanie-N13.md`.

### Mapy OpenStreetMap (od N14)

Mapy lokalizacji, trasy i punktów (W-79–W-81, `docs/04-plan/adr/ADR-036-mapy-openstreetmap-n14.md`)
korzystają z usług OpenStreetMap bez konta, klucza i sekretów, zawsze z przeglądarki użytkownika. Wspólny
moduł: `src/components/mapa/` (adres kafelków i atrybucja w `stale.ts`), wyszukiwanie: `src/lib/geocode.ts`.

| Środowisko | Kafelki (`tile.openstreetmap.org`) i wyszukiwanie (`nominatim.openstreetmap.org`) |
|---|---|
| LOCAL | Prawdziwe usługi OSM z przeglądarki przy `pnpm dev` (potrzebny internet; bez niego mapa jest szara, reszta działa). Seed nie ma pinezek: ustawia się je w „Lokalizacje” › edycja punktu |
| CI | Bez połączeń z OSM: Vitest z atrapą wyszukiwania, Playwright przechwytuje oba adresy (`page.route`) i sprawdza brak zapytań do Nominatim przy wyświetleniu trasy |
| PROD | Stara baza w chmurze nie ma kolumn `pos_locations.lat/lng`: ekrany działają bez pinezek, zapis pinezki kończy się błędem (zapas w kodzie). Pełne działanie wymaga migracji N14 w bazie docelowej, a przed produkcją oceny ruchu do kafelków OSM (zasady użycia OSM; przy wzroście płatny dostawca kafelków zgodny z Leaflet, nowa decyzja właściciela). Decyzja właściciela przy zleceniu produkcyjnym |

Zasady: atrybucja „© autorzy OpenStreetMap” na każdej mapie; Nominatim tylko na kliknięcie „Znajdź na
mapie” i przy przypisaniu kierowcy do lokalizacji bez pinezki (limit 8 s, przycisk zablokowany 1 s po
wyszukiwaniu), nigdy przy wyświetleniu mapy ani przy pisaniu; ikony pinezek z bundla, bez CDN. „Nawiguj”
to link do Google Maps bez klucza. Szczegóły, migracje i cofnięcie:
`docs/cykle/M15-n14-mapa/wydanie/techniczna/wydanie-N14.md`.

## Project info

**URL**: https://lovable.dev/projects/REPLACE_WITH_PROJECT_ID

## How can I edit this code?

There are several ways of editing your application.

**Use Lovable**

Simply visit the [Lovable Project](https://lovable.dev/projects/REPLACE_WITH_PROJECT_ID) and start prompting.

Changes made via Lovable will be committed automatically to this repo.

**Use your preferred IDE**

If you want to work locally using your own IDE, you can clone this repo and push changes. Pushed changes will also be reflected in Lovable.

Requirements: Node.js LTS and pnpm (see „Uruchomienie” above).

Follow these steps:

```sh
# Step 1: Clone the repository using the project's Git URL.
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory.
cd <YOUR_PROJECT_NAME>

# Step 3: Install the necessary dependencies.
pnpm install --frozen-lockfile

# Step 4: Start the development server (local Supabase first, see „Uruchomienie”).
pnpm dev --port 55526 --strictPort
```

**Edit a file directly in GitHub**

- Navigate to the desired file(s).
- Click the "Edit" button (pencil icon) at the top right of the file view.
- Make your changes and commit the changes.

**Use GitHub Codespaces**

- Navigate to the main page of your repository.
- Click on the "Code" button (green button) near the top right.
- Select the "Codespaces" tab.
- Click on "New codespace" to launch a new Codespace environment.
- Edit files directly within the Codespace and commit and push your changes once you're done.

## What technologies are used for this project?

This project is built with:

- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS

## How can I deploy this project?

Publikację w Lovable (Share -> Publish) wykonuje wyłącznie właściciel; zobacz „Środowiska” wyżej.

## Can I connect a custom domain to my Lovable project?

Yes, you can!

To connect a domain, navigate to Project > Settings > Domains and click Connect Domain.

Read more here: [Setting up a custom domain](https://docs.lovable.dev/features/custom-domain#custom-domain)

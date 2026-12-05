# Dokumentacja techniczna: lodovato, zlecenie M1

M1 to testy i raport bez zmian aplikacji (Zasada M1, ADR-003). Wyniki: `raport-testow-M1.md`,
weryfikacja kodu: `weryfikacja-kodu-M1.md`.

## Uruchomienie lokalne

`README.md`, sekcje „Uruchomienie” i „Środowiska”: `pnpm install --frozen-lockfile`,
`shctl db start --projekt lodovato`, `shctl db reset --projekt lodovato` (migracje z repo i seed
`supabase/seed.sql` z danymi syntetycznymi), `.env.local` według `.env.example`, potem
`pnpm dev --port 55526 --strictPort`. Bez bazy w chmurze (ADR-002).

## Konfiguracja i zmienne środowiskowe

- Aplikacja: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PROJECT_ID`.
- Tylko proces testów e2e i integracyjnych: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (lokalne
  klucze z `shctl db status` albo, w CI, z `supabase status -o env`; nigdy z prefiksem `VITE_`).

## Wdrożenie

W M1 nie ma wdrożenia. Produkcja działa dalej w Lovable z dotychczasową bazą w chmurze; publikację w
Lovable wykonuje wyłącznie właściciel. Synchronizacja Lovable z GitHubem przenosi do Lovable zmiany z
`main`, ale M1 zmienia tylko testy, konfigurację narzędzi i dokumentację (nie `src/`).

Przeniesienie produkcji (nowy projekt Supabase Cloud, migracja lokalnej bazy, Vercel) to osobne
zlecenie. Wtedy wdrożenie wykonuje właściciel przez `scripts/deploy-prod.sh`; nowa baza nie dostaje
funkcji `qa-*` ani akcji `bootstrap_users` (N1) ani 8 kont technicznych z migracji
`20260423124558` (decyzja właściciela 2026-12-05).

## Baza danych i migracje

M1 dodało dwie migracje potrzebne do resetu bazy od zera (lokalnie i w CI, ADR-004). W bazie w
chmurze obie są bez skutku. Istniejących migracji nie zmieniano.

## Lista migracji

| Migracja | Co zmienia | Zgodna wstecz | Faza (expand/contract) |
|---|---|---|---|
| `20260305230826_app_role_logistics.sql` | `ALTER TYPE app_role ADD VALUE IF NOT EXISTS 'logistics'` przed migracją, która używa wartości `logistics`; w chmurze wartość już jest | tak | expand |
| `20260423124558_auth_users_reset_od_zera.sql` | zakłada 8 pustych kont technicznych (bez hasła, `@example.test`) tylko gdy `auth.users` jest pusta, żeby kolejna migracja nie łamała klucza obcego `profiles`; w bazie z kontami no-op | tak | expand |

## Plan rollbacku

- Wersja aplikacji do cofnięcia: nie dotyczy. M1 nie wdraża aplikacji; produkcja w Lovable bez zmian.
- Baza: nie dotyczy dla chmury (obie migracje to no-op na bazie z danymi). Lokalnie i w CI:
  `shctl db reset --projekt lodovato` odtwarza bazę od zera.
- Repozytorium: każdą zmianę M1 cofa revert PR (#4, #17, #18–#26), bez wpływu na produkcję.
- Kiedy cofamy i kto decyduje: właściciel, na wniosek orkiestratora, gdy zmiana z M1 psułaby
  synchronizację z Lovable albo build w Lovable (do 2026-12-05 build w Lovable przechodzi,
  potwierdzenie właściciela).

## Monitoring

Brak w M1. Stan repozytorium pilnuje CI (`.github/workflows/ci.yml`): pełne testy na PR, smoke na
`main`. Monitoring produkcji to część zlecenia przeniesienia produkcji.

## Przekazanie do eksploatacji

- Właściciel: publikacja w Lovable, decyzje o zleceniach poprawek (N1–N11 w `raport-testow-M1.md`)
  i o sprawach z rozmów (`produktowa/M1.md`, „Decyzje do podjęcia”).
- Orkiestrator: nowe zlecenia, utrzymanie CI, pliki wspólne. Następne zlecenie: N1 (zgoda
  właściciela 2026-12-05).
- Testy charakteryzacyjne z oznaczeniem `B-NNN` przechodzą dziś jako oczekiwane porażki; naprawa
  błędu zmienia test w zwykły (ADR-003), więc każda poprawka ma gotowy test.

## Znane ograniczenia

- 67 błędów z `raport-testow-M1.md` (21 🔴, 42 🟡, 4 ⚪), w tym funkcje serwerowe bez autoryzacji
  (E-001). Repo jest publiczne; ryzyko przyjął właściciel 2026-12-05 (`docs/decyzje.md`).
- Bazy w chmurze nie badano; ustalenia dotyczą stanu z repo.
- E2E uruchamia tylko CI; lokalnie lint, typy, testy jednostkowe i build.
- Pełny przebieg CI na `main` (wszystkie 224 testy e2e naraz, `raport-testow-M1.md`, „Ostatni
  przebieg CI”) nie był uruchomiony: push na `main` robi tylko smoke, a `gh workflow` jest
  zablokowane w profilach agentów. Każdy job przeszedł na scalonych PR (#22, #24, #25). Pełny
  przebieg uruchamia właściciel: GitHub › Actions › CI › „Run workflow” na `main`.

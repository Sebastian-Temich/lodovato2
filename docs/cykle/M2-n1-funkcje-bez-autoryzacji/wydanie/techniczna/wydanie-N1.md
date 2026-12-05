# Dokumentacja techniczna: wydanie N1 (usługa kont bez furtki, repo bez funkcji qa-*)

Zlecenie N1, kamień M4, issue #31 (W-01, W-02, W-03; ADR-005, ADR-006). Forma krótka.

## Co zmieniono

- `supabase/functions/admin-users/index.ts`: usunięty blok akcji wstępnego zakładania kont, który
  działał przed sprawdzeniem nagłówka `Authorization`, sesji i roli. Reszta funkcji bez zmian: każda
  akcja wymaga sesji z rolą `admin` albo `ceo`; nieznana akcja daje 400 „Nieznana akcja”.
- Usunięte katalogi trzech funkcji testowych `supabase/functions/qa-*` oraz `docs/tested_users.md`.
  W `supabase/functions/` zostają `admin-users` i `update-b2b-order`.
- `docs/test/POS_test.md`: sekcja danych dostępowych odsyła do konta `pos_leader` z lokalnego
  `supabase/seed.sql`, bez loginu i hasła.
- Testy (`tests/integracja/`): neutralna fikstura `fikstury/konta.ts` (konta `@example.test`, klucz
  `service_role` lokalnej bazy) zamiast fikstury czytającej kod funkcji `qa-*`; testy uprawnień każdej
  akcji `admin-users` (bez nagłówka, klucz anon, sesja `warehouse`, sesja admina, sesja `ceo`);
  `edge-qa-usuniete.test.ts` (B-209–B-212). Oznaczenia oczekiwanej porażki zdjęte tylko z B-605,
  B-208–B-212 i B-214; pozostałe (np. B-213) bez zmian.
- Karta `docs/00-analiza/funkcje/F-03.md`: „Znane problemy” i „Było → ma być”.
- Frontend (`src/`), polityki, RPC, migracje, seed i zależności: bez zmian.

## Uruchomienie lokalne

Bez zmian: `README.md`, „Uruchomienie” (lokalny Supabase przez `shctl db`, ADR-002). Testy
integracyjne (`pnpm test:integracja`) wymagają `supabase functions serve` i działają w jobie CI
`integracja`.

## Konfiguracja i zmienne środowiskowe

Bez nowych zmiennych.

## Testy i wynik CI

| Komenda / job | Wynik |
|---|---|
| `pnpm lint:prog` | lokalnie zielone: 203 błędy przy progu 204 (o 1 mniej niż w stanie wyjściowym) |
| `pnpm typecheck` | lokalnie zielone |
| `pnpm test` | lokalnie zielone, 20 testów |
| CI na PR #32 (run CI 47513598776, SH 47513598711) | wszystkie joby zielone: `lint`, `typecheck`, `test`, `build`, `audit`, `baza`, `integracja` (69 testów), `e2e` (chromium, webkit, w tym F-03), `check-dod`, `gitleaks` |

## Wdrożenie

Brak wdrożenia w N1. Zmiana dotyczy wyłącznie repo; produkcję wdraża wyłącznie właściciel ze swojego
urządzenia przez `scripts/deploy-prod.sh`, po osobnej decyzji (zlecenie nowej bazy). Agent nie
publikuje w Lovable.

## Baza danych i migracje

Brak migracji i zmian seeda.

## Lista migracji

| Migracja | Co zmienia | Zgodna wstecz | Faza (expand/contract) |
|---|---|---|---|
| brak | nie dotyczy | nie dotyczy | nie dotyczy |

## Plan rollbacku

- Wersja aplikacji do cofnięcia: revert PR zadania #31 na `main` (jeden commit merge'a). Frontend
  się nie zmienia, więc nie ma wdrożenia do cofnięcia.
- Baza: nie dotyczy (brak migracji).
- Kiedy cofamy i kto decyduje: gdy panel „Użytkownicy” przestanie działać po merge'u (e2e F-03
  czerwone); decyduje właściciel, revert wykonuje orkiestrator przez PR. Revert przywraca furtkę i
  funkcje testowe w repo, więc jest ostatecznością.

## Monitoring

Bez zmian. Regresję pilnuje CI: job `integracja` (testy B-605, B-208–B-212, B-214 i uprawnień
`admin-users`), job `e2e` (F-03) i job `gitleaks`.

## Przekazanie do eksploatacji

- Właściciel: publikacja w Lovable (synchronizacja przeniesie usunięcie funkcji `qa-*` i zmianę
  `admin-users` do projektu Lovable; publikację wykonuje wyłącznie właściciel), decyzja o kolejnym
  zleceniu (N2: dane firmy widoczne dla kont bez roli) i o nowej bazie produkcyjnej.
- Orkiestrator: utrzymanie CI; testy uprawnień `admin-users` i `edge-qa-usuniete` są regresją, więc
  każda zmiana usługi kont przechodzi przez nie w jobie `integracja`.
- Nowa baza produkcyjna (osobne zlecenie): wdrażać tylko funkcje z `supabase/functions/`
  (`admin-users`, `update-b2b-order`), bez funkcji `qa-*` i bez 8 kont technicznych z migracji
  `20260423124558`.

## Znane ograniczenia

- Stara baza w chmurze poza N1: wdrożona tam wersja `admin-users` z furtką i funkcje testowe działają
  dalej, a hasła kont się nie zmieniły (decyzja właściciela 2026-12-05). Zamknięcie przy zleceniu nowej
  bazy produkcyjnej.
- Historia git publicznego repo zawiera usunięte dane logowania (ADR-006, bez przepisywania
  historii).

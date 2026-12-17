---
etap: wydanie
status: done
iteracja: 2
akceptacja_wlasciciela: true
---

# DoD: Odbiór i dokumentacja

## Dokumentacja

- [x] `techniczna/` zawiera dokumentację w krótkiej formie (`wydanie-N15.md`; pełna dokumentacja techniczna `docs/techniczna/`)
- [x] `produktowa/` zawiera dokumentację w krótkiej formie (`N15.md`; instrukcje ról `docs/uzytkownik/`)
<!-- tylko-tryb:L -->
- [ ] `architektoniczna/` zawiera dokumentację
<!-- /tylko-tryb -->
- [x] `CHANGELOG.md` obejmuje wszystkie zadania (T58–T62, #205–#209)
- [x] `techniczna/` zawiera listę migracji i plan rollbacku (N15 bez migracji; „Cofnięcie” w `wydanie-N15.md`, lista migracji `docs/techniczna/migracje.md`)

## Funkcjonalność

- [x] Aplikacja uruchamia się według dokumentacji technicznej (komendy z `docs/techniczna/uruchomienie.md` = joby CI; build i e2e zielone na PR #215)
- [-] Wdrożenie przez `scripts/deploy-prod.sh` jest opisane dla właściciela (w pilocie bez deployu prod) (nie dotyczy: N15 bez wdrożenia, produkcja razem z właścicielem później; droga opisana w `docs/techniczna/wdrozenie-i-przekazanie.md`)

## Checklisty jakości

- [x] `metryki.md` jest uzupełniony (zadania #205–#209, przyczyny QA M23, M24)
- [x] Przekazanie do eksploatacji jest opisane w dokumentacji wydania (`wydanie-N15.md`, „Uruchomienie i wdrożenie”; `docs/techniczna/wdrozenie-i-przekazanie.md`)

## Checkpoint

- [x] Review etapu dało PASS (zaznacza reviewer, nie autor): PR #216, iteracja 2, commit 330376a
- [x] Właściciel odebrał projekt: 2026-12-17, „odbieram” (decyzje.md)
<!-- tylko-tryb:L -->
- [ ] Checkpoint 2 zaliczony
<!-- /tylko-tryb -->

---
etap: wydanie
status: done
iteracja: 0
akceptacja_wlasciciela: true
---

# DoD: Odbiór i dokumentacja

## Dokumentacja

- [x] `techniczna/` zawiera dokumentację w krótkiej formie (`wydanie-N16.md`; pełna dokumentacja techniczna `docs/techniczna/`, wiersz N16 w `docs/techniczna/README.md`)
- [x] `produktowa/` zawiera dokumentację w krótkiej formie (`N16.md`; instrukcje ról `docs/uzytkownik/` z nowymi zrzutami)
<!-- tylko-tryb:L -->
- [ ] `architektoniczna/` zawiera dokumentację
<!-- /tylko-tryb -->
- [x] `CHANGELOG.md` obejmuje wszystkie zadania (T63–T68 i T66.1, #220–#225, #230)
- [x] `techniczna/` zawiera listę migracji i plan rollbacku (migracje `20261218120000_n16_dostawa_odbiorcy.sql` i `20261218132957_n16_kierowca_logistyka.sql` w „Migracjach” `wydanie-N16.md` i w `docs/techniczna/migracje.md`; „Cofnięcie” w `wydanie-N16.md`)

## Funkcjonalność

- [x] Aplikacja uruchamia się według dokumentacji technicznej (komendy z `docs/techniczna/uruchomienie.md` = joby CI; build, integracja i e2e zielone na PR #237; po N16 `shctl db reset` albo `shctl db migrate`, „Uruchomienie i wdrożenie” w `wydanie-N16.md`)
- [-] Wdrożenie przez `scripts/deploy-prod.sh` jest opisane dla właściciela (w pilocie bez deployu prod) (nie dotyczy: N16 bez wdrożenia, produkcja razem z właścicielem później; kolejność migracji i publikacji w `wydanie-N16.md`, droga w `docs/techniczna/wdrozenie-i-przekazanie.md`)

## Checklisty jakości

- [x] `metryki.md` jest uzupełniony (zadania #220–#225 i #230, przyczyny review i QA M25, M26)
- [x] Przekazanie do eksploatacji jest opisane w dokumentacji wydania (`wydanie-N16.md`, „Uruchomienie i wdrożenie” i „Znany stan”; `docs/techniczna/wdrozenie-i-przekazanie.md`)

## Checkpoint

- [x] Review etapu dało PASS (zaznacza reviewer, nie autor) (PR #238, review Claude 2026-12-18)
- [x] Właściciel odebrał projekt (2026-12-18, decyzje.md)
<!-- tylko-tryb:L -->
- [ ] Checkpoint 2 zaliczony
<!-- /tylko-tryb -->

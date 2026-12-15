---
etap: wydanie
status: in-progress
iteracja: 0
akceptacja_wlasciciela: true
---

# DoD: Odbiór i dokumentacja

## Dokumentacja

- [x] `techniczna/` zawiera dokumentację w krótkiej formie
- [x] `produktowa/` zawiera dokumentację w krótkiej formie
<!-- tylko-tryb:L -->
- [ ] `architektoniczna/` zawiera dokumentację
<!-- /tylko-tryb -->
- [x] `CHANGELOG.md` obejmuje wszystkie zadania
- [x] `techniczna/` zawiera listę migracji i plan rollbacku

## Funkcjonalność

- [x] Aplikacja uruchamia się według dokumentacji technicznej
- [-] Wdrożenie przez `scripts/deploy-prod.sh` jest opisane dla właściciela (w pilocie bez deployu prod) (nie dotyczy: N14 bez wdrożenia, migracje tylko lokalnie i w CI, produkcja razem z właścicielem później; `techniczna/wydanie-N14.md`, „Skutki publikacji w Lovable i migracji w chmurze”)

## Checklisty jakości

- [x] `metryki.md` jest uzupełniony
- [x] Przekazanie do eksploatacji jest opisane w dokumentacji wydania

## Checkpoint

- [ ] Review etapu dało PASS (zaznacza reviewer, nie autor)
- [ ] Właściciel odebrał projekt
<!-- tylko-tryb:L -->
- [ ] Checkpoint 2 zaliczony
<!-- /tylko-tryb -->

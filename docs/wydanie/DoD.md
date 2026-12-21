---
etap: wydanie
status: review
iteracja: 0
akceptacja_wlasciciela: true
---

# DoD: Odbiór i dokumentacja

## Dokumentacja

- [x] `techniczna/` zawiera dokumentację w krótkiej formie (`wydanie-N17.md`; pełna dokumentacja techniczna `docs/techniczna/`, wiersz N17 w `docs/techniczna/README.md`)
- [x] `produktowa/` zawiera dokumentację w krótkiej formie (`N17.md`; instrukcje ról `docs/uzytkownik/` z nowymi zrzutami, `prezes.md` połączony z `administrator.md`)
<!-- tylko-tryb:L -->
- [ ] `architektoniczna/` zawiera dokumentację
<!-- /tylko-tryb -->
- [x] `CHANGELOG.md` obejmuje wszystkie zadania (T69–T74, #242–#245, #250, #255)
- [x] `techniczna/` zawiera listę migracji i plan rollbacku (migracja `20261221120000_n17_jedna_rola_administratora.sql` w „Migracjach i kolejności przy produkcji” `wydanie-N17.md` i w `docs/techniczna/migracje.md`; „Cofnięcie” w `wydanie-N17.md`)

## Funkcjonalność

- [x] Aplikacja uruchamia się według dokumentacji technicznej (komendy z `docs/techniczna/uruchomienie.md` = joby CI; build, integracja i e2e zielone na PR #253; po N17 `shctl db reset` albo `shctl db migrate`, „Uruchomienie i wdrożenie” w `wydanie-N17.md`)
- [-] Wdrożenie przez `scripts/deploy-prod.sh` jest opisane dla właściciela (w pilocie bez deployu prod) (nie dotyczy: N17 bez wdrożenia, produkcja ze stagingiem razem z właścicielem w osobnym zleceniu; kolejność migracji N16 → N17 → publikacja w `wydanie-N17.md`, droga w `docs/techniczna/wdrozenie-i-przekazanie.md`)

## Checklisty jakości

- [x] `metryki.md` jest uzupełniony (zadania #242–#245, #250 i #255, przyczyny review i QA M27)
- [x] Przekazanie do eksploatacji jest opisane w dokumentacji wydania (`wydanie-N17.md`, „Uruchomienie i wdrożenie” i „Znany stan”; `docs/techniczna/wdrozenie-i-przekazanie.md`)

## Checkpoint

- [ ] Review etapu dało PASS (zaznacza reviewer, nie autor)
- [ ] Właściciel odebrał projekt
<!-- tylko-tryb:L -->
- [ ] Checkpoint 2 zaliczony
<!-- /tylko-tryb -->

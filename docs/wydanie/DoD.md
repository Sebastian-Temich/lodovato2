---
etap: wydanie
status: in-progress
iteracja: 0
akceptacja_wlasciciela: true
---

# DoD: Odbiór i dokumentacja

## Dokumentacja

- [x] `techniczna/` zawiera dokumentację w krótkiej formie (`wydanie-N18.md` z wynikiem QA M28; pełna dokumentacja techniczna `docs/techniczna/`)
- [x] `produktowa/` zawiera dokumentację w krótkiej formie (`N18.md`; instrukcje ról `docs/uzytkownik/` z rozdziałem „Hasło i pierwsze logowanie” i nowymi zrzutami)
<!-- tylko-tryb:L -->
- [ ] `architektoniczna/` zawiera dokumentację
<!-- /tylko-tryb -->
- [x] `CHANGELOG.md` obejmuje wszystkie zadania (T75–T79, #260–#264)
- [x] `techniczna/` zawiera listę migracji i plan rollbacku (migracja `20261221230500_n18_haslo_tymczasowe.sql` w „Migracjach i kolejności przy produkcji” `wydanie-N18.md` i w `docs/techniczna/migracje.md`; „Cofnięcie” w `wydanie-N18.md`)

## Funkcjonalność

- [x] Aplikacja uruchamia się według dokumentacji technicznej (komendy z `docs/techniczna/uruchomienie.md` = joby CI; build, integracja i e2e zielone na PR #270; po N18 `shctl db reset`, „Uruchomienie i wdrożenie” w `wydanie-N18.md`)
- [-] Wdrożenie przez `scripts/deploy-prod.sh` jest opisane dla właściciela (w pilocie bez deployu prod) (nie dotyczy: N18 bez wdrożenia, produkcja ze stagingiem razem z właścicielem w osobnym zleceniu; kolejność migracja, funkcje brzegowe, publikacja i ustawienia Auth w `wydanie-N18.md`, droga w `docs/techniczna/wdrozenie-i-przekazanie.md`)

## Checklisty jakości

- [x] `metryki.md` jest uzupełniony (zadania #260–#264, przyczyny review i QA M28)
- [x] Przekazanie do eksploatacji jest opisane w dokumentacji wydania (`wydanie-N18.md`, „Migracje i kolejność przy produkcji”, „Uruchomienie i wdrożenie” i „Znany stan”; `docs/techniczna/wdrozenie-i-przekazanie.md`)

## Checkpoint

- [ ] Review etapu dało PASS (zaznacza reviewer, nie autor)
- [ ] Właściciel odebrał projekt
<!-- tylko-tryb:L -->
- [ ] Checkpoint 2 zaliczony
<!-- /tylko-tryb -->

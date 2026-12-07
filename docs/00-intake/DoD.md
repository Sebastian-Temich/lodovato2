---
etap: 00-intake
status: in-progress
iteracja: 0
akceptacja_wlasciciela: true
---

# DoD: Specyfikacja

## Dokumentacja

- [x] `specyfikacja.md` ma cel i kontekst, użytkowników, zakres, wymagania, typ projektu, stack, hosting, notatkę o designie, ryzyka i szacunek poglądowy
- [x] `zrodlo.md` zawiera pierwotne zlecenie
- [x] Każda funkcja użytkowa ma kartę `funkcje/W-NN.md` bez otwartych luk (`[?]`, `?`, TODO); `scripts/check-dod.sh` sprawdza sekcje
- [x] `lista-startowa.md` wymienia wszystko zewnętrzne od właściciela, z instrukcją przy każdej pozycji
<!-- tylko-tryb:L -->
- [-] `intake.md` powstał (nie dotyczy: tryb M)
- [-] `tech-proposal.md` powstał (nie dotyczy: tryb M)
- [-] `narzedzia.md` powstał (nie dotyczy: tryb M)
- [-] `wycena.md` powstała (nie dotyczy: tryb M)
<!-- /tylko-tryb -->

## Funkcjonalność

- [x] Typ projektu jest rozpoznany (web, rozszerzenie Chrome, wtyczka Office, mobile, ML, inny)
- [x] Każde wymaganie to historyjka z priorytetem i kryteriami Given/When/Then
- [x] Kroki przebiegu kart są zmapowane na ekrany designu, a brakujące stany ekranu mają odpowiedź albo założenie (brak designu: każda karta ma „brak designu” i ekran istniejący; stany ekranu z tekstami albo założeniem)
- [x] Stack ma rekomendację, alternatywę i uzasadnienie

## Checklisty jakości

- [x] Tryb procesu jest zapisany w `konfiguracja.md` z uzasadnieniem w jednym zdaniu (`tryb_procesu: M` w `konfiguracja.md`; uzasadnienie w jednym zdaniu w `specyfikacja.md`, sekcja „Tryb procesu”, bo `konfiguracja.md` nie ma pola na uzasadnienie)
- [x] Obszary ryzyka są ocenione; każdy na `tak` albo `do ustalenia` ma w specyfikacji „ADR w 04-plan” (ADR pisze sh-plan, nie intake)
- [x] Kroki ręczne właściciela są wypisane
- [x] Karty mają części „Dla właściciela” (prosty język, bez kodów i atrybutów) i „Dla wykonawcy”; numeracja W-01, W-02 …
- [x] Zbiorcza lista „Do potwierdzenia” w specyfikacji zbiera wiersze z kart; każdy jest w „Decyzjach do rejestru” PR
- [x] Hosting jest zapisany w `konfiguracja.md`

## Checkpoint

- [ ] Review etapu dało PASS (zaznacza reviewer, nie autor)
- [ ] Właściciel zaakceptował specyfikację

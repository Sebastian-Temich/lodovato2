---
projekt: lodovato
tryb: M
etap_opis: "Realizacja, kamień M1 Szkielet i uruchomienie lokalne"
postep_etapy: "3/5"
postep_zadania: "3/11"
czeka_na_ciebie: 0
eskalacje: 0
nastepny_krok: "Dokończenie #8, #9"
ostatnia_synchronizacja: 2026-12-04T10:43:57Z
---

# lodovato

<!-- Plik generuje scripts/sync-status.sh przy każdej zmianie stanu. Nie edytuj go ręcznie. -->

## Gdzie jesteśmy

- **Etap:** Realizacja, kamień M1 Szkielet i uruchomienie lokalne
- **Postęp:** Etapy 3/5 · Zadania 3/11
- **Co się dzieje:** #8 Baza testowa: seed syntetyczny i logowanie każdej roli (F-01) (worker, od 0 min); #9 Weryfikacja kodu: lint, typy, zależności, znane błędy i wątki z rozmów (worker, od 0 min)
- **Następny krok:** Dokończenie #8, #9
- **Szacowany czas:** ok. 1 h 15 min pracy agentów (8 zadań, średnio 25 min na zadanie, 3 równolegle; orientacyjnie)

## Czeka na Ciebie

Nic. Agenci pracują sami.

## Zadania

### W realizacji (2)

| Zadanie | Kamień | Kto | Iteracja | PR | CI | Od |
|---|---|---|---|---|---|---|
| #8 Baza testowa: seed syntetyczny i logowanie każdej roli (F-01) | M1 Szkielet i uruchomienie lokalne | worker | 1 | - | - | 0 min |
| #9 Weryfikacja kodu: lint, typy, zależności, znane błędy i wątki z rozmów | M3 Testy funkcjonalne, weryfikacja kodu i raport | worker | 0 | - | - | 0 min |

### Zaplanowane (6)

| Zadanie | Kamień | Czeka na |
|---|---|---|
| #10 Testy bazy: macierz RLS, RPC i triggery (pgTAP) | M2 Testy bezpieczeństwa | #8 |
| #11 Testy integracyjne: rejestracja, wywołania anon i edge functions | M2 Testy bezpieczeństwa | #8 |
| #12 E2E panelu admina (F-02..F-13) | M3 Testy funkcjonalne, weryfikacja kodu i raport | #8 |
| #13 E2E produkcji, magazynu i logistyki (F-14..F-19) | M3 Testy funkcjonalne, weryfikacja kodu i raport | #8 |
| #14 E2E punktu sprzedaży i klienta B2B (F-20..F-26) | M3 Testy funkcjonalne, weryfikacja kodu i raport | #8 |
| #15 Raport z testów M1 i dokumentacja wydania | M3 Testy funkcjonalne, weryfikacja kodu i raport | #8, #9, #10, #11, #12, #13, #14 |

### Zrobione w bieżącym zleceniu (3)

| Zadanie | Kamień | PR |
|---|---|---|
| #7 Szkielet: pnpm, lokalny Supabase, CI i Playwright | M1 Szkielet i uruchomienie lokalne | #18 |
| #16 Oznacz publiczny klucz anon w historii jako znany (.gitleaksignore) | - | #17 |
| #5 Usuń .env z repo przed upublicznieniem | - | #4 |

## Eskalacje i pytania

Otwartych brak.

Zamknięte (1): [E-001](07-realizacja/escalations/E-001.md).

## Dokumenty

- [Raport analizy](00-analiza/raport.md)
- [Lista startowa](00-intake/lista-startowa.md)
- [Plan](04-plan/plan.md)
- [Decyzje](decyzje.md)
- [Historia](historia.md): punkt przekazania, dziennik etapów, wszystkie zadania

## Zasady projektu

- Projekt z Lovable: nie publikujemy w Lovable bez Twojej decyzji (wpis w decyzjach). Synchronizacja Lovable z GitHubem zostaje włączona.

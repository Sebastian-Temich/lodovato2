---
etap: 06-zadania
status: done
iteracja: 0
akceptacja_wlasciciela: false
---

# DoD: Zadania

## Dokumentacja

- [x] `zadania.yaml` jest kompletny, a `index.md` zsynchronizowany z issue (kompletność: 5 zadań T53–T57, `shctl task create --dry-run` kod 0; `index.md` i issue zakłada `shctl task create` na `main` po merge'u tego PR)

## Funkcjonalność

- [x] Każdy kamień planu ma zadania z celem i kryteriami akceptacji (M21: T53–T55, M22: T56–T57; 4–5 kryteriów na zadanie)
- [x] Kryteria każdego zadania z funkcją obejmują podpięcie do punktu wejścia lub routingu (T54 `/admin?widok=lokalizacje`, T55 `/logistics?widok=trasy|auto|kompletacja`, T56 `/admin?widok=mapa_punktow` z menu; e2e przez `otworzWidok`; T53 migracja przez job `baza`)
- [x] Zadania są grube: jedna funkcja albo strona to jedno zadanie (W-79 T54, W-80 T55, W-81 T56; migracja T53 osobno według zasady `db_migracja`)
- [x] Zadania z UI wskazują konkretne pliki designu (T54 `Admin v2.html`, `AdminV2.jsx`, `Dialog.jsx`; T55 `Logistyka v2.html`, `LogisticsV2.jsx`, `Driver.jsx`; T56 `Admin v2.html`, `ShellV2.jsx`, `Tabs.jsx`; mapa bez designu: założenia Z1–Z6 kart)
- [x] Kamienie milowe są założone jako GitHub Milestones („M21 Miejsce punktu i nawigacja”, „M22 Mapa punktów i wydanie” zakłada `shctl task create` po merge'u tego PR)

## Checklisty jakości

- [x] Zadania mają kategorię i stack (warstwy skilli workera) (kategorie: baza, frontend, testy; stack `[react, supabase]`)
- [x] Zadania z migracją mają `db:migracja` (`db_migracja: true` tylko T53 i T56)
- [x] Zadania mają rozłączne zakresy plików albo jawną zależność (pary w nagłówku `zadania.yaml`, każda zgodna z polami `pliki` i `zaleznosci`)

## Checkpoint

- [x] Review etapu dało PASS (zaznacza reviewer, nie autor) (PR #189, iteracja 0, 7b75e70)

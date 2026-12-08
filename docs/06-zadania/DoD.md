---
etap: 06-zadania
status: done
iteracja: 2
akceptacja_wlasciciela: false
---

# DoD: Zadania

## Dokumentacja

- [x] `zadania.yaml` jest kompletny, a `index.md` zsynchronizowany z issue (po shctl task create przez orkiestratora; `zadania.yaml` kompletny: T30–T41 w M15–M17, dry-run kod 0)

## Funkcjonalność

- [x] Każdy kamień planu ma zadania z celem i kryteriami akceptacji (M15: T30 6 kryteriów, T31 5, T32 6; M16: T33 5, T34 5, T35 5; M17: T36 4, T37 5, T38 5, T39 5, T40 5, T41 6; kryteria W-61/K1..K12, W-62/K1..K6, W-63/K1..K5, W-64/K1..K3, W-65/K1..K4, W-66/K1..K4, W-67/K1..K4, W-68/K1..K4, W-69/K1..K10, W-70/K1..K5 i scenariusze O-1..O-10)
- [x] Kryteria każdego zadania z funkcją obejmują podpięcie do punktu wejścia lub routingu (e2e od logowania i trasy panelu `/admin`, `/warehouse`, `/logistics`, `/production`, `/pos`, `/b2b` przez `otworzWidok`; T35 od `/admin` → „Uprawnienia” i linku `?widok=straty`; T30 i T34 przez RPC i job `baza`; T31 od ekranów z numerem; T32 przez pomocniki e2e i rejestr)
- [x] Zadania są grube: jedna funkcja albo strona to jedno zadanie (dwanaście zadań z „Zarysu zadań” planu: dwie migracje osobno z `db_migracja`, numer na ekranach, fundament, sześć paneli, ekran matrycy z egzekwowaniem, dokumentacja wydania)
- [x] Zadania z UI wskazują konkretne pliki designu (`docs/00-intake/zrodla/design-v2/ui_kits/craftos/*v2.html`, `*V2.jsx` z nazwami komponentów, `MobileShell.jsx`, `ShellV2.jsx`, `tokens/*.css`, `fonts/*.woff2`; ekran matrycy bez designu: komponenty v2 według W-69 Z9; szczegół dostawy kierowcy bez designu: numer pod nazwą klienta, W-61 Z9)
- [x] Kamienie milowe są założone jako GitHub Milestones (po shctl task create przez orkiestratora; zadania wskazują „M15 Dane i fundament”, „M16 Administrator i uprawnienia”, „M17 Panele ról”)

## Checklisty jakości

- [x] Zadania mają kategorię i stack (warstwy skilli workera) (T30 `baza`, T34 i T35 `bezpieczenstwo`, T31–T33 i T36–T40 `frontend`, T41 `testy`; wszystkie `[react, supabase]`)
- [x] Zadania z migracją mają `db:migracja` (`db_migracja: true` w T30 i T34, pozostałe `false`)
- [x] Zadania mają rozłączne zakresy plików albo jawną zależność (pliki = „Zakres autoryzacji” planu; pary wspólnych plików w komentarzu nagłówka `zadania.yaml`, każda rozwiązana zależnością: T30 → T34, T32 → T34, T31 → T33, T37, T40, T32 → T36, T38, T39, T40, T33 → T35; rejestr, hook, układy i pomocniki e2e mają jednego właściciela T32)

## Checkpoint

- [x] Review etapu dało PASS (zaznacza reviewer, nie autor): PR #114, iteracja 2, commit 0b455bf

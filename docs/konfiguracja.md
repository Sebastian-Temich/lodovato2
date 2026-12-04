---
wersja_procesu: 2
etap_wdrozenia: A
tryb_procesu: M
odbior_S: reczny
pochodzenie: adopt
blok_portow: "55521-55529"
adopt:
  repo: Sebastian-Temich/lodovato2
  widocznosc: private
  data: 2026-12-03
  analiza_od: "2026-12-03T21:17Z"
  analiza_do: "2026-12-03T23:17Z"
  limit_analizy_min: 120
  lovable: true
  supabase: true
  produkcja: brak dostępu agentów
---

# Konfiguracja projektu

Projekt przejęty przez `shctl adopt` (`sh-system/docs/proces.md`, „Projekty przejęte”). Pełną
konfigurację z szablonu dostaje adaptacja po akceptacji analizy (`shctl adopt adaptacja`).

| Pole | Znaczenie |
|---|---|
| `pochodzenie` | `adopt`: projekt przejęty, etapy zaczynają się od `00-analiza` |
| `adopt.repo` | Repo przejęte; widoczność zmienia tylko `shctl adopt upublicznij` po decyzji właściciela |
| `adopt.analiza_od`, `adopt.analiza_do` | Okno analizy (UTC); `limit_analizy_min` z `/Users/Shared/sh/konfiguracja.md` albo `--limit-analizy` |
| `adopt.lovable`, `adopt.supabase` | Wynik `scripts/adopt/wykryj.sh` przy przejęciu |
| `adopt.produkcja` | Agenci nie mają dostępu do produkcji ani chmury Supabase |

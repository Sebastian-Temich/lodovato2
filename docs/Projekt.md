---
projekt: lodovato
tryb: M
cykl: "M13-n12-id-design-uprawnienia"
etap_opis: "Realizacja, kamień M16 Administrator i uprawnienia"
postep_etapy: "4/6"
postep_zadania: "5/12"
czeka_na_ciebie: 0
eskalacje: 0
nastepny_krok: "Dokończenie #120, #121, #122, potem #123, #124"
ostatnia_synchronizacja: 2026-12-09T08:37:03Z
---

# lodovato

<!-- Plik generuje scripts/sync-status.sh przy każdej zmianie stanu. Nie edytuj go ręcznie. -->

## Gdzie jesteśmy

- **Etap:** Realizacja, kamień M16 Administrator i uprawnienia
- **Cykl:** M13-n12-id-design-uprawnienia (od 2026-12-08); wcześniejsze: [M1](cykle/M1/cykl.md), [M2-n1-funkcje-bez-autoryzacji](cykle/M2-n1-funkcje-bez-autoryzacji/cykl.md), [M3-n2-dane-dla-kont-bez-roli](cykle/M3-n2-dane-dla-kont-bez-roli/cykl.md), [M4-n3-polityki-zapisu](cykle/M4-n3-polityki-zapisu/cykl.md), [M5-n4-rpc-i-granty](cykle/M5-n4-rpc-i-granty/cykl.md), [M6-n5-logistyka-b2b](cykle/M6-n5-logistyka-b2b/cykl.md), [M7-n6-dostawy](cykle/M7-n6-dostawy/cykl.md), [M8-n7-operacje-wieloetapowe](cykle/M8-n7-operacje-wieloetapowe/cykl.md), [M9-n8-data-lokalna](cykle/M9-n8-data-lokalna/cykl.md), [M10-n9-inwentaryzacja-punktu](cykle/M10-n9-inwentaryzacja-punktu/cykl.md), [M11-n10-interfejs-admin-magazyn-b2b](cykle/M11-n10-interfejs-admin-magazyn-b2b/cykl.md), [M12-n11-zaleznosci-i-lint](cykle/M12-n11-zaleznosci-i-lint/cykl.md)
- **Postęp:** Etapy 4/6 · Zadania 5/12 w bieżącym zleceniu (łącznie 43)
- **Co się dzieje:** #120 Panel Produkcji w designie v2 (worker, od 24 min); #121 Punkt sprzedaży w designie v2 (układ dotykowy) (worker, od 31 min); #122 Panel Administratora i Prezesa w designie v2 (menu w grupach, Pulpit „Wymaga uwagi”) (worker, od 12 min)
- **Następny krok:** Dokończenie #120, #121, #122, potem #123, #124
- **Szacowany czas:** ok. 6 h 30 min pracy agentów (7 zadań, średnio 2 h 10 min na zadanie, 3 równolegle; orientacyjnie)

## Czeka na Ciebie

Nic. Agenci pracują sami.

## Zadania

### W realizacji (3)

| Zadanie | Kamień | Kto | Iteracja | PR | CI | Od |
|---|---|---|---|---|---|---|
| #120 Panel Produkcji w designie v2 | M17 Panele ról | worker | 1 | #133 | pending | 24 min |
| #121 Punkt sprzedaży w designie v2 (układ dotykowy) | M17 Panele ról | worker | 1 | #132 | pending | 31 min |
| #122 Panel Administratora i Prezesa w designie v2 (menu w grupach, Pulpit „Wymaga uwagi”) | M16 Administrator i uprawnienia | worker | 1 | - | - | 12 min |

### Gotowe do startu (2)

| Zadanie | Kamień | Zależności |
|---|---|---|
| #123 Panel Logistyki i Kierowcy w designie v2 | M17 Panele ról | #116 ✓, #117 ✓ |
| #124 Panel Klienta B2B w designie v2 (układ dotykowy) | M17 Panele ról | #116 ✓, #117 ✓ |

### Zaplanowane (2)

| Zadanie | Kamień | Czeka na |
|---|---|---|
| #125 Ekran Uprawnienia i egzekwowanie matrycy w menu, trasach i po logowaniu | M16 Administrator i uprawnienia | #122 |
| #126 Dokumentacja wydania N12 i sprawdzenie granic całego zlecenia | M17 Panele ról | #120, #121, #122, #123, #124, #125 |

### Zrobione w bieżącym zleceniu (5)

| Zadanie | Kamień | PR |
|---|---|---|
| #117 Numer zamówienia B2B na ekranach klienta, administratora, logistyki i kierowcy | M15 Dane i fundament | #129 |
| #118 Migracja matrycy uprawnień do widoków (tabele, historia, funkcje zapisu i wersji) | M16 Administrator i uprawnienia | #131 |
| #119 Panel Magazynu w designie v2 | M17 Panele ról | #130 |
| #116 Fundament v2: czcionka, tokeny, rejestr widoków, hook roli, układy i nawigacja e2e | M15 Dane i fundament | #128 |
| #115 Migracja numeru zamówienia B2B (kolumna, trigger, numery wsteczne) | M15 Dane i fundament | #127 |

Wcześniejsze zlecenia (31 zadań): [Historia](historia.md).

## Eskalacje i pytania

Otwartych brak.

Zamknięte (5): [E-001](07-realizacja/escalations/E-001.md), [E-002](07-realizacja/escalations/E-002.md), [E-003](07-realizacja/escalations/E-003.md), [E-004](07-realizacja/escalations/E-004.md), [E-005](07-realizacja/escalations/E-005.md).

## Dokumenty

- [Raport analizy](00-analiza/raport.md)
- [Specyfikacja](00-intake/specyfikacja.md)
- [Lista startowa](00-intake/lista-startowa.md)
- [Plan](04-plan/plan.md)
- [Decyzje](decyzje.md)
- Karty funkcji: [W-61](00-intake/funkcje/W-61.md), [W-62](00-intake/funkcje/W-62.md), [W-63](00-intake/funkcje/W-63.md), [W-64](00-intake/funkcje/W-64.md), [W-65](00-intake/funkcje/W-65.md), [W-66](00-intake/funkcje/W-66.md), [W-67](00-intake/funkcje/W-67.md), [W-68](00-intake/funkcje/W-68.md), [W-69](00-intake/funkcje/W-69.md)
- Poprzednie cykle: [M1](cykle/M1/cykl.md), [M2-n1-funkcje-bez-autoryzacji](cykle/M2-n1-funkcje-bez-autoryzacji/cykl.md), [M3-n2-dane-dla-kont-bez-roli](cykle/M3-n2-dane-dla-kont-bez-roli/cykl.md), [M4-n3-polityki-zapisu](cykle/M4-n3-polityki-zapisu/cykl.md), [M5-n4-rpc-i-granty](cykle/M5-n4-rpc-i-granty/cykl.md), [M6-n5-logistyka-b2b](cykle/M6-n5-logistyka-b2b/cykl.md), [M7-n6-dostawy](cykle/M7-n6-dostawy/cykl.md), [M8-n7-operacje-wieloetapowe](cykle/M8-n7-operacje-wieloetapowe/cykl.md), [M9-n8-data-lokalna](cykle/M9-n8-data-lokalna/cykl.md), [M10-n9-inwentaryzacja-punktu](cykle/M10-n9-inwentaryzacja-punktu/cykl.md), [M11-n10-interfejs-admin-magazyn-b2b](cykle/M11-n10-interfejs-admin-magazyn-b2b/cykl.md), [M12-n11-zaleznosci-i-lint](cykle/M12-n11-zaleznosci-i-lint/cykl.md)
- [Historia](historia.md): punkt przekazania, dziennik etapów, wszystkie zadania

## Zasady projektu

- Projekt z Lovable: nie publikujemy w Lovable bez Twojej decyzji (wpis w decyzjach). Synchronizacja Lovable z GitHubem zostaje włączona.

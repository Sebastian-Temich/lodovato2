---
projekt: lodovato
tryb: M
cykl: "M14-porzadki-e2e"
etap_opis: "Realizacja, kamień M18 Błędy i uprawnienia"
postep_etapy: "4/6"
postep_zadania: "4/11"
czeka_na_ciebie: 1
eskalacje: 1
nastepny_krok: "Twoja odpowiedź: E-009 (#146, pytanie): W-75 B9: brak treści komunikatu o zastąpieniu zapotrzebowania"
ostatnia_synchronizacja: 2026-12-09T15:58:37Z
---

# lodovato

<!-- Plik generuje scripts/sync-status.sh przy każdej zmianie stanu. Nie edytuj go ręcznie. -->

## Gdzie jesteśmy

- **Etap:** Realizacja, kamień M18 Błędy i uprawnienia
- **Cykl:** M14-porzadki-e2e (od 2026-12-09); wcześniejsze: [M1](cykle/M1/cykl.md), [M2-n1-funkcje-bez-autoryzacji](cykle/M2-n1-funkcje-bez-autoryzacji/cykl.md), [M3-n2-dane-dla-kont-bez-roli](cykle/M3-n2-dane-dla-kont-bez-roli/cykl.md), [M4-n3-polityki-zapisu](cykle/M4-n3-polityki-zapisu/cykl.md), [M5-n4-rpc-i-granty](cykle/M5-n4-rpc-i-granty/cykl.md), [M6-n5-logistyka-b2b](cykle/M6-n5-logistyka-b2b/cykl.md), [M7-n6-dostawy](cykle/M7-n6-dostawy/cykl.md), [M8-n7-operacje-wieloetapowe](cykle/M8-n7-operacje-wieloetapowe/cykl.md), [M9-n8-data-lokalna](cykle/M9-n8-data-lokalna/cykl.md), [M10-n9-inwentaryzacja-punktu](cykle/M10-n9-inwentaryzacja-punktu/cykl.md), [M11-n10-interfejs-admin-magazyn-b2b](cykle/M11-n10-interfejs-admin-magazyn-b2b/cykl.md), [M12-n11-zaleznosci-i-lint](cykle/M12-n11-zaleznosci-i-lint/cykl.md), [M13-n12-id-design-uprawnienia](cykle/M13-n12-id-design-uprawnienia/cykl.md)
- **Postęp:** Etapy 4/6 · Zadania 4/11 w bieżącym zleceniu (łącznie 54)
- **Co się dzieje:** #146 Drobne błędy produkcji, punktu, menu i wyszukiwania smaku (B5, B6, B7, B9, B10) (worker, od 24 min); #147 Archiwizacja tras na ekranie przez RPC z kontrolą błędu (worker, od 21 min); #150 Porządki bazy i repo (contract funkcji inwentaryzacji, polityki profiles, indeksy, konfiguracja) (worker, od 0 min)
- **Następny krok:** Twoja odpowiedź: E-009 (#146, pytanie): W-75 B9: brak treści komunikatu o zastąpieniu zapotrzebowania
- **Szacowany czas:** ok. 5 h 36 min pracy agentów (7 zadań, średnio 1 h 52 min na zadanie, 3 równolegle; orientacyjnie)

## Czeka na Ciebie

1. E-009 (#146, pytanie): W-75 B9: brak treści komunikatu o zastąpieniu zapotrzebowania (czeka 22 min)  
   Wpisz orkiestratorowi: `E-009: A (proponowana): (1) idempotent: 'Ta inwentaryzacja była już zapisana — dzisiejsze zapotrzebowanie bez zmian.'`  
   A (proponowana): (1) idempotent: 'Ta inwentaryzacja była już zapisana — dzisiejsze zapotrzebowanie bez zmian.';  (2) druga inwentaryzacja z brakami: 'Wykryto N braków — poprzednie dzisiejsze zapotrzebowanie zastąpione nowym i wysłane do logistyki.', bez braków: 'Brak braków — poprzednie dzisiejsze zapotrzebowanie anulowane.' (sprawdzenie dzisiejszych zapotrzebowań w aplikacji przed zapisem); B: tylko przypadek (2) z tekstem 'Poprzednie dzisiejsze zapotrzebowanie zostało zastąpione nowym.' dopisanym do obecnego komunikatu

## Zadania

### W realizacji (3)

| Zadanie | Kamień | Kto | Iteracja | PR | CI | Od |
|---|---|---|---|---|---|---|
| #146 Drobne błędy produkcji, punktu, menu i wyszukiwania smaku (B5, B6, B7, B9, B10) | M18 Błędy i uprawnienia | worker | 1 | #158 | fail | 24 min |
| #147 Archiwizacja tras na ekranie przez RPC z kontrolą błędu | M18 Błędy i uprawnienia | worker | 1 | #159 | pass | 21 min |
| #150 Porządki bazy i repo (contract funkcji inwentaryzacji, polityki profiles, indeksy, konfiguracja) | M20 Test łańcucha, porządki i wydanie | worker | 0 | - | - | 0 min |

### Zaplanowane (4)

| Zadanie | Kamień | Czeka na |
|---|---|---|
| #149 Odświeżanie na żywo we wszystkich panelach | M19 Zmiany na żywo | #146 |
| #151 Test całego łańcucha z 7 panelami i naprawa wykrytych błędów | M20 Test łańcucha, porządki i wydanie | #147, #149 |
| #152 Porządki techniczne kodu i testów (typy testów, próg lint, dostępność, martwy kod, e2e) | M20 Test łańcucha, porządki i wydanie | #151 |
| #153 Dokumentacja wydania N13 | M20 Test łańcucha, porządki i wydanie | #146, #147, #149, #150, #151, #152 |

### Zrobione w bieżącym zleceniu (4)

| Zadanie | Kamień | PR |
|---|---|---|
| #148 Migracja publikacji realtime dla tabel łańcucha z pgTAP | M19 Zmiany na żywo | #157 |
| #145 Pojemność punktu i drobne błędy panelu administratora i klienta B2B (B1–B4, B8, B11, B12) | M18 Błędy i uprawnienia | #155 |
| #144 Kolumna „W trasie” w Kompletacji logistyki | M18 Błędy i uprawnienia | #154 |
| #143 Migracja uprawnień N13 (archiwizacja przez RPC, kierownik punktu, magazyn) z pgTAP | M18 Błędy i uprawnienia | #156 |

Wcześniejsze zlecenia (43 zadań): [Historia](historia.md).

## Eskalacje i pytania

| Nr | Rodzaj | Dotyczy | Powód |
|---|---|---|---|
| E-009 | pytanie | #146 | W-75 B9: brak treści komunikatu o zastąpieniu zapotrzebowania |

Zamknięte (8): [E-001](07-realizacja/escalations/E-001.md), [E-002](07-realizacja/escalations/E-002.md), [E-003](07-realizacja/escalations/E-003.md), [E-004](07-realizacja/escalations/E-004.md), [E-005](07-realizacja/escalations/E-005.md), [E-006](07-realizacja/escalations/E-006.md), [E-007](07-realizacja/escalations/E-007.md), [E-008](07-realizacja/escalations/E-008.md).

## Dokumenty

- [Raport analizy](00-analiza/raport.md)
- [Specyfikacja](00-intake/specyfikacja.md)
- [Lista startowa](00-intake/lista-startowa.md)
- [Plan](04-plan/plan.md)
- [Decyzje](decyzje.md)
- Karty funkcji: [W-71](00-intake/funkcje/W-71.md), [W-72](00-intake/funkcje/W-72.md), [W-73](00-intake/funkcje/W-73.md), [W-74](00-intake/funkcje/W-74.md), [W-75](00-intake/funkcje/W-75.md), [W-78](00-intake/funkcje/W-78.md)
- Poprzednie cykle: [M1](cykle/M1/cykl.md), [M2-n1-funkcje-bez-autoryzacji](cykle/M2-n1-funkcje-bez-autoryzacji/cykl.md), [M3-n2-dane-dla-kont-bez-roli](cykle/M3-n2-dane-dla-kont-bez-roli/cykl.md), [M4-n3-polityki-zapisu](cykle/M4-n3-polityki-zapisu/cykl.md), [M5-n4-rpc-i-granty](cykle/M5-n4-rpc-i-granty/cykl.md), [M6-n5-logistyka-b2b](cykle/M6-n5-logistyka-b2b/cykl.md), [M7-n6-dostawy](cykle/M7-n6-dostawy/cykl.md), [M8-n7-operacje-wieloetapowe](cykle/M8-n7-operacje-wieloetapowe/cykl.md), [M9-n8-data-lokalna](cykle/M9-n8-data-lokalna/cykl.md), [M10-n9-inwentaryzacja-punktu](cykle/M10-n9-inwentaryzacja-punktu/cykl.md), [M11-n10-interfejs-admin-magazyn-b2b](cykle/M11-n10-interfejs-admin-magazyn-b2b/cykl.md), [M12-n11-zaleznosci-i-lint](cykle/M12-n11-zaleznosci-i-lint/cykl.md), [M13-n12-id-design-uprawnienia](cykle/M13-n12-id-design-uprawnienia/cykl.md)
- [Historia](historia.md): punkt przekazania, dziennik etapów, wszystkie zadania

## Zasady projektu

- Projekt z Lovable: nie publikujemy w Lovable bez Twojej decyzji (wpis w decyzjach). Synchronizacja Lovable z GitHubem zostaje włączona.

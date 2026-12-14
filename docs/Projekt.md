---
projekt: lodovato
tryb: M
cykl: "M15-n14-mapa"
etap_opis: "Realizacja, kamień M21 Miejsce punktu i nawigacja"
postep_etapy: "4/6"
postep_zadania: "1/5"
czeka_na_ciebie: 0
eskalacje: 0
nastepny_krok: "Dokończenie #191"
ostatnia_synchronizacja: 2026-12-14T23:52:23Z
---

# lodovato

<!-- Plik generuje scripts/sync-status.sh przy każdej zmianie stanu. Nie edytuj go ręcznie. -->

## Gdzie jesteśmy

- **Etap:** Realizacja, kamień M21 Miejsce punktu i nawigacja
- **Cykl:** M15-n14-mapa (od 2026-12-14); wcześniejsze: [M1](cykle/M1/cykl.md), [M2-n1-funkcje-bez-autoryzacji](cykle/M2-n1-funkcje-bez-autoryzacji/cykl.md), [M3-n2-dane-dla-kont-bez-roli](cykle/M3-n2-dane-dla-kont-bez-roli/cykl.md), [M4-n3-polityki-zapisu](cykle/M4-n3-polityki-zapisu/cykl.md), [M5-n4-rpc-i-granty](cykle/M5-n4-rpc-i-granty/cykl.md), [M6-n5-logistyka-b2b](cykle/M6-n5-logistyka-b2b/cykl.md), [M7-n6-dostawy](cykle/M7-n6-dostawy/cykl.md), [M8-n7-operacje-wieloetapowe](cykle/M8-n7-operacje-wieloetapowe/cykl.md), [M9-n8-data-lokalna](cykle/M9-n8-data-lokalna/cykl.md), [M10-n9-inwentaryzacja-punktu](cykle/M10-n9-inwentaryzacja-punktu/cykl.md), [M11-n10-interfejs-admin-magazyn-b2b](cykle/M11-n10-interfejs-admin-magazyn-b2b/cykl.md), [M12-n11-zaleznosci-i-lint](cykle/M12-n11-zaleznosci-i-lint/cykl.md), [M13-n12-id-design-uprawnienia](cykle/M13-n12-id-design-uprawnienia/cykl.md), [M14-porzadki-e2e](cykle/M14-porzadki-e2e/cykl.md)
- **Postęp:** Etapy 4/6 · Zadania 1/5 w bieżącym zleceniu (łącznie 69)
- **Co się dzieje:** #191 Wybór miejsca punktu na mapie w oknach lokalizacji i wspólny moduł mapy (worker, iteracja 2, od 35 min)
- **Następny krok:** Dokończenie #191
- **Szacowany czas:** ok. 3 h 34 min pracy agentów (4 zadań, średnio 1 h 47 min na zadanie, 3 równolegle; orientacyjnie)

## Czeka na Ciebie

Nic. Agenci pracują sami.

## Zadania

### W realizacji (1)

| Zadanie | Kamień | Kto | Iteracja | PR | CI | Od |
|---|---|---|---|---|---|---|
| #191 Wybór miejsca punktu na mapie w oknach lokalizacji i wspólny moduł mapy | M21 Miejsce punktu i nawigacja | worker | 2 | #196 | pass | 35 min |

### Zaplanowane (3)

| Zadanie | Kamień | Czeka na |
|---|---|---|
| #192 Mapa trasy kierowcy, „Nawiguj”, mapa auta i mapka zlecenia w logistyce | M21 Miejsce punktu i nawigacja | #191 |
| #193 Widok „Mapa punktów” w panelu administracji z wierszem matrycy widoków | M22 Mapa punktów i wydanie | #191, #192 |
| #194 Dokumentacja wydania N14 | M22 Mapa punktów i wydanie | #191, #192, #193 |

### Zrobione w bieżącym zleceniu (1)

| Zadanie | Kamień | PR |
|---|---|---|
| #190 Migracja współrzędnych lokalizacji (pos_locations.lat/lng) z pgTAP | M21 Miejsce punktu i nawigacja | #195 |

Wcześniejsze zlecenia (64 zadań): [Historia](historia.md).

## Eskalacje i pytania

Otwartych brak.

Zamknięte (9): [E-001](07-realizacja/escalations/E-001.md), [E-002](07-realizacja/escalations/E-002.md), [E-003](07-realizacja/escalations/E-003.md), [E-004](07-realizacja/escalations/E-004.md), [E-005](07-realizacja/escalations/E-005.md), [E-006](07-realizacja/escalations/E-006.md), [E-007](07-realizacja/escalations/E-007.md), [E-008](07-realizacja/escalations/E-008.md), [E-009](07-realizacja/escalations/E-009.md).

## Dokumenty

- [Raport analizy](00-analiza/raport.md)
- [Specyfikacja](00-intake/specyfikacja.md)
- [Lista startowa](00-intake/lista-startowa.md)
- [Plan](04-plan/plan.md)
- [Decyzje](decyzje.md)
- Karty funkcji: [W-79](00-intake/funkcje/W-79.md), [W-80](00-intake/funkcje/W-80.md), [W-81](00-intake/funkcje/W-81.md)
- Poprzednie cykle: [M1](cykle/M1/cykl.md), [M2-n1-funkcje-bez-autoryzacji](cykle/M2-n1-funkcje-bez-autoryzacji/cykl.md), [M3-n2-dane-dla-kont-bez-roli](cykle/M3-n2-dane-dla-kont-bez-roli/cykl.md), [M4-n3-polityki-zapisu](cykle/M4-n3-polityki-zapisu/cykl.md), [M5-n4-rpc-i-granty](cykle/M5-n4-rpc-i-granty/cykl.md), [M6-n5-logistyka-b2b](cykle/M6-n5-logistyka-b2b/cykl.md), [M7-n6-dostawy](cykle/M7-n6-dostawy/cykl.md), [M8-n7-operacje-wieloetapowe](cykle/M8-n7-operacje-wieloetapowe/cykl.md), [M9-n8-data-lokalna](cykle/M9-n8-data-lokalna/cykl.md), [M10-n9-inwentaryzacja-punktu](cykle/M10-n9-inwentaryzacja-punktu/cykl.md), [M11-n10-interfejs-admin-magazyn-b2b](cykle/M11-n10-interfejs-admin-magazyn-b2b/cykl.md), [M12-n11-zaleznosci-i-lint](cykle/M12-n11-zaleznosci-i-lint/cykl.md), [M13-n12-id-design-uprawnienia](cykle/M13-n12-id-design-uprawnienia/cykl.md), [M14-porzadki-e2e](cykle/M14-porzadki-e2e/cykl.md)
- [Historia](historia.md): punkt przekazania, dziennik etapów, wszystkie zadania

## Zasady projektu

- Projekt z Lovable: nie publikujemy w Lovable bez Twojej decyzji (wpis w decyzjach). Synchronizacja Lovable z GitHubem zostaje włączona.

---
projekt: lodovato
tryb: M
cykl: "M17-n16-dostawy-logistyka"
etap_opis: "Realizacja, kamień M25 Dostawa B2B i przyciski"
postep_etapy: "4/6"
postep_zadania: "0/7"
czeka_na_ciebie: 0
eskalacje: 0
nastepny_krok: "Dokończenie #220, #221"
ostatnia_synchronizacja: 2026-12-18T13:21:55Z
---

# lodovato

<!-- Plik generuje scripts/sync-status.sh przy każdej zmianie stanu. Nie edytuj go ręcznie. -->

## Gdzie jesteśmy

- **Etap:** Realizacja, kamień M25 Dostawa B2B i przyciski
- **Cykl:** M17-n16-dostawy-logistyka (od 2026-12-17); wcześniejsze: [M1](cykle/M1/cykl.md), [M2-n1-funkcje-bez-autoryzacji](cykle/M2-n1-funkcje-bez-autoryzacji/cykl.md), [M3-n2-dane-dla-kont-bez-roli](cykle/M3-n2-dane-dla-kont-bez-roli/cykl.md), [M4-n3-polityki-zapisu](cykle/M4-n3-polityki-zapisu/cykl.md), [M5-n4-rpc-i-granty](cykle/M5-n4-rpc-i-granty/cykl.md), [M6-n5-logistyka-b2b](cykle/M6-n5-logistyka-b2b/cykl.md), [M7-n6-dostawy](cykle/M7-n6-dostawy/cykl.md), [M8-n7-operacje-wieloetapowe](cykle/M8-n7-operacje-wieloetapowe/cykl.md), [M9-n8-data-lokalna](cykle/M9-n8-data-lokalna/cykl.md), [M10-n9-inwentaryzacja-punktu](cykle/M10-n9-inwentaryzacja-punktu/cykl.md), [M11-n10-interfejs-admin-magazyn-b2b](cykle/M11-n10-interfejs-admin-magazyn-b2b/cykl.md), [M12-n11-zaleznosci-i-lint](cykle/M12-n11-zaleznosci-i-lint/cykl.md), [M13-n12-id-design-uprawnienia](cykle/M13-n12-id-design-uprawnienia/cykl.md), [M14-porzadki-e2e](cykle/M14-porzadki-e2e/cykl.md), [M15-n14-mapa](cykle/M15-n14-mapa/cykl.md), [M16-n15-dokumentacja](cykle/M16-n15-dokumentacja/cykl.md)
- **Postęp:** Etapy 4/6 · Zadania 0/7 w bieżącym zleceniu (łącznie 81)
- **Co się dzieje:** #220 Migracja dostawy przez odbiorcę: „Załaduj” z kierowcą, potwierdzenie odbiorcy, straże, naprawa zamówień (worker, iteracja 2, od 6 h 45 min); #221 Przyciski bez uciętego tekstu i nazwy produktów suchych na tablicy logistyki (review, od 6 h 45 min)
- **Następny krok:** Dokończenie #220, #221
- **Szacowany czas:** ok. 5 h 27 min pracy agentów (7 zadań, średnio 1 h 49 min na zadanie, 3 równolegle; orientacyjnie)

## Czeka na Ciebie

Nic. Agenci pracują sami.

## Zadania

### W realizacji (2)

| Zadanie | Kamień | Kto | Iteracja | PR | CI | Od |
|---|---|---|---|---|---|---|
| #220 Migracja dostawy przez odbiorcę: „Załaduj” z kierowcą, potwierdzenie odbiorcy, straże, naprawa zamówień | M25 Dostawa B2B i przyciski | worker | 2 | #227 | pending | 6 h 45 min |
| #221 Przyciski bez uciętego tekstu i nazwy produktów suchych na tablicy logistyki | M25 Dostawa B2B i przyciski | review | 1 | #226 | pending | 6 h 45 min |

### Zaplanowane (5)

| Zadanie | Kamień | Czeka na |
|---|---|---|
| #222 Ekrany dostawy: „Załaduj” z wyborem kierowcy, „Dostawy” odbiorcy z potwierdzeniem, przystanek bez podpisu | M25 Dostawa B2B i przyciski | #220, #221 |
| #223 Kierowca z uprawnieniami logistyka: migracja polityk, straży i funkcji oraz matryca | M26 Wspólny panel logistyki i kolumna Dostarczone | #220 |
| #224 Kolumna „Dostarczone” i znacznik czekania na potwierdzenie na tablicy logistyki | M26 Wspólny panel logistyki i kolumna Dostarczone | #221, #222, #230 |
| #225 Instrukcje ról, zrzuty i dokumentacja wydania N16 | M26 Wspólny panel logistyki i kolumna Dostarczone | #220, #221, #222, #223, #224, #230 |
| #230 „Trasy” wszystkich kierowców i kierowca z pełnym panelem logistyki na ekranie | M26 Wspólny panel logistyki i kolumna Dostarczone | #222, #223 |

### Zrobione w bieżącym zleceniu (0)

Jeszcze nic.

Wcześniejsze zlecenia (74 zadań): [Historia](historia.md).

## Eskalacje i pytania

Otwartych brak.

Zamknięte (9): [E-001](07-realizacja/escalations/E-001.md), [E-002](07-realizacja/escalations/E-002.md), [E-003](07-realizacja/escalations/E-003.md), [E-004](07-realizacja/escalations/E-004.md), [E-005](07-realizacja/escalations/E-005.md), [E-006](07-realizacja/escalations/E-006.md), [E-007](07-realizacja/escalations/E-007.md), [E-008](07-realizacja/escalations/E-008.md), [E-009](07-realizacja/escalations/E-009.md).

## Dokumenty

- [Raport analizy](00-analiza/raport.md)
- [Specyfikacja](00-intake/specyfikacja.md)
- [Lista startowa](00-intake/lista-startowa.md)
- [Plan](04-plan/plan.md)
- [Decyzje](decyzje.md)
- Karty funkcji: [W-85](00-intake/funkcje/W-85.md), [W-86](00-intake/funkcje/W-86.md), [W-87](00-intake/funkcje/W-87.md), [W-88](00-intake/funkcje/W-88.md)
- Poprzednie cykle: [M1](cykle/M1/cykl.md), [M2-n1-funkcje-bez-autoryzacji](cykle/M2-n1-funkcje-bez-autoryzacji/cykl.md), [M3-n2-dane-dla-kont-bez-roli](cykle/M3-n2-dane-dla-kont-bez-roli/cykl.md), [M4-n3-polityki-zapisu](cykle/M4-n3-polityki-zapisu/cykl.md), [M5-n4-rpc-i-granty](cykle/M5-n4-rpc-i-granty/cykl.md), [M6-n5-logistyka-b2b](cykle/M6-n5-logistyka-b2b/cykl.md), [M7-n6-dostawy](cykle/M7-n6-dostawy/cykl.md), [M8-n7-operacje-wieloetapowe](cykle/M8-n7-operacje-wieloetapowe/cykl.md), [M9-n8-data-lokalna](cykle/M9-n8-data-lokalna/cykl.md), [M10-n9-inwentaryzacja-punktu](cykle/M10-n9-inwentaryzacja-punktu/cykl.md), [M11-n10-interfejs-admin-magazyn-b2b](cykle/M11-n10-interfejs-admin-magazyn-b2b/cykl.md), [M12-n11-zaleznosci-i-lint](cykle/M12-n11-zaleznosci-i-lint/cykl.md), [M13-n12-id-design-uprawnienia](cykle/M13-n12-id-design-uprawnienia/cykl.md), [M14-porzadki-e2e](cykle/M14-porzadki-e2e/cykl.md), [M15-n14-mapa](cykle/M15-n14-mapa/cykl.md), [M16-n15-dokumentacja](cykle/M16-n15-dokumentacja/cykl.md)
- [Historia](historia.md): punkt przekazania, dziennik etapów, wszystkie zadania

## Zasady projektu

- Projekt z Lovable: nie publikujemy w Lovable bez Twojej decyzji (wpis w decyzjach). Synchronizacja Lovable z GitHubem zostaje włączona.

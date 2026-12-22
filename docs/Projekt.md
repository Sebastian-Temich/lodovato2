---
projekt: lodovato
tryb: M
cykl: "M19-n18-hasla-i-konta"
etap_opis: "Realizacja, kamień M28 Hasła i konta"
postep_etapy: "4/6"
postep_zadania: "2/5"
czeka_na_ciebie: 0
eskalacje: 0
nastepny_krok: "Dokończenie #262"
ostatnia_synchronizacja: 2026-12-22T07:01:56Z
---

# lodovato

<!-- Plik generuje scripts/sync-status.sh przy każdej zmianie stanu. Nie edytuj go ręcznie. -->

## Gdzie jesteśmy

- **Etap:** Realizacja, kamień M28 Hasła i konta
- **Cykl:** M19-n18-hasla-i-konta (od 2026-12-21); wcześniejsze: [M1](cykle/M1/cykl.md), [M2-n1-funkcje-bez-autoryzacji](cykle/M2-n1-funkcje-bez-autoryzacji/cykl.md), [M3-n2-dane-dla-kont-bez-roli](cykle/M3-n2-dane-dla-kont-bez-roli/cykl.md), [M4-n3-polityki-zapisu](cykle/M4-n3-polityki-zapisu/cykl.md), [M5-n4-rpc-i-granty](cykle/M5-n4-rpc-i-granty/cykl.md), [M6-n5-logistyka-b2b](cykle/M6-n5-logistyka-b2b/cykl.md), [M7-n6-dostawy](cykle/M7-n6-dostawy/cykl.md), [M8-n7-operacje-wieloetapowe](cykle/M8-n7-operacje-wieloetapowe/cykl.md), [M9-n8-data-lokalna](cykle/M9-n8-data-lokalna/cykl.md), [M10-n9-inwentaryzacja-punktu](cykle/M10-n9-inwentaryzacja-punktu/cykl.md), [M11-n10-interfejs-admin-magazyn-b2b](cykle/M11-n10-interfejs-admin-magazyn-b2b/cykl.md), [M12-n11-zaleznosci-i-lint](cykle/M12-n11-zaleznosci-i-lint/cykl.md), [M13-n12-id-design-uprawnienia](cykle/M13-n12-id-design-uprawnienia/cykl.md), [M14-porzadki-e2e](cykle/M14-porzadki-e2e/cykl.md), [M15-n14-mapa](cykle/M15-n14-mapa/cykl.md), [M16-n15-dokumentacja](cykle/M16-n15-dokumentacja/cykl.md), [M17-n16-dostawy-logistyka](cykle/M17-n16-dostawy-logistyka/cykl.md), [M18-n17-poprawki-przed-produkcja](cykle/M18-n17-poprawki-przed-produkcja/cykl.md)
- **Postęp:** Etapy 4/6 · Zadania 2/5 w bieżącym zleceniu (łącznie 92)
- **Co się dzieje:** #262 Logowanie bez rejestracji, „Ustaw własne hasło” i „Zapomniałeś hasła?” bez e-maila (worker, iteracja 2, od 55 min)
- **Następny krok:** Dokończenie #262
- **Szacowany czas:** ok. 1 h 55 min pracy agentów (3 zadań, średnio 1 h 55 min na zadanie, 3 równolegle; orientacyjnie)

## Czeka na Ciebie

Nic. Agenci pracują sami.

## Zadania

### W realizacji (1)

| Zadanie | Kamień | Kto | Iteracja | PR | CI | Od |
|---|---|---|---|---|---|---|
| #262 Logowanie bez rejestracji, „Ustaw własne hasło” i „Zapomniałeś hasła?” bez e-maila | M28 Hasła i konta | worker | 2 | #267 | pass | 55 min |

### Zaplanowane (2)

| Zadanie | Kamień | Czeka na |
|---|---|---|
| #263 „Zmień hasło” obok „Wyloguj” w każdym panelu | M28 Hasła i konta | #262 |
| #264 Instrukcje, zrzuty i dokumentacja wydania N18 | M28 Hasła i konta | #262, #263 |

### Zrobione w bieżącym zleceniu (2)

| Zadanie | Kamień | PR |
|---|---|---|
| #261 Konta i reset hasła przez administratora: Wygeneruj, zasada hasła, blokada edge functions | M28 Hasła i konta | #266 |
| #260 Hasło tymczasowe i blokada w bazie, rejestracja wyłączona | M28 Hasła i konta | #265 |

Wcześniejsze zlecenia (87 zadań): [Historia](historia.md).

## Eskalacje i pytania

Otwartych brak.

Zamknięte (9): [E-001](07-realizacja/escalations/E-001.md), [E-002](07-realizacja/escalations/E-002.md), [E-003](07-realizacja/escalations/E-003.md), [E-004](07-realizacja/escalations/E-004.md), [E-005](07-realizacja/escalations/E-005.md), [E-006](07-realizacja/escalations/E-006.md), [E-007](07-realizacja/escalations/E-007.md), [E-008](07-realizacja/escalations/E-008.md), [E-009](07-realizacja/escalations/E-009.md).

## Dokumenty

- [Raport analizy](00-analiza/raport.md)
- [Specyfikacja](00-intake/specyfikacja.md)
- [Lista startowa](00-intake/lista-startowa.md)
- [Plan](04-plan/plan.md)
- [Decyzje](decyzje.md)
- Karty funkcji: [W-92](00-intake/funkcje/W-92.md), [W-93](00-intake/funkcje/W-93.md), [W-94](00-intake/funkcje/W-94.md), [W-95](00-intake/funkcje/W-95.md)
- Poprzednie cykle: [M1](cykle/M1/cykl.md), [M2-n1-funkcje-bez-autoryzacji](cykle/M2-n1-funkcje-bez-autoryzacji/cykl.md), [M3-n2-dane-dla-kont-bez-roli](cykle/M3-n2-dane-dla-kont-bez-roli/cykl.md), [M4-n3-polityki-zapisu](cykle/M4-n3-polityki-zapisu/cykl.md), [M5-n4-rpc-i-granty](cykle/M5-n4-rpc-i-granty/cykl.md), [M6-n5-logistyka-b2b](cykle/M6-n5-logistyka-b2b/cykl.md), [M7-n6-dostawy](cykle/M7-n6-dostawy/cykl.md), [M8-n7-operacje-wieloetapowe](cykle/M8-n7-operacje-wieloetapowe/cykl.md), [M9-n8-data-lokalna](cykle/M9-n8-data-lokalna/cykl.md), [M10-n9-inwentaryzacja-punktu](cykle/M10-n9-inwentaryzacja-punktu/cykl.md), [M11-n10-interfejs-admin-magazyn-b2b](cykle/M11-n10-interfejs-admin-magazyn-b2b/cykl.md), [M12-n11-zaleznosci-i-lint](cykle/M12-n11-zaleznosci-i-lint/cykl.md), [M13-n12-id-design-uprawnienia](cykle/M13-n12-id-design-uprawnienia/cykl.md), [M14-porzadki-e2e](cykle/M14-porzadki-e2e/cykl.md), [M15-n14-mapa](cykle/M15-n14-mapa/cykl.md), [M16-n15-dokumentacja](cykle/M16-n15-dokumentacja/cykl.md), [M17-n16-dostawy-logistyka](cykle/M17-n16-dostawy-logistyka/cykl.md), [M18-n17-poprawki-przed-produkcja](cykle/M18-n17-poprawki-przed-produkcja/cykl.md)
- [Historia](historia.md): punkt przekazania, dziennik etapów, wszystkie zadania

## Zasady projektu

- Projekt z Lovable: nie publikujemy w Lovable bez Twojej decyzji (wpis w decyzjach). Synchronizacja Lovable z GitHubem zostaje włączona.

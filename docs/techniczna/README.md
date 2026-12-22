# Dokumentacja techniczna: Lodowato

Stan aplikacji po zleceniach N1–N18 (2026-12-22). Dokument dla osoby, która rozwija aplikację,
utrzymuje ją albo przejmuje do eksploatacji. Opisuje stan obecny; historię zmian prowadzą dokumenty
wydań (niżej), a powody decyzji pliki ADR w `docs/04-plan/adr/`.

Aplikacja to panel B2B i magazyn producenta lodów: produkcja, mroźnia, logistyka, punkty sprzedaży i
klienci hurtowi. Frontend to SPA w React, backend to Supabase (Postgres z RLS, Auth, Realtime, edge
functions).

## Spis treści

| Rozdział | Co zawiera |
|---|---|
| [Architektura](architektura.md) | Warstwy, katalogi, trasy, logowanie i hasło tymczasowe, przepływ danych, zapis zapasowy |
| [Baza i RLS](baza-i-rls.md) | Tabele, dostęp ról do tabel, blokada sesji (N18), funkcje bazy, dostawy potwierdzane przez odbiorcę, strażnicy, widoki |
| [Role i matryca widoków](role-i-matryca.md) | Role (jedna rola administratora od N17), uprawnienia kierowcy, rejestr widoków, matryca uprawnień, „Instrukcja” poza matrycą, menu klienta B2B |
| [Funkcje brzegowe](funkcje-brzegowe.md) | `admin-users`, `konto-haslo` i `update-b2b-order`, zasada hasła |
| [Zmiany na żywo](zmiany-na-zywo.md) | Realtime, mapa tabela → zapytania, zapas co 30 s |
| [Mapy](mapy.md) | Leaflet, kafelki OpenStreetMap, wyszukiwanie adresu |
| [Uruchomienie lokalne](uruchomienie.md) | Komendy od czystego klonu do działającej aplikacji |
| [Testy i CI](testy-i-ci.md) | Rodzaje testów, joby CI, artefakty, zrzuty do dokumentacji |
| [Migracje i plan cofnięcia](migracje.md) | Wszystkie pliki `supabase/migrations/` ze sposobem cofnięcia |
| [Wdrożenie i przekazanie](wdrozenie-i-przekazanie.md) | Środowiska, droga na produkcję, lista kontrolna, utrzymanie |

## Od czego zacząć

- Chcesz uruchomić aplikację: [Uruchomienie lokalne](uruchomienie.md).
- Dodajesz ekran: [Role i matryca widoków](role-i-matryca.md), część „Nowy widok”.
- Zmieniasz bazę: [Baza i RLS](baza-i-rls.md), potem [Migracje](migracje.md), część „Zasady”.
- Przygotowujesz produkcję: [Wdrożenie i przekazanie](wdrozenie-i-przekazanie.md).

## Historia wydań

Dokument techniczny wydania podaje zakres, ryzyka i cofnięcie, dokument produktowy opisuje zmianę
językiem użytkownika. Te pliki są zamknięte: nowy stan opisujesz tutaj, nie w nich.

| Wydanie | Temat | Techniczny | Produktowy |
|---|---|---|---|
| M1 | Uruchomienie lokalne i testy stanu obecnego | [wydanie-M1](../cykle/M1/wydanie/techniczna/wydanie-M1.md), [raport testów](../cykle/M1/wydanie/techniczna/raport-testow-M1.md), [weryfikacja kodu](../cykle/M1/wydanie/techniczna/weryfikacja-kodu-M1.md) | [M1](../cykle/M1/wydanie/produktowa/M1.md) |
| N1 | Funkcje serwerowe bez autoryzacji | [wydanie-N1](../cykle/M2-n1-funkcje-bez-autoryzacji/wydanie/techniczna/wydanie-N1.md) | [N1](../cykle/M2-n1-funkcje-bez-autoryzacji/wydanie/produktowa/N1.md) |
| N2 | Dane firmy tylko dla kont z rolą | [wydanie-N2](../cykle/M3-n2-dane-dla-kont-bez-roli/wydanie/techniczna/wydanie-N2.md) | [N2](../cykle/M3-n2-dane-dla-kont-bez-roli/wydanie/produktowa/N2.md) |
| N3 | Polityki zapisu i stan magazynu | [wydanie-N3](../cykle/M4-n3-polityki-zapisu/wydanie/techniczna/wydanie-N3.md) | [N3](../cykle/M4-n3-polityki-zapisu/wydanie/produktowa/N3.md) |
| N4 | Funkcje bazy i granty | [wydanie-N4](../cykle/M5-n4-rpc-i-granty/wydanie/techniczna/wydanie-N4.md) | [N4](../cykle/M5-n4-rpc-i-granty/wydanie/produktowa/N4.md) |
| N5 | Logistyka zamówień hurtowych | [wydanie-N5](../cykle/M6-n5-logistyka-b2b/wydanie/techniczna/wydanie-N5.md) | [N5](../cykle/M6-n5-logistyka-b2b/wydanie/produktowa/N5.md) |
| N6 | Dostawy i potwierdzanie odbioru | [wydanie-N6](../cykle/M7-n6-dostawy/wydanie/techniczna/wydanie-N6.md) | [N6](../cykle/M7-n6-dostawy/wydanie/produktowa/N6.md) |
| N7 | Operacje wieloetapowe w bazie | [wydanie-N7](../cykle/M8-n7-operacje-wieloetapowe/wydanie/techniczna/wydanie-N7.md) | [N7](../cykle/M8-n7-operacje-wieloetapowe/wydanie/produktowa/N7.md) |
| N8 | Data lokalna (Europe/Warsaw) | [wydanie-N8](../cykle/M9-n8-data-lokalna/wydanie/techniczna/wydanie-N8.md) | [N8](../cykle/M9-n8-data-lokalna/wydanie/produktowa/N8.md) |
| N9 | Inwentaryzacja punktu | [wydanie-N9](../cykle/M10-n9-inwentaryzacja-punktu/wydanie/techniczna/wydanie-N9.md) | [N9](../cykle/M10-n9-inwentaryzacja-punktu/wydanie/produktowa/N9.md) |
| N10 | Limit alokacji, interfejs admina, magazynu i B2B | [wydanie-N10](../cykle/M11-n10-interfejs-admin-magazyn-b2b/wydanie/techniczna/wydanie-N10.md) | [N10](../cykle/M11-n10-interfejs-admin-magazyn-b2b/wydanie/produktowa/N10.md) |
| N11 | Zależności i lint | [wydanie-N11](../cykle/M12-n11-zaleznosci-i-lint/wydanie/techniczna/wydanie-N11.md) | [N11](../cykle/M12-n11-zaleznosci-i-lint/wydanie/produktowa/N11.md) |
| N12 | Numer zamówienia, design v2, matryca uprawnień | [wydanie-N12](../cykle/M13-n12-id-design-uprawnienia/wydanie/techniczna/wydanie-N12.md) | [N12](../cykle/M13-n12-id-design-uprawnienia/wydanie/produktowa/N12.md) |
| N13 | Zmiany na żywo, archiwizacja, porządki | [wydanie-N13](../cykle/M14-porzadki-e2e/wydanie/techniczna/wydanie-N13.md) | [N13](../cykle/M14-porzadki-e2e/wydanie/produktowa/N13.md) |
| N14 | Mapy i współrzędne punktów | [wydanie-N14](../cykle/M15-n14-mapa/wydanie/techniczna/wydanie-N14.md) | [N14](../cykle/M15-n14-mapa/wydanie/produktowa/N14.md) |
| N15 | Instrukcja w menu i dokumentacja | [wydanie-N15](../cykle/M16-n15-dokumentacja/wydanie/techniczna/wydanie-N15.md) | [N15](../cykle/M16-n15-dokumentacja/wydanie/produktowa/N15.md) |
| N16 | Dostawę potwierdza odbiorca, kierowca z uprawnieniami logistyka, kolumna „Dostarczone” | [wydanie-N16](../cykle/M17-n16-dostawy-logistyka/wydanie/techniczna/wydanie-N16.md) | [N16](../cykle/M17-n16-dostawy-logistyka/wydanie/produktowa/N16.md) |
| N17 | Jedna rola administratora, tablica „Kompletacja” w jednym rzędzie na całą szerokość, menu klienta B2B bez „Więcej” | [wydanie-N17](../cykle/M18-n17-poprawki-przed-produkcja/wydanie/techniczna/wydanie-N17.md) | [N17](../cykle/M18-n17-poprawki-przed-produkcja/wydanie/produktowa/N17.md) |
| N18 | Hasła i konta: konta tylko od administratora, hasło tymczasowe z blokadą w bazie, „Zmień hasło” | [wydanie-N18](../wydanie/techniczna/wydanie-N18.md) | [N18](../wydanie/produktowa/N18.md) |

Dokumenty wydania bieżącego zlecenia leżą w `docs/wydanie/`, a `shctl cykl new` przenosi je do
`docs/cykle/CYKL/wydanie/`. Przy starcie cyklu trzeba poprawić odnośniki ostatniego wiersza tabeli (shctl
ich nie poprawia, a test `tests/jednostkowe/instrukcja-pokrycie.test.ts` sprawdza odnośniki w
`docs/techniczna/`).

## Powiązane dokumenty

- [README projektu](../../README.md): skrót uruchomienia.
- [AGENTS.md](../../AGENTS.md): kontrakt stacku i zasady pracy w repo.
- [Dokumentacja użytkownika](../uzytkownik/README.md): instrukcje dla każdej roli.
- [Konfiguracja projektu](../konfiguracja.md): hosting, limity, porty.

## Zasady tego katalogu

- Dokument nie zawiera haseł, PIN-ów, kluczy, adresów e-mail kont ani adresów baz w chmurze. Wskazuje
  tylko plik albo komendę, która podaje wartość lokalną.
- Zmiana kodu, która unieważnia rozdział, poprawia ten rozdział w tym samym PR.
- Nowa migracja dostaje wiersz w [Migracjach](migracje.md).

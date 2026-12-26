# Metryki

Plik wspólny, aktualizuje orkiestrator. Pomiar poglądowy, służy też do porównań w `sh-dryrun`.

| Zlecenie | Tryb | Czas | Zadania | Iteracje | Eskalacje | Uwagi |
|---|---|---|---|---|---|---|
| #5 Usuń .env z repo przed upublicznieniem | S | 11min | 1 | 1 | 0 | PR #4 |
| #16 Oznacz publiczny klucz anon w historii jako znany (.gitleaksignore) | S | 32min | 1 | 1 | 0 | PR #17 |
| #7 Szkielet: pnpm, lokalny Supabase, CI i Playwright | M | 34min | 1 | 1 | 0 | PR #18 |
| #8 Baza testowa: seed syntetyczny i logowanie każdej roli (F-01) | M | 2h 0min | 1 | 1 | 0 | PR #19 |
| #9 Weryfikacja kodu: lint, typy, zależności, znane błędy i wątki z rozmów | M | 5h 0min | 1 | 2 | 0 | PR #20 |
| #10 Testy bazy: macierz RLS, RPC i triggery (pgTAP) | M | 6h 5min | 1 | 2 | 0 | PR #22 |
| #11 Testy integracyjne: rejestracja, wywołania anon i edge functions | M | 6h 5min | 1 | 2 | 0 | PR #21 |
| #12 E2E panelu admina (F-02..F-13) | M | 3h 56min | 1 | 1 | 0 | PR #23 |
| #13 E2E produkcji, magazynu i logistyki (F-14..F-19) | M | 1h 3min | 1 | 2 | 0 | PR #24 |
| #14 E2E punktu sprzedaży i klienta B2B (F-20..F-26) | M | 1h 4min | 1 | 2 | 0 | PR #25 |
| #15 Raport z testów M1 i dokumentacja wydania | M | 11h 37min | 1 | 1 | 0 | PR #26 |
| #31 Usługa kont bez bootstrap_users, repo bez funkcji qa-* i dokumentacja wydania N1 | M | 36min | 1 | 1 | 0 | PR #32 |
| #37 Dane firmy, alerty i zamówienia hurtowe tylko dla kont z rolą, e-mail profilu tylko od systemu i dokumentacja wydania N2 | M | 1h 19min | 1 | 2 | 0 | PR #38 |
| #43 Polityki zapisu ruchów, pozycji, rezerwacji, dostaw i raportów punktu, blokada stanu przy równoległych wydaniach i dokumentacja wydania N3 | M | 1h 6min | 1 | 2 | 0 | PR #44 |
| #49 RPC SECURITY DEFINER z kontrolą wywołującego, granty bez anon i dokumentacja wydania N4 | M | 43min | 1 | 1 | 0 | PR #50 |
| #55 Logistyka a zamówienia B2B: polityki N5, strażnik zamówień i dokumentacja wydania N5 | M | 47min | 1 | 1 | 0 | PR #56 |
| #61 Dostawy i potwierdzanie odbioru: migracja N6, hooki dostaw i dokumentacja wydania N6 | M | 1h 26min | 1 | 2 | 0 | PR #62 |
| #67 Partie i korekty mroźni w jednej operacji z numerem z bazy | M | 1h 4min | 1 | 2 | 0 | PR #71 |
| #68 Wydanie, załadunek i przypisanie trasy w jednej operacji, lista kierowców z rolą | M | 46min | 1 | 1 | 0 | PR #72 |
| #69 Potwierdzenie dostawy i odbioru w jednej operacji | M | 42min | 1 | 1 | 0 | PR #73 |
| #70 Edycja zamówienia hurtowego w jednej operacji i dokumentacja wydania N7 | M | 38min | 1 | 1 | 0 | PR #74 |
| #79 Data „dziś” i data dostawy w Europe/Warsaw, dane testowe z dniem polskim i dokumentacja wydania N8 | M | 42min | 1 | 1 | 0 | PR #80 |
| #85 Inwentaryzacja punktu: ilości braków w zapotrzebowaniu, kompletacja od jednej kuwety, pusta inwentaryzacja i dokumentacja wydania N9 | M | 44min | 1 | 1 | 0 | PR #86 |
| #92 Wydanie towaru z mroźni z wybraną ilością | M | 33min | 1 | 1 | 0 | PR #95 |
| #91 Migracja N10 i limit alokacji klienta hurtowego (baza, katalog, komunikaty) | M | 1h 4min | 1 | 2 | 0 | PR #96 |
| #93 Panel admina: powody odmowy, „Dostępne” w Mroźni, braki suche i kafelek, lista po edycji zamówienia | M | 46min | 1 | 1 | 0 | PR #97 |
| #94 Karta F-13 (B-340, wariant A) i dokumentacja wydania N10 | M | 5h 12min | 1 | 2 | 0 | PR #98 |
| #104 Konkretne komunikaty odmowy zamówienia hurtowego (W-59) | M | 19min | 1 | 1 | 0 | PR #107 |
| #103 Zależności w zakresach semver i lista podatności major (B-606) | M | 41min | 1 | 1 | 0 | PR #108 |
| #105 Stałe i typowane zapytania do bazy, próg lint (B-607, B-608) | M | 37min | 1 | 1 | 0 | PR #109 |
| #106 Dokumentacja wydania N11 | M | 7min | 1 | 1 | 0 | PR #110 |
| #115 Migracja numeru zamówienia B2B (kolumna, trigger, numery wsteczne) | M | 8h 58min | 1 | 1 | 1 | PR #127 |
| #116 Fundament v2: czcionka, tokeny, rejestr widoków, hook roli, układy i nawigacja e2e | M | 9h 14min | 1 | 2 | 0 | PR #128 |
| #119 Panel Magazynu w designie v2 | M | 31min | 1 | 1 | 0 | PR #130 |
| #118 Migracja matrycy uprawnień do widoków (tabele, historia, funkcje zapisu i wersji) | M | 38min | 1 | 1 | 0 | PR #131 |
| #117 Numer zamówienia B2B na ekranach klienta, administratora, logistyki i kierowcy | M | 1h 8min | 1 | 1 | 1 | PR #129 |
| #120 Panel Produkcji w designie v2 | M | 48min | 1 | 1 | 1 | PR #133 |
| #121 Punkt sprzedaży w designie v2 (układ dotykowy) | M | 58min | 1 | 1 | 0 | PR #132, pytania: 1 |
| #122 Panel Administratora i Prezesa w designie v2 (menu w grupach, Pulpit „Wymaga uwagi”) | M | 48min | 1 | 1 | 0 | PR #134 |
| #123 Panel Logistyki i Kierowcy w designie v2 | M | 42min | 1 | 1 | 0 | PR #135 |
| #125 Ekran Uprawnienia i egzekwowanie matrycy w menu, trasach i po logowaniu | M | 53min | 1 | 1 | 1 | PR #137, pytania: 1 |
| #124 Panel Klienta B2B w designie v2 (układ dotykowy) | M | 1h 8min | 1 | 1 | 1 | PR #136 |
| #126 Dokumentacja wydania N12 i sprawdzenie granic całego zlecenia | M | 12min | 1 | 1 | 0 | PR #138 |
| #143 Migracja uprawnień N13 (archiwizacja przez RPC, kierownik punktu, magazyn) z pgTAP | M | 48min | 1 | 1 | 0 | PR #156 |
| #144 Kolumna „W trasie” w Kompletacji logistyki | M | 1h 11min | 1 | 1 | 0 | PR #154 |
| #145 Pojemność punktu i drobne błędy panelu administratora i klienta B2B (B1–B4, B8, B11, B12) | M | 1h 13min | 1 | 1 | 0 | PR #155 |
| #148 Migracja publikacji realtime dla tabel łańcucha z pgTAP | M | 46min | 1 | 1 | 0 | PR #157 |
| #147 Archiwizacja tras na ekranie przez RPC z kontrolą błędu | M | 23min | 1 | 1 | 0 | PR #159 |
| #150 Porządki bazy i repo (contract funkcji inwentaryzacji, polityki profiles, indeksy, konfiguracja) | M | 49min | 1 | 1 | 0 | PR #160 |
| #146 Drobne błędy produkcji, punktu, menu i wyszukiwania smaku (B5, B6, B7, B9, B10) | M | 2h 40min | 1 | 2 | 0 | PR #158, pytania: 1 |
| #149 Odświeżanie na żywo we wszystkich panelach | M | 33min | 1 | 1 | 0 | PR #161 |
| #151 Test całego łańcucha z 7 panelami i naprawa wykrytych błędów | M | 1h 39min | 1 | 2 | 0 | PR #162 |
| #152 Porządki techniczne kodu i testów (typy testów, próg lint, dostępność, martwy kod, e2e) | M | 35min | 1 | 1 | 0 | PR #163 |
| #153 Dokumentacja wydania N13 | M | 11min | 1 | 1 | 0 | PR #164 |
| #167 Ł1: stan punktu na liście lokalizacji administratora uwzględnia ruchy po inwentaryzacji | S | 33min | 1 | 1 | 0 | PR #169 |
| #168 Ł2: sprawdzenie wydawania zapotrzebowań punktów w Kompletacji | S | 48min | 1 | 1 | 0 | PR #170 |
| #171 Ł3: skompletowane zapotrzebowanie punktu widoczne w kolumnie „Do załadunku” z przydziałem kierowcy | S | 10h 0min | 1 | 1 | 0 | PR #172 |
| #174 Porządki po N13 bez zmian dla użytkownika (README, martwy kod Kompletacji, niestabilny test, plan) | S | 1h 13min | 1 | 1 | 0 | PR #177 |
| #173 Zrzuty ekranu z każdego kroku testu łańcucha jako artefakt CI | S | 1h 14min | 1 | 1 | 0 | PR #176 |
| #175 Szkic instrukcji użytkownika dla każdej roli | S | 1h 14min | 1 | 1 | 0 | PR #178 |
| #180 Teksty po polsku: strona 404, kalendarz daty dostawy, odmiana liczby zamówień | S | 1h 19min | 1 | 1 | 0 | PR #182 |
| #179 Błędne dane na ekranach: waga partii, rola LOGISTYKA, lider lokalizacji, nadawca dostawy, zadanie Braki, numer partii | S | 1h 40min | 1 | 1 | 0 | PR #184 |
| #181 Potwierdzenia przed nieodwracalnymi akcjami, ekran awarii i statusy dostaw po polsku | S | 1h 56min | 1 | 1 | 0 | PR #183 |
| #185 Poprawki po teście lokalnym (pojemność, lider, Konfig. POS na żywo) | S | 1h 17min | 1 | 1 | 0 | PR #186 |
| #190 Migracja współrzędnych lokalizacji (pos_locations.lat/lng) z pgTAP | M | 43min | 1 | 1 | 0 | PR #195 |
| #191 Wybór miejsca punktu na mapie w oknach lokalizacji i wspólny moduł mapy | M | 58min | 1 | 2 | 0 | PR #196 |
| #192 Mapa trasy kierowcy, „Nawiguj”, mapa auta i mapka zlecenia w logistyce | M | 13h 4min | 1 | 1 | 0 | PR #197 |
| #193 Widok „Mapa punktów” w panelu administracji z wierszem matrycy widoków | M | 32min | 1 | 1 | 0 | PR #198 |
| #194 Dokumentacja wydania N14 | M | 10min | 1 | 1 | 0 | PR #199 |
| #205 „Instrukcja” w menu każdej roli: rejestr poza matrycą, nawigacja, strona z rendererem i przełącznikiem | M | 1h 32min | 1 | 1 | 0 | PR #210 |
| #207 Dokumentacja techniczna stanu aplikacji po N1–N15 | M | 14min | 1 | 1 | 0 | PR #212 |
| #206 Automat zrzutów ekranu w CI (projekt Playwright zrzuty, workflow) i pierwsze zrzuty | M | 49min | 1 | 1 | 0 | PR #211 |
| #208 Dokumentacja użytkowa ról ze zrzutami i test pokrycia | M | 56min | 1 | 1 | 0 | PR #213 |
| #209 Dokumentacja wydania N15 | M | 12min | 1 | 1 | 0 | PR #214 |
| #221 Przyciski bez uciętego tekstu i nazwy produktów suchych na tablicy logistyki | M | 6h 45min | 1 | 1 | 0 | PR #226 |
| #220 Migracja dostawy przez odbiorcę: „Załaduj” z kierowcą, potwierdzenie odbiorcy, straże, naprawa zamówień | M | 6h 48min | 1 | 2 | 0 | PR #227 |
| #223 Kierowca z uprawnieniami logistyka: migracja polityk, straży i funkcji oraz matryca | M | 50min | 1 | 1 | 0 | PR #231 |
| #222 Ekrany dostawy: „Załaduj” z wyborem kierowcy, „Dostawy” odbiorcy z potwierdzeniem, przystanek bez podpisu | M | 1h 30min | 1 | 1 | 0 | PR #232 |
| #230 „Trasy” wszystkich kierowców i kierowca z pełnym panelem logistyki na ekranie | M | 2h 52min | 1 | 1 | 0 | PR #234 |
| #224 Kolumna „Dostarczone” i znacznik czekania na potwierdzenie na tablicy logistyki | M | 40min | 1 | 1 | 0 | PR #235 |
| #225 Instrukcje ról, zrzuty i dokumentacja wydania N16 | M | 1h 10min | 1 | 1 | 0 | PR #236 |
| #244 Menu klienta B2B bez „Więcej”: sześć pozycji w pasku i w menu | M | 1h 7min | 1 | 1 | 0 | PR #247 |
| #242 Jedna rola administratora: migracja ceo → admin, blokada roli prezes, ekrany i instrukcja | M | 1h 20min | 1 | 1 | 0 | PR #248 |
| #243 Tablica logistyki w jednym rzędzie: pięć kolumn min 280 px z przewijaniem w bok | M | 2h 40min | 1 | 1 | 0 | PR #246 |
| #250 Tablica logistyki na całą szerokość ekranu | M | 29min | 1 | 1 | 0 | PR #251 |
| #245 Instrukcje, zrzuty i dokumentacja wydania N17 | M | 46min | 1 | 1 | 0 | PR #252 |
| #255 Menu punktu sprzedaży bez „Więcej”: wszystkie pozycje w pasku i w szynie | M | 1h 37min | 1 | 1 | 0 | PR #256 |
| #260 Hasło tymczasowe i blokada w bazie, rejestracja wyłączona | M | 6h 28min | 1 | 1 | 0 | PR #265 |
| #261 Konta i reset hasła przez administratora: Wygeneruj, zasada hasła, blokada edge functions | M | 36min | 1 | 1 | 0 | PR #266 |
| #262 Logowanie bez rejestracji, „Ustaw własne hasło” i „Zapomniałeś hasła?” bez e-maila | M | 1h 21min | 1 | 2 | 0 | PR #267 |
| #263 „Zmień hasło” obok „Wyloguj” w każdym panelu | M | 1h 3min | 1 | 1 | 0 | PR #268 |
| #264 Instrukcje, zrzuty i dokumentacja wydania N18 | M | 42min | 1 | 1 | 0 | PR #269 |
| #272 Licznik dostaw w drodze na „Dostawy” klienta B2B | S | 3h 39min | 1 | 1 | 0 | PR #273 |
| #274 Adres bazy produkcyjnej w kodzie dla buildów Lovable | S | 37min | 1 | 1 | 0 | PR #275 |
| #277 Instrukcja: do czego służą klasyki w Konfig. POS | S | 17min | 1 | 1 | 0 | PR #278 |

Eskalacje nie liczą pytań workera (`shctl escalate --typ pytanie`): są w „Uwagach” jako „pytania: N”.

## Przyczyny uwag

Zgłoszenia review (wiersz dopisuje `shctl task close`) i QA (wiersz z raportu przepisuje orkiestrator)
według przyczyny: wymaganie, kod, test, design.

| Źródło | Wymaganie | Kod | Test | Design | Bez przyczyny |
|---|---|---|---|---|---|
| review PR #4 (#5 Usuń .env z repo przed upublicznieniem) | 0 | 1 | 0 | 0 | 0 |
| review PR #18 (#7 Szkielet: pnpm, lokalny Supabase, CI i Playwright) | 1 | 2 | 0 | 0 | 0 |
| review PR #20 (#9 Weryfikacja kodu: lint, typy, zależności, znane błędy i wątki z rozmów) | 0 | 0 | 2 | 0 | 0 |
| review PR #22 (#10 Testy bazy: macierz RLS, RPC i triggery (pgTAP)) | 0 | 0 | 2 | 0 | 0 |
| review PR #21 (#11 Testy integracyjne: rejestracja, wywołania anon i edge functions) | 0 | 0 | 1 | 0 | 0 |
| review PR #24 (#13 E2E produkcji, magazynu i logistyki (F-14..F-19)) | 0 | 0 | 1 | 0 | 0 |
| review PR #25 (#14 E2E punktu sprzedaży i klienta B2B (F-20..F-26)) | 0 | 0 | 2 | 0 | 0 |
| review PR #38 (#37 Dane firmy, alerty i zamówienia hurtowe tylko dla kont z rolą, e-mail profilu tylko od systemu i dokumentacja wydania N2) | 0 | 1 | 3 | 0 | 0 |
| review PR #44 (#43 Polityki zapisu ruchów, pozycji, rezerwacji, dostaw i raportów punktu, blokada stanu przy równoległych wydaniach i dokumentacja wydania N3) | 0 | 0 | 1 | 0 | 0 |
| review PR #50 (#49 RPC SECURITY DEFINER z kontrolą wywołującego, granty bez anon i dokumentacja wydania N4) | 0 | 0 | 1 | 0 | 0 |
| review PR #62 (#61 Dostawy i potwierdzanie odbioru: migracja N6, hooki dostaw i dokumentacja wydania N6) | 0 | 2 | 2 | 0 | 0 |
| review PR #71 (#67 Partie i korekty mroźni w jednej operacji z numerem z bazy) | 1 | 4 | 0 | 0 | 0 |
| review PR #72 (#68 Wydanie, załadunek i przypisanie trasy w jednej operacji, lista kierowców z rolą) | 0 | 3 | 0 | 0 | 0 |
| review PR #73 (#69 Potwierdzenie dostawy i odbioru w jednej operacji) | 0 | 1 | 0 | 0 | 0 |
| review PR #74 (#70 Edycja zamówienia hurtowego w jednej operacji i dokumentacja wydania N7) | 0 | 2 | 1 | 0 | 0 |
| review PR #80 (#79 Data „dziś” i data dostawy w Europe/Warsaw, dane testowe z dniem polskim i dokumentacja wydania N8) | 0 | 0 | 1 | 0 | 0 |
| review PR #86 (#85 Inwentaryzacja punktu: ilości braków w zapotrzebowaniu, kompletacja od jednej kuwety, pusta inwentaryzacja i dokumentacja wydania N9) | 0 | 1 | 1 | 0 | 0 |
| review PR #95 (#92 Wydanie towaru z mroźni z wybraną ilością) | 1 | 0 | 2 | 0 | 0 |
| review PR #96 (#91 Migracja N10 i limit alokacji klienta hurtowego (baza, katalog, komunikaty)) | 2 | 2 | 0 | 0 | 0 |
| review PR #97 (#93 Panel admina: powody odmowy, „Dostępne” w Mroźni, braki suche i kafelek, lista po edycji zamówienia) | 0 | 1 | 2 | 0 | 0 |
| review PR #98 (#94 Karta F-13 (B-340, wariant A) i dokumentacja wydania N10) | 1 | 2 | 0 | 0 | 0 |
| review PR #107 (#104 Konkretne komunikaty odmowy zamówienia hurtowego (W-59)) | 0 | 2 | 0 | 0 | 0 |
| review PR #108 (#103 Zależności w zakresach semver i lista podatności major (B-606)) | 1 | 0 | 1 | 0 | 0 |
| review PR #109 (#105 Stałe i typowane zapytania do bazy, próg lint (B-607, B-608)) | 0 | 1 | 1 | 0 | 0 |
| review PR #127 (#115 Migracja numeru zamówienia B2B (kolumna, trigger, numery wsteczne)) | 2 | 1 | 1 | 0 | 0 |
| review PR #128 (#116 Fundament v2: czcionka, tokeny, rejestr widoków, hook roli, układy i nawigacja e2e) | 0 | 4 | 0 | 0 | 0 |
| review PR #130 (#119 Panel Magazynu w designie v2) | 0 | 2 | 1 | 1 | 0 |
| review PR #131 (#118 Migracja matrycy uprawnień do widoków (tabele, historia, funkcje zapisu i wersji)) | 0 | 0 | 1 | 0 | 0 |
| review PR #129 (#117 Numer zamówienia B2B na ekranach klienta, administratora, logistyki i kierowcy) | 0 | 1 | 1 | 0 | 0 |
| review PR #132 (#121 Punkt sprzedaży w designie v2 (układ dotykowy)) | 0 | 3 | 2 | 0 | 0 |
| review PR #134 (#122 Panel Administratora i Prezesa w designie v2 (menu w grupach, Pulpit „Wymaga uwagi”)) | 0 | 2 | 0 | 1 | 0 |
| review PR #135 (#123 Panel Logistyki i Kierowcy w designie v2) | 1 | 1 | 2 | 0 | 0 |
| review PR #137 (#125 Ekran Uprawnienia i egzekwowanie matrycy w menu, trasach i po logowaniu) | 0 | 1 | 0 | 0 | 0 |
| review PR #136 (#124 Panel Klienta B2B w designie v2 (układ dotykowy)) | 0 | 2 | 0 | 0 | 0 |
| review PR #156 (#143 Migracja uprawnień N13 (archiwizacja przez RPC, kierownik punktu, magazyn) z pgTAP) | 1 | 1 | 1 | 0 | 0 |
| review PR #154 (#144 Kolumna „W trasie” w Kompletacji logistyki) | 0 | 2 | 0 | 0 | 0 |
| review PR #155 (#145 Pojemność punktu i drobne błędy panelu administratora i klienta B2B (B1–B4, B8, B11, B12)) | 0 | 2 | 1 | 0 | 0 |
| review PR #157 (#148 Migracja publikacji realtime dla tabel łańcucha z pgTAP) | 0 | 0 | 1 | 0 | 0 |
| review PR #159 (#147 Archiwizacja tras na ekranie przez RPC z kontrolą błędu) | 0 | 1 | 0 | 0 | 0 |
| review PR #160 (#150 Porządki bazy i repo (contract funkcji inwentaryzacji, polityki profiles, indeksy, konfiguracja)) | 0 | 1 | 0 | 0 | 0 |
| review PR #158 (#146 Drobne błędy produkcji, punktu, menu i wyszukiwania smaku (B5, B6, B7, B9, B10)) | 0 | 2 | 0 | 0 | 0 |
| review PR #161 (#149 Odświeżanie na żywo we wszystkich panelach) | 0 | 2 | 0 | 0 | 0 |
| review PR #162 (#151 Test całego łańcucha z 7 panelami i naprawa wykrytych błędów) | 0 | 3 | 2 | 0 | 0 |
| review PR #163 (#152 Porządki techniczne kodu i testów (typy testów, próg lint, dostępność, martwy kod, e2e)) | 0 | 0 | 1 | 1 | 0 |
| review PR #169 (#167 Ł1: stan punktu na liście lokalizacji administratora uwzględnia ruchy po inwentaryzacji) | 0 | 0 | 1 | 0 | 0 |
| review PR #170 (#168 Ł2: sprawdzenie wydawania zapotrzebowań punktów w Kompletacji) | 0 | 1 | 1 | 0 | 0 |
| review PR #172 (#171 Ł3: skompletowane zapotrzebowanie punktu widoczne w kolumnie „Do załadunku” z przydziałem kierowcy) | 1 | 1 | 0 | 0 | 0 |
| review PR #176 (#173 Zrzuty ekranu z każdego kroku testu łańcucha jako artefakt CI) | 1 | 0 | 0 | 0 | 0 |
| review PR #182 (#180 Teksty po polsku: strona 404, kalendarz daty dostawy, odmiana liczby zamówień) | 0 | 0 | 1 | 0 | 0 |
| review PR #184 (#179 Błędne dane na ekranach: waga partii, rola LOGISTYKA, lider lokalizacji, nadawca dostawy, zadanie Braki, numer partii) | 0 | 1 | 0 | 0 | 0 |
| review PR #183 (#181 Potwierdzenia przed nieodwracalnymi akcjami, ekran awarii i statusy dostaw po polsku) | 1 | 1 | 0 | 0 | 0 |
| review PR #186 (#185 Poprawki po teście lokalnym (pojemność, lider, Konfig. POS na żywo)) | 0 | 1 | 0 | 1 | 0 |
| review PR #195 (#190 Migracja współrzędnych lokalizacji (pos_locations.lat/lng) z pgTAP) | 0 | 2 | 0 | 0 | 0 |
| review PR #196 (#191 Wybór miejsca punktu na mapie w oknach lokalizacji i wspólny moduł mapy) | 0 | 4 | 0 | 0 | 0 |
| review PR #197 (#192 Mapa trasy kierowcy, „Nawiguj”, mapa auta i mapka zlecenia w logistyce) | 0 | 1 | 0 | 1 | 0 |
| review PR #198 (#193 Widok „Mapa punktów” w panelu administracji z wierszem matrycy widoków) | 0 | 1 | 1 | 0 | 0 |
| QA M21 | 0 | 0 | 0 | 0 | 0 |
| QA M22 | 0 | 0 | 0 | 0 | 0 |
| review PR #210 (#205 „Instrukcja” w menu każdej roli: rejestr poza matrycą, nawigacja, strona z rendererem i przełącznikiem) | 1 | 5 | 0 | 1 | 0 |
| review PR #211 (#206 Automat zrzutów ekranu w CI (projekt Playwright zrzuty, workflow) i pierwsze zrzuty) | 0 | 3 | 0 | 0 | 0 |
| review PR #213 (#208 Dokumentacja użytkowa ról ze zrzutami i test pokrycia) | 0 | 5 | 1 | 0 | 0 |
| QA M23 | 0 | 0 | 0 | 0 | 0 |
| QA M24 | 0 | 0 | 0 | 0 | 0 |
| review PR #226 (#221 Przyciski bez uciętego tekstu i nazwy produktów suchych na tablicy logistyki) | 0 | 1 | 2 | 1 | 0 |
| review PR #227 (#220 Migracja dostawy przez odbiorcę: „Załaduj” z kierowcą, potwierdzenie odbiorcy, straże, naprawa zamówień) | 0 | 3 | 1 | 0 | 0 |
| review PR #231 (#223 Kierowca z uprawnieniami logistyka: migracja polityk, straży i funkcji oraz matryca) | 1 | 2 | 0 | 0 | 0 |
| review PR #232 (#222 Ekrany dostawy: „Załaduj” z wyborem kierowcy, „Dostawy” odbiorcy z potwierdzeniem, przystanek bez podpisu) | 0 | 1 | 0 | 2 | 0 |
| QA M25 | 0 | 0 | 1 | 0 | 0 |
| review PR #234 (#230 „Trasy” wszystkich kierowców i kierowca z pełnym panelem logistyki na ekranie) | 0 | 2 | 0 | 1 | 0 |
| review PR #235 (#224 Kolumna „Dostarczone” i znacznik czekania na potwierdzenie na tablicy logistyki) | 0 | 1 | 0 | 1 | 0 |
| review PR #236 (#225 Instrukcje ról, zrzuty i dokumentacja wydania N16) | 0 | 1 | 0 | 0 | 0 |
| QA M26 | 1 | 0 | 0 | 0 | 0 |
| review PR #247 (#244 Menu klienta B2B bez „Więcej”: sześć pozycji w pasku i w menu) | 0 | 1 | 1 | 0 | 0 |
| review PR #248 (#242 Jedna rola administratora: migracja ceo → admin, blokada roli prezes, ekrany i instrukcja) | 2 | 1 | 0 | 0 | 0 |
| review PR #246 (#243 Tablica logistyki w jednym rzędzie: pięć kolumn min 280 px z przewijaniem w bok) | 1 | 0 | 1 | 0 | 0 |
| review PR #252 (#245 Instrukcje, zrzuty i dokumentacja wydania N17) | 1 | 1 | 0 | 0 | 0 |
| QA M27 | 0 | 0 | 2 | 0 | 0 |
| review PR #256 (#255 Menu punktu sprzedaży bez „Więcej”: wszystkie pozycje w pasku i w szynie) | 2 | 4 | 0 | 1 | 0 |
| review PR #265 (#260 Hasło tymczasowe i blokada w bazie, rejestracja wyłączona) | 0 | 2 | 2 | 0 | 0 |
| review PR #266 (#261 Konta i reset hasła przez administratora: Wygeneruj, zasada hasła, blokada edge functions) | 1 | 3 | 0 | 0 | 0 |
| review PR #267 (#262 Logowanie bez rejestracji, „Ustaw własne hasło” i „Zapomniałeś hasła?” bez e-maila) | 1 | 5 | 1 | 0 | 0 |
| review PR #268 (#263 „Zmień hasło” obok „Wyloguj” w każdym panelu) | 0 | 2 | 0 | 1 | 0 |
| review PR #269 (#264 Instrukcje, zrzuty i dokumentacja wydania N18) | 1 | 1 | 0 | 0 | 0 |
| QA M28 | 0 | 0 | 2 | 0 | 0 |
| review PR #271 (wydanie N18) | 2 | 0 | 0 | 0 | 0 |
| review PR #273 (#272 Licznik dostaw w drodze na „Dostawy” klienta B2B) | 0 | 1 | 0 | 0 | 0 |

# Specyfikacja: N14 mapa lokalizacji (cykl M15-n14-mapa)

Zlecenie: `docs/00-intake/zrodlo.md`. Zlecono (UTC): 2026-12-14T21:19Z.

## Cel i kontekst

Administrator dodaje punkty sprzedaży (POS) i punkty klientów B2B tylko z adresem tekstowym. Kierowca
i logistyka nie widzą dokładnie, gdzie jest punkt: mapa w widoku „Trasy” zgaduje położenie z adresu
przy każdym wyświetleniu (wyszukiwanie OSM), a „Nawiguj” prowadzi po tekście adresu. Zlecenie N14 daje
każdemu punktowi POS i B2B miejsce na mapie wskazane raz przez administratora, a kierowcy i logistyce
mapę i nawigację do tego miejsca.

Stan obecny (cykle zamknięte, `docs/cykle/*/00-intake/`): lokalizacje z typem i adresem (karta F-05,
`docs/00-analiza/funkcje/F-05.md`), trasa kierowcy z mapą (F-18, widok „Trasy” w panelu logistyki,
komponent `DeliveryMap`), punkty trasy z polami współrzędnych wypełnianymi z wyszukiwania adresu przy
przypisaniu kierowcy (N7, ADR-022). Biblioteki `leaflet` i `react-leaflet` są w zależnościach od
przejęcia projektu. Brief zaakceptowany 2026-12-14 (`docs/decyzje.md`).

## Użytkownicy

| Grupa | Potrzeba | Uprawnienia |
|---|---|---|
| Administrator, prezes | Wskazać miejsce punktu na mapie, zobaczyć wszystkie punkty | Zapis lokalizacji jak dziś (admin, prezes) |
| Kierowca | Zobaczyć punkty trasy na mapie i dojechać | Odczyt punktów swojej trasy jak dziś |
| Logistyka | Zobaczyć, dokąd jedzie zlecenie i auto | Odczyt zleceń i tras jak dziś |

Uprawnienia do danych się nie zmieniają: współrzędne są nowymi polami istniejącej lokalizacji i
dziedziczą jej polityki.

## Zakres

W zakresie:

- współrzędne punktu POS i B2B wskazywane na mapie przy dodawaniu i edycji lokalizacji (W-79);
- mapa trasy i „Nawiguj” po współrzędnych punktu u kierowcy i logistyki, mapka punktu w zleceniu (W-80);
- widok „Mapa punktów” administratora z filtrem POS/B2B (W-81, „może”).

Poza zakresem:

- optymalizacja kolejności trasy i śledzenie kierowcy na żywo (GPS);
- mapa dla klienta B2B i punktu sprzedaży;
- mapa dla mroźni, magazynu i aut;
- automatyczne uzupełnienie współrzędnych istniejących punktów (administrator uzupełnia ręcznie edycją);
- pracownicy punktu i rozszerzanie widoków ról (decyzja właściciela 2026-12-14: przy odbiorze przez klienta);
- inny dostawca map niż OpenStreetMap.

## Wymagania

### W-79: Miejsce punktu na mapie (musi)

Jako administrator chcę wskazać na mapie miejsce punktu POS i B2B przy dodawaniu i edycji, aby kierowca
i logistyka dojeżdżali dokładnie tam.

- Given okno dodawania punktu POS z wpisanym adresem, when administrator klika „Znajdź na mapie” i
  zapisuje, then punkt ma zapisane współrzędne znalezionego miejsca.
- Given pinezka na mapie, when administrator ją przeciąga i zapisuje, then zapisane są współrzędne
  nowego miejsca, a adres tekstowy się nie zmienia.
- Given punkt bez pinezki, when administrator zapisuje, then punkt zapisuje się jak dziś, bez współrzędnych.

### W-80: Mapa i nawigacja dla kierowcy i logistyki (musi)

Jako kierowca i logistyk chcę widzieć punkty dostawy na mapie i uruchomić nawigację, aby dojechać do
właściwego miejsca.

- Given trasa dnia z punktami ze współrzędnymi, when kierowca otwiera „Trasy”, then widzi jedną mapę z
  ponumerowanymi punktami w kolejności dostaw, bez wyszukiwania adresów.
- Given punkt ze współrzędnymi, when kierowca klika „Nawiguj”, then otwiera się Google Maps z trasą do
  tych współrzędnych.
- Given punkt bez współrzędnych, when kierowca otwiera trasę, then przy punkcie widzi „Brak lokalizacji
  na mapie” i adres, a „Nawiguj” prowadzi po adresie.

### W-81: Mapa punktów administratora (może)

Jako administrator chcę zobaczyć wszystkie punkty POS i B2B na jednej mapie, aby ocenić ich rozmieszczenie.

- Given punkty POS i B2B ze współrzędnymi, when administrator otwiera „Mapa punktów” i wybiera filtr
  „B2B”, then widzi tylko pinezki punktów B2B.
- Given pinezka punktu, when administrator ją klika, then widzi nazwę, adres i „Szczegóły”.

## Karty funkcji

| Wymaganie | Karta | Rodzaj (pelna, skrocona) | Ekrany z designu |
|---|---|---|---|
| W-79 | `funkcje/W-79.md` | pelna | okno „Dodaj lokalizację” i edycja lokalizacji (design v2, N12); mapa: brak w designie, założenie |
| W-80 | `funkcje/W-80.md` | pelna | „Trasy”, „Kompletacja”, „Auto” w panelu logistyki (design v2); mapa: istniejąca w „Trasy” |
| W-81 | `funkcje/W-81.md` | skrocona | brak w designie, założenie: układ biurowy jak inne widoki administracji |

## Lista startowa

Rzeczy zewnętrzne od właściciela: `docs/00-intake/lista-startowa.md`. N14 nie potrzebuje nowych kont,
kluczy ani materiałów (wszystkie pozycje `- [-]`).

## Typ projektu

Web (SPA React + Vite, backend Supabase), jak w cyklach N1–N13.

| Konsekwencja | Ustalenie |
|---|---|
| Narzędzia testowe | Vitest (komponenty mapy z atrapą Leaflet i wyszukiwania), pgTAP (nowe kolumny, ograniczenia), Playwright w CI (chromium, webkit) z przechwyceniem zapytań do OSM (bez sieci do kafelków i Nominatim w testach) |
| Dodatkowe punkty DoD | Brak zapytań do Nominatim w pętli przy wyświetlaniu mapy; ikony pinezek z pakietu, nie z zewnętrznego CDN |
| Ograniczenia runnera | Runner CI bez gwarancji sieci do OSM: testy nie zależą od kafelków ani wyszukiwania |
| Kroki ręczne właściciela | Brak; uzupełnienie pinezek istniejących punktów robi administrator w aplikacji po wdrożeniu |

## Stack

| | Wybór | Uzasadnienie |
|---|---|---|
| Rekomendacja | Leaflet 1.9 + react-leaflet 4 (już w zależnościach), kafelki OpenStreetMap, wyszukiwanie Nominatim (istniejący `src/lib/geocode.ts`) | Bez nowej zależności i bez klucza; decyzja właściciela 2026-12-14; react-leaflet 4 działa z React 18 |
| Alternatywa | Google Maps JavaScript API z Places | Lepsze wyszukiwanie adresów, ale wymaga konta, klucza i karty płatniczej; odrzucone przez właściciela |

Kontrakt `AGENTS.md` bez zmian: zależności już są, wersje się nie zmieniają (ADR-029).

## Hosting

Bez zmian (`docs/konfiguracja.md`, `hosting`): aplikacja w Lovable, baza docelowo nowy projekt Supabase
Cloud (UE); staging planowany razem z produkcją (decyzja 2026-12-14). N14 działa lokalnie i w CI.

## Design

Design v2 z N12 (`docs/cykle/M13-n12-id-design-uprawnienia/00-intake/zrodla/design-v2/`) nie ma mapy.
Mapa wchodzi do istniejących okien i widoków w stylu designu v2 (karta z obramowaniem, nagłówek
wielkimi literami, tokeny kolorów). Brakujące ekrany są założeniami w kartach; właściciel nie
dostarcza nowych materiałów.

## Kroki ręczne właściciela

- Po wdrożeniu (poza N14): administrator uzupełnia pinezki istniejących punktów przez edycję lokalizacji.
- Brak kont, kluczy i płatnych usług.

## Ryzyka

| Obszar | Ocena (tak, nie, do ustalenia) | Skutek |
|---|---|---|
| Auth i RLS, role użytkowników | nie | Współrzędne to kolumny istniejącej tabeli lokalizacji z jej politykami; nowy widok W-81 trafia do matrycy widoków (ADR-031) bez nowych polityk |
| Płatności | nie | Brak |
| Dane osobowe | nie | Współrzędne punktów firmowych (POS, lokal klienta B2B), nie osób; bez śledzenia kierowcy |
| AI przetwarzające dane użytkowników | nie | Brak |
| Migracje bazy produkcyjnej | tak | ADR w 04-plan: kolumny współrzędnych lokalizacji. Wiadomo: dwie kolumny opcjonalne (expand), zakresy szerokości i długości, bez zmiany istniejących danych. Plan rozstrzyga: tabela docelowa, ograniczenia, skąd punkt trasy bierze współrzędne (lokalizacja zamiast wyszukiwania w `przypisz_trase`), zgodność wstecz z punktami trasy bez współrzędnych |
| Upload plików, integracje zewnętrzne | tak | ADR w 04-plan: usługi OpenStreetMap (kafelki, Nominatim). Wiadomo: bez klucza, limit 1 zapytanie na sekundę, polityka użycia wymaga identyfikacji aplikacji i atrybucji „© OpenStreetMap”. Plan rozstrzyga: wyszukiwanie tylko na kliknięcie (bez wyszukiwania przy wyświetlaniu), obsługa błędu i limitu czasu, ikony pinezek z pakietu zamiast CDN, atrapa OSM w testach |
| Płatne usługi, sekrety, nowe konta | nie | OSM bez konta i klucza |

## Szacunek poglądowy

| Miara | Wartość |
|---|---|
| Zadania | 3–4 (migracja ze współrzędnymi i wyborem na mapie; mapa i nawigacja w logistyce; mapa punktów admina; ewentualnie podział W-79) |
| Czas kalendarzowy | 2–3 dni |
| Czas właściciela | Checkpoint specyfikacji i planu (ok. 30 min), odbiór wydania |

## Tryb procesu

Tryb M: zmiana modelu danych (współrzędne lokalizacji) i integracja zewnętrzna (OSM) wykluczają tryb S.

## Do potwierdzenia

Odpowiedzi właściciela z 2026-12-14 („Zgadzam się” na paczkę 1, pytania 1–7) są wpisane w karty jako
reguły. Poniżej założenia przyjęte bez pytania (drobne, odwracalne).

| Nr | Karta | Pytanie albo założenie | Proponowana odpowiedź | Źródło (zdecyduj sam, luka bez pytania) |
|---|---|---|---|---|
| Z1 | W-79 | Wygląd mapy w oknie lokalizacji (brak w designie) | Mapa 100% szerokości okna, wysokość 240 px (telefon 200 px), pod polem adresu | luka bez pytania |
| Z2 | W-79 | Środek mapy bez pinezki | Polska (zoom 6); po „Znajdź na mapie” zoom 17 na znalezionym miejscu | luka bez pytania |
| Z3 | W-79 | Usunięcie pinezki | Przycisk „Usuń pinezkę” czyści współrzędne punktu | luka bez pytania |
| Z4 | W-80 | Nowe punkty trasy | Punkt trasy bierze współrzędne z lokalizacji odbiorcy; wyszukiwanie adresu tylko, gdy lokalizacja ich nie ma (zgodność wstecz) | luka bez pytania |
| Z5 | W-80 | Mapka w zleceniu w „Kompletacji” | Rozwijana „Pokaż na mapie” przy zleceniu z lokalizacją, domyślnie zwinięta | luka bez pytania |
| Z6 | W-81 | Wygląd widoku „Mapa punktów” (brak w designie) | Układ biurowy jak inne widoki administracji: nagłówek, filtr, mapa na pełną szerokość, wysokość 70% okna | luka bez pytania |

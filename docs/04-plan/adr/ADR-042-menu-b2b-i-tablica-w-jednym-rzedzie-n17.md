# ADR-042: Menu klienta B2B bez „Więcej” i tablica logistyki w jednym rzędzie

Status: proponowana
Data: 2026-12-20

## Kontekst

- ADR-032 pkt 6 i ADR-037: układ dotykowy (`UkladDotykowy.tsx`, punkt sprzedaży i klient B2B) ma
  najwyżej 5 pozycji (`POZYCJE_PASKA`), a nadmiar idzie do „Więcej”. Klient B2B ma 6 pozycji (z
  pozycją pomocniczą Koszyk i „Instrukcją”), więc Dostawy i Instrukcja są pod „Więcej” na telefonie
  i komputerze. Właściciel (2026-12-20, W-91): bez „Więcej” dla klienta B2B; POS bez zmian.
- Tablica logistyki (`LogisticsPickingQueue.tsx`, siatka `md:grid-cols-2 xl:grid-cols-3
  2xl:grid-cols-5`) ma 5 kolumn w rzędzie dopiero od 1536 px. Decyzja 3 + 2 z 2026-12-18 zastąpiona
  (W-90, wariant A, Z3).

## Decyzja

1. **Limit pozycji jako parametr układu.** `UkladDotykowy` przyjmuje opcjonalny limit pozycji paska
   (domyślnie 5 jak dziś); panel B2B (`B2BDashboard.tsx`) podaje 6, więc „Więcej” nie powstaje. Punkt
   sprzedaży bez zmian (W-91 R5). Szyna od 768 px pokazuje te same pozycje.
2. **Tablica w jednym rzędzie.** Kolumny w kontenerze przewijanym w bok
   (`overflow-x-auto`, dostępna nazwa „Tablica zamówień”, fokus klawiaturą), siatka 5 kolumn o
   szerokości `minmax(280px, 1fr)` (na szerokim ekranie równo rozciągnięte, nigdy węższe niż 280 px);
   poniżej 768 px kolumna ma 85% szerokości ekranu i przyciąganie (`scroll-snap`). Nagłówek strony i
   menu poza kontenerem (W-90 R3). Próg telefonu: < 768 px (`md` Tailwind), zamyka uwagę z review
   PR #239.
3. Bez nowych zależności; tylko klasy Tailwind i jeden parametr komponentu.

## Rozważane opcje

- **Limit 6 dla wszystkich układów dotykowych**: zmienia POS, czego właściciel nie chciał.
- **Ukrycie Koszyka w nagłówku**: 5 pozycji bez zmiany układu, ale zmienia nawigację klienta inaczej,
  niż zatwierdził właściciel (6 pozycji z Koszykiem).
- **Zwijana kolumna „Dostarczone”** (wariant B): odrzucona przez właściciela.

## Konsekwencje

- Na telefonie 360 px sześć pozycji paska ma ok. 60 px każda; etykiety zawijają się do dwóch linii (Z5,
  W-91/K4).
- Na 1024–1439 px tablica przewija się w bok zamiast łamać do drugiego rzędu.
- ADR-032 pkt 6 i ADR-037 obowiązują dalej z wyjątkiem limitu pozycji panelu B2B.
- Cofnięcie: przywrócenie klas siatki i domyślnego limitu (zmiana w dwóch plikach).

# ADR-012: Jedna migracja N3 zgodna wstecz, niestosowana w chmurze, i aktualizacja `katalog.sql`

Status: proponowana
Data: 2026-12-05

## Kontekst

- `AGENTS.md`, ADR-004 i ADR-009: migracje zgodne wstecz (expand/contract), istniejących plików migracji
  się nie zmienia. Ostatnia migracja w repo: `20261205122310_n2_dane_dla_kont_bez_roli.sql` (N2).
- Obszar ryzyka **Migracje bazy produkcyjnej** ma ocenę „do ustalenia”: migracje z repo trafiają do
  Lovable przez synchronizację GitHuba. Decyzja właściciela 2026-12-05: migracja N3 tylko lokalnie i w
  CI, stara baza w chmurze bez zmian.
- Frontend się nie zmienia; dzisiejsze hooki `src/` (mapy w kartach W-09, W-12, W-13) muszą działać na
  nowym schemacie dla wszystkich ról.
- `supabase/tests/katalog.sql` (po N2) utrwala listę polityk i funkcji `public`, granty funkcji oraz
  sumy md5: jedną sumę „reszty” i osobne sumy obiektów zmienionych w N2.

## Decyzja

1. **Jedna nowa migracja** `supabase/migrations/<znacznik>_n3_polityki_zapisu.sql`, znacznik UTC z
   chwili utworzenia (późniejszy niż `20261205122310`), w kolejności: `check_negative_stock` (ADR-011);
   `alter policy` `inventory_moves` (ADR-010 pkt 1); `drop policy if exists` dwóch polityk INSERT
   klienta (pkt 2–3); funkcje `private.straz_rezerwacji_klienta()` i `private.straz_odbiorcy_dostawy()`
   z `revoke all … from public` i `grant execute … to authenticated`, `drop trigger if exists` +
   `create trigger` (pkt 3–4); `alter policy` dwóch polityk raportów (pkt 5). Istniejące migracje i
   seed bez zmian. Migracja przechodzi ponowny `supabase db reset` (`create or replace`, `if exists`).
2. **Zgodność wstecz.** Migracja nie zmienia tabel, kolumn, sygnatur funkcji `public` ani nazw
   zostających polityk; zawęża tylko zapisy, których ekrany nie wykonują. Kolejność po N2 bez
   zależności: N3 nie dotyka obiektów N2 (polityk SELECT, `submit_b2b_order`, `get_b2b_availability`,
   grantów `profiles`); korzysta tylko ze schematu `private` z N2. Dowód: e2e wszystkich paneli i
   komórki ról zachowujących dostęp w `rls_macierz.sql`.
3. **`katalog.sql` tylko dla zmienianych obiektów.** Lista polityk `public` traci dokładnie „Clients
   create order items” i „Clients create reservations”; lista funkcji `public` i ich granty bez zmian
   (nowe funkcje są w `private`). Sumy md5: suma „reszty” liczona bez obiektów N3 (trzech polityk po
   `alter policy` i `check_negative_stock`) pozostaje równa sumie sprzed migracji N3; obiekty N3 mają
   osobne sumy w `set_eq` z komentarzem „N3, ADR-010/011”. Jeśli `katalog.sql` utrwala triggery tabel
   `public`, dochodzą dokładnie dwa nowe (`straz_rezerwacji_klienta`, `straz_odbiorcy_dostawy`). Sumy N2
   bez zmian.
4. **Dowody.** Job `baza`: `supabase db reset` od zera, pgTAP, `db lint` bez nowych błędów, `db
   advisors` bez nowych ostrzeżeń względem ostatniego przebiegu na `main` (porównanie w raporcie
   zadania); lokalnie `shctl db reset` i `shctl db test --projekt lodovato`.
5. **Chmura i Lovable.** Jak ADR-009 pkt 4: agenci nie stosują migracji poza lokalną bazą i CI i nie
   publikują w Lovable; propozycji zastosowania migracji w Lovable właściciel nie zatwierdza.

## Rozważane opcje

- **A. Jedna migracja z całą zmianą N3 (wybrana).** Jedna jednostka review i cofnięcia; jedno zadanie
  zmienia te same pliki testów (`rls_macierz.sql`, `rls_luki.sql`, `katalog.sql`).
- **B. Migracja per wymaganie (W-09–W-14).** Odrzucona: kilka zadań na tych samych plikach testów,
  konflikty.
- **C. Edycja migracji z Lovable, które tworzą polityki i funkcję stanu.** Odrzucona: łamie zasadę
  niezmieniania migracji i rozjeżdża repo z historią bazy w chmurze.

## Konsekwencje

- Stara baza w chmurze zachowuje luki N3 do zlecenia nowej bazy produkcyjnej (ryzyko przyjęte).
- Cofnięcie: nowa migracja odwracająca (ADR-010, ADR-011 „Cofnięcie”), bez edycji tej migracji po
  scaleniu.

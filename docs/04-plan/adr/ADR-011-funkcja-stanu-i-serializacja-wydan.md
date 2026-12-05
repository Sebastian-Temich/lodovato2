# ADR-011: Funkcja stanu jako SECURITY DEFINER i serializacja wydań tej samej partii (B-119, B-609)

Status: proponowana
Data: 2026-12-05

Granty EXECUTE (pkt 1 „Granty EXECUTE bez zmian”) i konsekwencja o ostrzeżeniu advisors zastąpione
przez [ADR-013](ADR-013-granty-funkcji-security-definer-n4.md) (N4, decyzja właściciela 2026-12-05).

## Kontekst

- `check_negative_stock()` (`20260414220306_prevent_negative_stock.sql`): `language plpgsql`, SECURITY
  INVOKER, bez `search_path`, w `public`; funkcja triggera `block_negative_stock` AFTER INSERT OR
  UPDATE FOR EACH ROW na `inventory_moves`. Liczy sumę ruchów partii w `from_location` przez RLS
  zapisującego: konto bez odczytu ruchów widzi stan 0 i wydaje ponad stan (B-119).
- Dwa równoległe wydania tej samej partii z tej samej lokalizacji liczą stan bez siebie nawzajem i
  razem schodzą poniżej zera (B-609, przeniesiony do N3, W-10). `safe_dispatch_move` blokuje istniejące
  wiersze `FOR UPDATE`, co nie chroni przed nowym wierszem drugiej transakcji.
- Po W-09 każda rola z prawem INSERT ruchów ma też SELECT ruchów, więc test B-119 nie może już dowodzić
  niezależności wydaniem klienta hurtowego.
- `supabase/tests/katalog.sql` utrwala granty funkcji `public` (PUBLIC, `anon`) i sumy md5 definicji;
  W-10/K2 wymaga, żeby wywołanie wprost przez `anon` i konto bez roli dalej kończyło się „trigger
  functions can only be called as triggers”.

## Decyzja

1. **`create or replace function public.check_negative_stock()`** z tą samą nazwą, sygnaturą i
   `returns trigger`, `language plpgsql`, **`security definer`**, **`set search_path = ''`**, wszystkie
   nazwy kwalifikowane (`public.inventory_moves`). Komunikat `Niewystarczający stan magazynowy (Partia:
   %, Lokalizacja: %)` i warunek `NEW.from_location is not null` bez zmian. Trigger `block_negative_stock`
   (AFTER, FOR EACH ROW) bez zmian. Granty EXECUTE bez zmian (`create or replace` je zachowuje), więc
   wywołanie wprost dalej kończy się błędem triggera (W-10/K2).
2. **Serializacja (B-609).** Na początku gałęzi `NEW.from_location is not null`, przed liczeniem sumy:
   `perform pg_advisory_xact_lock(hashtextextended('inventory_moves:' || NEW.batch_id::text || ':' ||
   NEW.from_location::text, 0))`. Blokada transakcyjna per para (partia, lokalizacja wydania), zwalniana
   przy końcu transakcji. Druga transakcja czeka na pierwszą; funkcja plpgsql jest VOLATILE, więc zapytanie
   o sumę po uzyskaniu blokady bierze nowy snapshot (READ COMMITTED, jak w PostgREST) i widzi zatwierdzony
   ruch pierwszej. Przychody (`to_location`) nie blokują: tylko zwiększają stan.
3. **Dlaczego advisory lock, nie blokada wiersza partii.** `select … from production_batches … for
   update` blokowałby też zmiany partii (`useUpdateBatchQuantity`) i wszystkie lokalizacje partii naraz;
   klucz (partia, lokalizacja) serializuje tylko wydania, które mogą się wykluczać. Kolizja skrótu
   powoduje najwyżej zbędne czekanie.
4. **Dowody.**
   - `rpc_triggery.sql`, testy z B-119 w nazwie, bez `todo`:
     (a) katalog: `prosecdef` = true i `proconfig` zawiera `search_path=""` dla `check_negative_stock`
     (W-10/K2); (b) `prosrc` zawiera `pg_advisory_xact_lock` (deterministyczny dowód serializacji);
     (c) wydanie 9999 szt. LOD-2026-9001 z Mroźni dla każdej z 7 ról z prawem zapisu → `P0001`
     „Niewystarczający stan magazynowy…” (W-10/K1); (d) niezależność od widoczności: w transakcji testu
     właściciel dodaje politykę `as restrictive for select to authenticated using (false)` na
     `inventory_moves`, a `warehouse` wydaje 9999 szt. → `P0001` (przy SECURITY INVOKER suma byłaby 0 i
     zapis by przeszedł); polityka znika z wycofaniem transakcji; (e) wywołanie wprost przez `anon` i
     `bez_roli` → „trigger functions can only be called as triggers” jak dziś.
   - `tests/integracja/` nowy plik z B-609 w nazwie (np. `wydania-wspolbieznosc-B-609.test.ts`, wzorzec
     `b2b-wspolbieznosc.test.ts`): fikstura kluczem `service_role` tworzy partię z N szt. w lokalizacji,
     dwie sesje `warehouse` (konto z seeda i drugie konto syntetyczne `@example.test`) wydają po N szt.
     przez `Promise.all`; dokładnie jedno wydanie przechodzi, drugie dostaje „Niewystarczający stan
     magazynowy”, suma ruchów partii w lokalizacji = 0; powtórzone co najmniej 5 razy w jednym
     przebiegu (W-10/K3); sprzątanie po teście.
   - Regresja: `rpc_safe_dispatch_move.sql`, `rpc_pos_inventory.sql`, e2e F-15/K3 i F-17 zielone
     (W-10/K4).

## Rozważane opcje

- **A. SECURITY DEFINER + `pg_advisory_xact_lock(partia, lokalizacja)` w triggerze (wybrana).** Jedna
  funkcja, bez nowych obiektów, działa dla zapisów wprost i przez RPC.
- **B. `select … for update` na wierszu `production_batches`.** Odrzucona: szersza blokada (wszystkie
  lokalizacje, zmiany partii), zależność od istnienia wiersza partii.
- **C. Poziom SERIALIZABLE dla zapisów ruchów.** Odrzucona: wymaga zmiany klienta i obsługi ponowień
  w `src/`.
- **D. Funkcja w `private` i przepięcie triggera.** Odrzucona: drop/create triggera i nowa nazwa bez
  korzyści; W-10/K2 opisuje funkcję w `public`.
- **E. B-609 w N7.** Odrzucona decyzją 2026-12-05 (ta sama funkcja i ta sama migracja).

## Konsekwencje

- Równoległe wydania tej samej partii z tej samej lokalizacji czekają na siebie (milisekundy); inne
  partie i lokalizacje bez zmian.
- Transakcja z kilkoma wydaniami różnych partii w różnej kolejności może trafić na zakleszczenie, które
  Postgres wykrywa i przerywa jedną transakcję błędem (ryzyko w planie; dziś takie operacje to głównie
  pojedyncze wydania, N7 porządkuje operacje wieloetapowe).
- Test współbieżności przez PostgREST jest probabilistyczny (wyścig nie musi wystąpić w każdym
  powtórzeniu); deterministyczna część dowodu to asercja katalogu (b) i test widoczności (d).
- Jeśli `db advisors` zgłosi nowe ostrzeżenie dla SECURITY DEFINER `check_negative_stock` wykonywalnej
  przez `anon`/`authenticated`, worker nie odbiera grantów (sprzeczne z W-10/K2), tylko eskaluje pytanie
  z propozycją: przyjąć ostrzeżenie jako znane (funkcja triggera nie da się wywołać wprost) i zapisać
  je w raporcie.
- Cofnięcie: nowa migracja z poprzednią treścią funkcji (INVOKER, bez blokady); testy B-119 wracają do
  `todo`, test B-609 do `test.fails`.

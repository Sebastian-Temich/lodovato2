-- N14 (issue #193, T56; ADR-036 pkt 6, ADR-031 pkt 1, 5; karta W-81): widok „Mapa punktów” w matrycy
-- uprawnień do widoków.
--
--   - wiersz ('admin.mapa_punktow', 'ceo'), dozwolony = true: Prezes widzi widok domyślnie, a administrator
--     może mu go wyłączyć na ekranie „Uprawnienia” (public.zapisz_uprawnienia_widokow przyjmuje tylko pary
--     istniejące w matrycy). Administrator jest poza matrycą i ma widok zawsze (ADR-031 pkt 1).
--   - rejestr src/lib/widoki.ts ma ten sam klucz; zgodność rejestru z migracjami n12 i n14 sprawdza
--     tests/jednostkowe/widoki-rejestr.test.ts (74 pary).
--
-- Granica: tabela, polityki, granty i funkcje matrycy bez zmian; tylko jeden nowy wiersz.
-- Zgodność wstecz (expand): stara wersja aplikacji nie zna klucza admin.mapa_punktow i go nie pokazuje;
-- ponowne zastosowanie nie zmienia wiersza (on conflict do nothing, także gdy administrator już go wyłączył).
--
-- Cofnięcie (nowa migracja, bez edycji tej):
--   delete from public.uprawnienia_widokow where widok = 'admin.mapa_punktow';
-- Migracja tylko lokalnie i w CI; nie jest stosowana w bazie w chmurze (ADR-031 pkt 11).

insert into public.uprawnienia_widokow (widok, rola, dozwolony) values
  ('admin.mapa_punktow', 'ceo', true)
on conflict (widok, rola) do nothing;

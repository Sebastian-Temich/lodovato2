-- Widok „Mapa punktów” w matrycy uprawnień (issue #193, T56; W-81, ADR-036 pkt 6, ADR-031 pkt 1, 3, 5).
--
--   - Migracja *_n14_widok_mapa_punktow.sql wstawia parę ('admin.mapa_punktow', 'ceo'), dozwolony = true;
--     żadnej innej pary dla tego widoku (administrator poza matrycą, pozostałe role bez danych panelu).
--   - Prezes widzi swój wiersz (nawigacja), administrator całą matrycę z nim.
--   - Administrator wyłącza Prezesowi widok funkcją zapisz_uprawnienia_widokow bez NIEDOZWOLONE (para jest
--     w matrycy), z wpisem historii; Prezes widzi potem dozwolony = false. Prezes nie może zapisać.
--   - Ponowne wstawienie pary (on conflict do nothing) nie zmienia wyłączonego wiersza.
--
-- Tożsamości (seed T2): admin …01, ceo …02, warehouse …04. Wszystko wycofane.
begin;
-- N17 (issue #242, ADR-041 pkt 2, 5): seed daje kontu …02 rolę admin; test sprawdza zachowanie bazy dla
-- wartości ceo (zostaje do kontrakcji), więc w tej transakcji konto …02 ma ceo (zapis jako postgres).
update public.user_roles set role = 'ceo' where user_id = 'a0000000-0000-4000-8000-000000000002';
select plan(9);

-- Zapytanie jako tożsamość (rola Postgres + request.jwt.claims, jak PostgREST): pierwsza kolumna
-- pierwszego wiersza jako tekst albo 'blad:SQLSTATE:komunikat'. Zmiany w środku są wycofane.
create function pg_temp.jako(_uid uuid, _sql text) returns text language plpgsql as $$
declare
  _wynik text;
  _stan text;
  _komunikat text;
  _szczegoly text;
begin
  begin
    perform set_config('request.jwt.claims', json_build_object('sub', _uid, 'role', 'authenticated')::text, true);
    perform set_config('role', 'authenticated', true);
    execute _sql into _wynik;
    raise exception using errcode = 'PT001', message = 'jako-koniec', detail = coalesce(_wynik, '<null>');
  exception when others then
    get stacked diagnostics _stan = returned_sqlstate, _komunikat = message_text, _szczegoly = pg_exception_detail;
    if _stan = 'PT001' then
      return _szczegoly;
    end if;
    return 'blad:' || _stan || ':' || _komunikat;
  end;
end
$$;

-- Migracja: dokładnie jedna para widoku, Prezes, włączona.
select set_eq(
  $$select rola::text, dozwolony from public.uprawnienia_widokow where widok = 'admin.mapa_punktow'$$,
  $$values ('ceo', true)$$,
  'W-81/ADR-036 pkt 6: matryca ma parę (admin.mapa_punktow, ceo) z dozwolony = true i żadnej innej dla widoku'
);

-- Odczyt: Prezes widzi swój wiersz, administrator też; rola bez panelu administracji nie.
select is(
  pg_temp.jako('a0000000-0000-4000-8000-000000000002',
    $q$select dozwolony::text from public.uprawnienia_widokow where widok = 'admin.mapa_punktow'$q$),
  'true',
  'W-81/K1: Prezes widzi widok admin.mapa_punktow jako dozwolony (własny wiersz matrycy)'
);
select is(
  pg_temp.jako('a0000000-0000-4000-8000-000000000001',
    $q$select count(*)::text from public.uprawnienia_widokow where widok = 'admin.mapa_punktow'$q$),
  '1',
  'administrator widzi wiersz admin.mapa_punktow w matrycy (ekran „Uprawnienia”)'
);
select is(
  pg_temp.jako('a0000000-0000-4000-8000-000000000004',
    $q$select count(*)::text from public.uprawnienia_widokow where widok = 'admin.mapa_punktow'$q$),
  '0',
  'warehouse nie widzi wiersza admin.mapa_punktow (tylko wiersze własnej roli)'
);

-- Prezes nie zapisuje matrycy (K5 W-69).
select is(
  pg_temp.jako('a0000000-0000-4000-8000-000000000002',
    $q$select public.zapisz_uprawnienia_widokow('[{"widok":"admin.mapa_punktow","rola":"ceo","dozwolony":false}]'::jsonb, 0)::text$q$),
  'blad:42501:NOT_AUTHORIZED',
  'Prezes nie może wyłączyć sobie widoku (NOT_AUTHORIZED)'
);

-- Administrator wyłącza widok Prezesowi: bez NIEDOZWOLONE, jedna zmiana i wpis historii.
select set_config('n14.wersja_przed', (select coalesce(max(id), 0)::text from public.uprawnienia_widokow_historia), true);
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
set local role authenticated;
select lives_ok(
  format($$select set_config('n14.wynik', public.zapisz_uprawnienia_widokow(
            '[{"widok":"admin.mapa_punktow","rola":"ceo","dozwolony":false}]'::jsonb, %s)::text, true)$$,
         current_setting('n14.wersja_przed')),
  'W-81/ADR-036 pkt 6: administrator wyłącza Prezesowi admin.mapa_punktow przez zapisz_uprawnienia_widokow bez NIEDOZWOLONE'
);
reset role;

select is(
  (current_setting('n14.wynik')::jsonb ->> 'zmienione') || ';' ||
    (select string_agg(widok || '|' || rola::text || '|' || stara::text || '>' || nowa::text, ',')
       from public.uprawnienia_widokow_historia where id > current_setting('n14.wersja_przed')::bigint),
  '1;admin.mapa_punktow|ceo|true>false',
  'zapis administratora: zmienione = 1 i jeden wpis historii (true → false)'
);
select is(
  pg_temp.jako('a0000000-0000-4000-8000-000000000002',
    $q$select dozwolony::text from public.uprawnienia_widokow where widok = 'admin.mapa_punktow'$q$),
  'false',
  'Prezes widzi wyłączony widok admin.mapa_punktow (menu go ukryje)'
);

-- Ponowne wstawienie pary z migracji nie nadpisuje decyzji administratora.
insert into public.uprawnienia_widokow (widok, rola, dozwolony) values ('admin.mapa_punktow', 'ceo', true)
on conflict (widok, rola) do nothing;
select is(
  (select dozwolony from public.uprawnienia_widokow where widok = 'admin.mapa_punktow' and rola = 'ceo'),
  false,
  'on conflict do nothing: ponowne zastosowanie wstawienia nie zmienia wyłączonego wiersza'
);

select * from finish();
rollback;

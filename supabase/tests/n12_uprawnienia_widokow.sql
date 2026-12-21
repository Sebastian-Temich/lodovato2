-- Matryca uprawnień do widoków (issue #118, T34, N12; ADR-031 pkt 1–4, 9; karta W-69, scenariusz O-6).
--
-- K1: 73 dozwolone pary z ADR-031 pkt 1, wszystkie włączone, brak innych par i roli admin; od T56
-- (#193, ADR-036 pkt 6) plus para ('admin.mapa_punktow', 'ceo') z migracji n14: 74 pary, 43 widoki.
-- Odczyt: admin wszystko; ceo, production_manager, warehouse, logistics, driver, pos_leader, b2b_client
-- tylko wiersze własnej roli; konto bez roli i anon nic; historia tylko admin.
-- K5: zapis i wersja tylko admin (każda inna rola, w tym ceo, NOT_AUTHORIZED); INSERT, UPDATE i DELETE
-- na obu tabelach odrzucone dla każdej roli aplikacji. K6: 3 zmiany → 3 wpisy historii (kto, kiedy,
-- widok, rola, stara, nowa); UPDATE i DELETE historii odrzucone. K8: para spoza R4 i rola admin →
-- NIEDOZWOLONE, nic nie zapisane. Zła wersja → KONFLIKT_WERSJI; zmiany równe bieżącym → zmienione: 0.
-- Konflikt dwóch administratorów przez API i granica RLS danych (K7, K10):
-- tests/integracja/uprawnienia-widokow.test.ts.
--
-- Tożsamości (seed T2): admin …01, ceo …02, production_manager …03, warehouse …04, logistics …05,
-- driver …06, pos_leader …07, b2b_client …08, bez_roli …09; anon bez sesji.
begin;
-- N17 (issue #242, ADR-041 pkt 2, 5): seed daje kontu …02 rolę admin; test sprawdza zachowanie bazy dla
-- wartości ceo (zostaje do kontrakcji), więc w tej transakcji konto …02 ma ceo (zapis jako postgres).
update public.user_roles set role = 'ceo' where user_id = 'a0000000-0000-4000-8000-000000000002';
select plan(47);

create function pg_temp.uid(_kto text) returns uuid language sql immutable as $$
  select (case _kto
    when 'admin' then 'a0000000-0000-4000-8000-000000000001'
    when 'ceo' then 'a0000000-0000-4000-8000-000000000002'
    when 'production_manager' then 'a0000000-0000-4000-8000-000000000003'
    when 'warehouse' then 'a0000000-0000-4000-8000-000000000004'
    when 'logistics' then 'a0000000-0000-4000-8000-000000000005'
    when 'driver' then 'a0000000-0000-4000-8000-000000000006'
    when 'pos_leader' then 'a0000000-0000-4000-8000-000000000007'
    when 'b2b_client' then 'a0000000-0000-4000-8000-000000000008'
    when 'bez_roli' then 'a0000000-0000-4000-8000-000000000009'
  end)::uuid
$$;

-- Zapytanie jako tożsamość (rola Postgres + request.jwt.claims, jak PostgREST). Wynik: pierwsza kolumna
-- pierwszego wiersza jako tekst albo 'blad:SQLSTATE:komunikat'. Zmiany są zawsze wycofane.
create function pg_temp.jako(_kto text, _sql text) returns text language plpgsql as $$
declare
  _wynik text;
  _stan text;
  _komunikat text;
  _szczegoly text;
begin
  begin
    if _kto = 'anon' then
      perform set_config('request.jwt.claims', '{"role":"anon"}', true);
      perform set_config('role', 'anon', true);
    else
      perform set_config('request.jwt.claims',
        json_build_object('sub', pg_temp.uid(_kto), 'role', 'authenticated')::text, true);
      perform set_config('role', 'authenticated', true);
    end if;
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

create temp table tozsamosci (lp int, kto text);
insert into tozsamosci values
  (1, 'admin'), (2, 'ceo'), (3, 'production_manager'), (4, 'warehouse'), (5, 'logistics'),
  (6, 'driver'), (7, 'pos_leader'), (8, 'b2b_client'), (9, 'bez_roli'), (10, 'anon');

-- ---------------------------------------------------------------------------------------------
-- K1: wartości startowe (ADR-031 pkt 1, R4, R5).
-- ---------------------------------------------------------------------------------------------
select is((select count(*)::int from public.uprawnienia_widokow), 74, 'W-69/K1: matryca ma 74 pary (widok, rola)');
select is((select count(*)::int from public.uprawnienia_widokow where not dozwolony), 0,
  'W-69/K1 R5: wszystkie 74 pary włączone (dzisiejsze uprawnienia)');
select is((select count(distinct widok)::int from public.uprawnienia_widokow), 43,
  'W-69/K1: 43 widoki w matrycy (bez admin.uprawnienia)');
select set_eq(
  $$select widok, rola::text from public.uprawnienia_widokow$$,
  $$select z.panel || '.' || z.zakladka, r.rola
    from (values
      ('admin', 'pulpit'), ('admin', 'zamowienia_b2b'), ('admin', 'zamowienia_pos'), ('admin', 'trasy'),
      ('admin', 'mroznia'), ('admin', 'stan_pos'), ('admin', 'stan_globalny'), ('admin', 'magazyn_suchy'),
      ('admin', 'produkty'), ('admin', 'lokalizacje'), ('admin', 'mapa_punktow'), ('admin', 'alokacje'), ('admin', 'dziennik'),
      ('admin', 'korekty'), ('admin', 'bezpieczenstwo'), ('admin', 'porzadkowanie'), ('admin', 'uzytkownicy'),
      ('admin', 'konfiguracja_pos'),
      ('produkcja', 'zasilenie'), ('produkcja', 'mroznia'), ('produkcja', 'smaki'), ('produkcja', 'historia'),
      ('magazyn', 'stan'), ('magazyn', 'wydanie'), ('magazyn', 'zwroty'), ('magazyn', 'straty'),
      ('logistyka', 'pulpit'), ('logistyka', 'kompletacja'), ('logistyka', 'auto'), ('logistyka', 'trasy'),
      ('logistyka', 'zwroty'), ('logistyka', 'mroznia'),
      ('pos', 'start'), ('pos', 'stan'), ('pos', 'inwentaryzacja'), ('pos', 'dostawy'), ('pos', 'braki'),
      ('pos', 'magazyn_suchy'), ('pos', 'historia'),
      ('b2b', 'start'), ('b2b', 'katalog'), ('b2b', 'zamowienia'), ('b2b', 'dostawy')) z(panel, zakladka)
    join (values
      ('admin', 'ceo'),
      ('produkcja', 'production_manager'), ('produkcja', 'ceo'),
      ('magazyn', 'warehouse'), ('magazyn', 'ceo'),
      ('logistyka', 'logistics'), ('logistyka', 'driver'), ('logistyka', 'ceo'),
      ('pos', 'pos_leader'), ('pos', 'ceo'),
      ('b2b', 'b2b_client'), ('b2b', 'ceo')) r(panel, rola) on r.panel = z.panel$$,
  'W-69/K1 R4: pary matrycy to dokładnie dozwolone pary z ADR-031 pkt 1 (żadnej spoza R4)'
);
select is((select count(*)::int from public.uprawnienia_widokow where rola = 'admin' or widok = 'admin.uprawnienia'), 0,
  'W-69/K1 R1: brak wierszy roli admin i widoku admin.uprawnienia');
select throws_ok(
  $$insert into public.uprawnienia_widokow (widok, rola) values ('admin.uprawnienia', 'admin')$$,
  '23514', null,
  'ADR-031 pkt 2: CHECK uprawnienia_widokow_bez_admina odrzuca rolę admin (także właścicielowi bazy)'
);
select throws_ok(
  $$insert into public.uprawnienia_widokow (widok, rola) values ('Magazyn-Straty', 'warehouse')$$,
  '23514', null,
  'ADR-031 pkt 2: CHECK uprawnienia_widokow_klucz odrzuca klucz spoza formatu panel.zakladka'
);

-- ---------------------------------------------------------------------------------------------
-- Odczyt matrycy dla każdej tożsamości (ADR-031 pkt 2, 9): liczba wierszy | role widocznych wierszy.
-- ---------------------------------------------------------------------------------------------
create function pg_temp.odczyt(_kto text) returns text language sql as $$
  select pg_temp.jako(_kto, $q$select count(*)::text || '|' || coalesce(string_agg(distinct rola::text, ',' order by rola::text), '')
                               from public.uprawnienia_widokow$q$)
$$;
select is(pg_temp.odczyt('admin'), '74|b2b_client,ceo,driver,logistics,pos_leader,production_manager,warehouse',
  'odczyt: admin widzi całą matrycę');
select is(pg_temp.odczyt('ceo'), '43|ceo', 'odczyt: ceo widzi tylko 43 wiersze roli ceo');
select is(pg_temp.odczyt('production_manager'), '4|production_manager', 'odczyt: production_manager widzi tylko własne 4 wiersze');
select is(pg_temp.odczyt('warehouse'), '4|warehouse', 'odczyt: warehouse widzi tylko własne 4 wiersze');
select is(pg_temp.odczyt('logistics'), '6|logistics', 'odczyt: logistics widzi tylko własne 6 wierszy');
select is(pg_temp.odczyt('driver'), '6|driver', 'odczyt: driver widzi tylko własne 6 wierszy');
select is(pg_temp.odczyt('pos_leader'), '7|pos_leader', 'odczyt: pos_leader widzi tylko własne 7 wierszy');
select is(pg_temp.odczyt('b2b_client'), '4|b2b_client', 'odczyt: b2b_client widzi tylko własne 4 wiersze');
select is(pg_temp.odczyt('bez_roli'), '0|', 'odczyt: konto bez roli nie widzi żadnego wiersza');
select is(pg_temp.odczyt('anon'), 'blad:42501:permission denied for table uprawnienia_widokow',
  'odczyt: anon bez SELECT na matrycy');

-- ---------------------------------------------------------------------------------------------
-- K5: zapis i wersja tylko administrator (ADR-031 pkt 3; także ceo dostaje odmowę).
-- ---------------------------------------------------------------------------------------------
select is(
  (select array_agg(pg_temp.jako(t.kto,
     $q$select public.zapisz_uprawnienia_widokow('[{"widok":"magazyn.straty","rola":"warehouse","dozwolony":false}]'::jsonb, 0)::text$q$)
     order by t.lp)
   from tozsamosci t where t.kto <> 'admin'),
  array['blad:42501:NOT_AUTHORIZED', 'blad:42501:NOT_AUTHORIZED', 'blad:42501:NOT_AUTHORIZED',
        'blad:42501:NOT_AUTHORIZED', 'blad:42501:NOT_AUTHORIZED', 'blad:42501:NOT_AUTHORIZED',
        'blad:42501:NOT_AUTHORIZED', 'blad:42501:NOT_AUTHORIZED',
        'blad:42501:permission denied for function zapisz_uprawnienia_widokow'],
  'W-69/K5: zapisz_uprawnienia_widokow dla ceo, production_manager, warehouse, logistics, driver, pos_leader, b2b_client i konta bez roli → NOT_AUTHORIZED; anon bez EXECUTE'
);
select is(
  (select array_agg(pg_temp.jako(t.kto, $q$select public.wersja_uprawnien_widokow()::text$q$) order by t.lp)
   from tozsamosci t where t.kto <> 'admin'),
  array['blad:42501:NOT_AUTHORIZED', 'blad:42501:NOT_AUTHORIZED', 'blad:42501:NOT_AUTHORIZED',
        'blad:42501:NOT_AUTHORIZED', 'blad:42501:NOT_AUTHORIZED', 'blad:42501:NOT_AUTHORIZED',
        'blad:42501:NOT_AUTHORIZED', 'blad:42501:NOT_AUTHORIZED',
        'blad:42501:permission denied for function wersja_uprawnien_widokow'],
  'ADR-031 pkt 3: wersja_uprawnien_widokow tylko dla administratora (pozostali NOT_AUTHORIZED, anon bez EXECUTE)'
);

-- ---------------------------------------------------------------------------------------------
-- K6, K7, K8: zapis administratora.
-- ---------------------------------------------------------------------------------------------
select set_config('n12.wersja_przed', (select coalesce(max(id), 0)::text from public.uprawnienia_widokow_historia), true);

select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
set local role authenticated;

select is(public.wersja_uprawnien_widokow(), current_setting('n12.wersja_przed')::bigint,
  'ADR-031 pkt 3: wersja_uprawnien_widokow dla administratora = coalesce(max(id), 0) historii');

-- K6: 3 zmiany w jednym zapisie.
select set_config('n12.wynik', public.zapisz_uprawnienia_widokow(
  '[{"widok":"magazyn.straty","rola":"warehouse","dozwolony":false},
    {"widok":"pos.historia","rola":"pos_leader","dozwolony":false},
    {"widok":"admin.uzytkownicy","rola":"ceo","dozwolony":false}]'::jsonb,
  current_setting('n12.wersja_przed')::bigint)::text, true);

-- Zmiany równe bieżącym (podwójne kliknięcie, ponowienie ze starą wersją) → zmienione: 0, bez konfliktu.
select set_config('n12.wynik_bez_zmian', public.zapisz_uprawnienia_widokow(
  '[{"widok":"magazyn.straty","rola":"warehouse","dozwolony":false},
    {"widok":"magazyn.stan","rola":"warehouse","dozwolony":true}]'::jsonb,
  current_setting('n12.wersja_przed')::bigint)::text, true);

-- Zła wersja → KONFLIKT_WERSJI.
select throws_ok(
  format($$select public.zapisz_uprawnienia_widokow('[{"widok":"magazyn.zwroty","rola":"warehouse","dozwolony":false}]'::jsonb, %s)$$,
         current_setting('n12.wersja_przed')),
  'P0001', 'KONFLIKT_WERSJI',
  'W-69/K7: zapis z nieaktualną wersją → KONFLIKT_WERSJI'
);

-- K8: para spoza R4, rola admin i inne pozycje spoza matrycy → NIEDOZWOLONE.
select throws_ok(
  $$select public.zapisz_uprawnienia_widokow('[{"widok":"magazyn.stan","rola":"production_manager","dozwolony":true}]'::jsonb, 0)$$,
  '22023', 'NIEDOZWOLONE',
  'W-69/K8: para spoza R4 (magazyn × production_manager) → NIEDOZWOLONE'
);
select throws_ok(
  $$select public.zapisz_uprawnienia_widokow('[{"widok":"admin.pulpit","rola":"admin","dozwolony":false}]'::jsonb, 0)$$,
  '22023', 'NIEDOZWOLONE',
  'W-69/K8: rola admin → NIEDOZWOLONE'
);
select throws_ok(
  $$select public.zapisz_uprawnienia_widokow('[{"widok":"magazyn.wydanie","rola":"warehouse","dozwolony":false},
                                              {"widok":"produkcja.smaki","rola":"warehouse","dozwolony":true}]'::jsonb,
                                            public.wersja_uprawnien_widokow())$$,
  '22023', 'NIEDOZWOLONE',
  'W-69/K8: zapis z poprawną pozycją i parą spoza R4 → NIEDOZWOLONE dla całego zapisu'
);
select throws_ok(
  $$select public.zapisz_uprawnienia_widokow('[{"widok":"magazyn.nieznany","rola":"warehouse","dozwolony":false}]'::jsonb, 0)$$,
  '22023', 'NIEDOZWOLONE',
  'W-69/K8: widok spoza matrycy → NIEDOZWOLONE'
);
select throws_ok(
  $$select public.zapisz_uprawnienia_widokow('{"widok":"magazyn.stan","rola":"warehouse","dozwolony":false}'::jsonb, 0)$$,
  '22023', 'NIEDOZWOLONE',
  'ADR-031 pkt 3: _zmiany nie jest tablicą → NIEDOZWOLONE'
);
select throws_ok(
  $$select public.zapisz_uprawnienia_widokow('[{"widok":"magazyn.stan","rola":"warehouse","dozwolony":"nie"}]'::jsonb, 0)$$,
  '22023', 'NIEDOZWOLONE',
  'ADR-031 pkt 3: dozwolony nie jest wartością logiczną → NIEDOZWOLONE'
);
select throws_ok(
  $$select public.zapisz_uprawnienia_widokow('[{"widok":"magazyn.stan","rola":"warehouse","dozwolony":false},
                                              {"widok":"magazyn.stan","rola":"warehouse","dozwolony":true}]'::jsonb,
                                            public.wersja_uprawnien_widokow())$$,
  '22023', 'NIEDOZWOLONE',
  'ADR-031 pkt 3: ta sama para dwa razy w jednym zapisie → NIEDOZWOLONE'
);

reset role;

select is((current_setting('n12.wynik')::jsonb ->> 'zmienione')::int, 3, 'W-69/K6: zapis 3 zmian → zmienione: 3');
select is((current_setting('n12.wynik')::jsonb ->> 'wersja')::bigint,
  (select max(id) from public.uprawnienia_widokow_historia),
  'ADR-031 pkt 3: wynik zapisu podaje nową wersję = max(id) historii');
select set_eq(
  $$select widok, rola::text, stara, nowa from public.uprawnienia_widokow_historia
    where id > current_setting('n12.wersja_przed')::bigint$$,
  $$values ('magazyn.straty', 'warehouse', true, false),
           ('pos.historia', 'pos_leader', true, false),
           ('admin.uzytkownicy', 'ceo', true, false)$$,
  'W-69/K6: 3 wpisy historii z widokiem, rolą, starą i nową wartością (po żadnym z odrzuconych zapisów nic nie przybyło)'
);
select is(
  (select array[count(*)::int,
                count(*) filter (where kto = 'a0000000-0000-4000-8000-000000000001' and kiedy = now())::int]
   from public.uprawnienia_widokow_historia where id > current_setting('n12.wersja_przed')::bigint),
  array[3, 3],
  'W-69/K6: każdy wpis historii ma kto = administrator i kiedy = chwila zapisu'
);
select set_eq(
  $$select widok, rola::text from public.uprawnienia_widokow where not dozwolony$$,
  $$values ('magazyn.straty', 'warehouse'), ('pos.historia', 'pos_leader'), ('admin.uzytkownicy', 'ceo')$$,
  'R6: zapis zmienił dokładnie 3 pola; wyłączone są tylko one (odrzucone zapisy nic nie zmieniły)'
);
select is(current_setting('n12.wynik_bez_zmian')::jsonb,
  jsonb_build_object('wersja', (select max(id) from public.uprawnienia_widokow_historia), 'zmienione', 0),
  'ADR-031 pkt 3: zmiany równe bieżącym → {wersja: bieżąca, zmienione: 0} bez sprawdzania wersji');
select is((select count(*)::int from public.uprawnienia_widokow_historia
           where id > current_setting('n12.wersja_przed')::bigint), 3,
  'ADR-031 pkt 3: zapis bez zmian nie dopisuje historii');
select is((select dozwolony from public.uprawnienia_widokow where widok = 'magazyn.zwroty' and rola = 'warehouse'), true,
  'W-69/K7: po KONFLIKT_WERSJI pole magazyn.zwroty × warehouse bez zmian');
select is((select dozwolony from public.uprawnienia_widokow where widok = 'magazyn.wydanie' and rola = 'warehouse'), true,
  'W-69/K8: po NIEDOZWOLONE poprawna pozycja tego samego zapisu (magazyn.wydanie × warehouse) bez zmian');
select is((select count(*)::int from public.uprawnienia_widokow where widok = 'magazyn.stan' and rola = 'production_manager'), 0,
  'W-69/K8 R4: para magazyn × production_manager nadal nie istnieje');
select is((select dozwolony from public.uprawnienia_widokow where widok = 'magazyn.stan' and rola = 'warehouse'), true,
  'ADR-031 pkt 3: po odrzuconej zduplikowanej parze magazyn.stan × warehouse bez zmian');

-- ---------------------------------------------------------------------------------------------
-- Historia: odczyt tylko admin (ADR-031 pkt 2); matryca po zmianie widoczna dla roli (nawigacja).
-- ---------------------------------------------------------------------------------------------
select is(
  (select array_agg(pg_temp.jako(t.kto, $q$select count(*)::text from public.uprawnienia_widokow_historia$q$) order by t.lp)
   from tozsamosci t),
  array[(select count(*)::text from public.uprawnienia_widokow_historia), '0', '0', '0', '0', '0', '0', '0', '0',
        'blad:42501:permission denied for table uprawnienia_widokow_historia'],
  'odczyt historii: admin widzi wszystkie wpisy; ceo i pozostałe role oraz konto bez roli nic; anon bez SELECT'
);
select is(
  pg_temp.jako('warehouse', $q$select string_agg(widok || '=' || dozwolony::text, ',' order by widok)
                              from public.uprawnienia_widokow$q$),
  'magazyn.stan=true,magazyn.straty=false,magazyn.wydanie=true,magazyn.zwroty=true',
  'odczyt: warehouse widzi wyłączenie magazyn.straty we własnych wierszach'
);

-- ---------------------------------------------------------------------------------------------
-- K5, K6: INSERT, UPDATE i DELETE na obu tabelach odrzucone dla każdej roli aplikacji (bez grantów).
-- ---------------------------------------------------------------------------------------------
create function pg_temp.zapis_tabeli(_sql text) returns text[] language sql as $$
  select array_agg(pg_temp.jako(t.kto, _sql) order by t.lp) from tozsamosci t
$$;
select is(
  pg_temp.zapis_tabeli($q$insert into public.uprawnienia_widokow (widok, rola) values ('magazyn.stan', 'production_manager') returning 'zapisano'$q$),
  array_fill('blad:42501:permission denied for table uprawnienia_widokow'::text, array[10]),
  'W-69/K5: INSERT do uprawnienia_widokow odrzucony dla admin, ceo, 6 ról, konta bez roli i anon'
);
select is(
  pg_temp.zapis_tabeli($q$update public.uprawnienia_widokow set dozwolony = false returning 'zapisano'$q$),
  array_fill('blad:42501:permission denied for table uprawnienia_widokow'::text, array[10]),
  'W-69/K5: UPDATE uprawnienia_widokow odrzucony dla każdej roli aplikacji'
);
select is(
  pg_temp.zapis_tabeli($q$delete from public.uprawnienia_widokow returning 'zapisano'$q$),
  array_fill('blad:42501:permission denied for table uprawnienia_widokow'::text, array[10]),
  'W-69/K5: DELETE z uprawnienia_widokow odrzucony dla każdej roli aplikacji'
);
select is(
  pg_temp.zapis_tabeli($q$insert into public.uprawnienia_widokow_historia (widok, rola, stara, nowa) values ('magazyn.stan', 'warehouse', true, false) returning 'zapisano'$q$),
  array_fill('blad:42501:permission denied for table uprawnienia_widokow_historia'::text, array[10]),
  'W-69/K5: INSERT do historii odrzucony dla każdej roli aplikacji (wpisy tylko z funkcji zapisu)'
);
select is(
  pg_temp.zapis_tabeli($q$update public.uprawnienia_widokow_historia set nowa = not nowa returning 'zapisano'$q$),
  array_fill('blad:42501:permission denied for table uprawnienia_widokow_historia'::text, array[10]),
  'W-69/K6: UPDATE historii odrzucony dla każdej roli aplikacji'
);
select is(
  pg_temp.zapis_tabeli($q$delete from public.uprawnienia_widokow_historia returning 'zapisano'$q$),
  array_fill('blad:42501:permission denied for table uprawnienia_widokow_historia'::text, array[10]),
  'W-69/K6: DELETE z historii odrzucony dla każdej roli aplikacji'
);

select * from finish();
rollback;

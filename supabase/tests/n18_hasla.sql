-- N18 (issue #260, T75): hasło tymczasowe i blokada w bazie, zakładanie kont tylko ze zgodą.
-- ADR-043 pkt 1–3, 7, 8, 10; karty W-93 (K2, K6) i W-92 (K2, część bazy). Nazwy asercji mają kryterium.
--
--   - K6: po migracji od zera 8 kont technicznych (20260423124558) ma hasło tymczasowe, konta seeda nie,
--     poza jednym kontem testowym z hasłem tymczasowym.
--   - K2: konto każdej roli z hasłem tymczasowym nie ma dostępu do żadnej tabeli public z RLS (SELECT,
--     INSERT, UPDATE, DELETE) ani do RPC z kontrolą roli; po haslo_zakoncz_zmiane wynik każdej próby jest
--     taki jak przed oznaczeniem.
--   - Blokada: token sprzed sesje_wazne_od, granica pełnej sekundy, brak iat, brak wiersza stanu, brak uid,
--     pytanie has_role o inne konto; stan_mojego_hasla.
--   - Granty: RPC tylko dla service_role, tabele private bez zapisu z API.
--   - Straż zakładania kont: istnieje i przepuszcza postgres. Odrzucenie wstawienia z Supabase Auth bez
--     zgody i zużycie zgody sprawdzają testy integracyjne (session_user nie da się zmienić w pgTAP).
--
-- Tożsamości (seed T2): admin …01, ceo …02 (rola ceo nadana w tej transakcji), production_manager …03,
-- warehouse …04, logistics …05, driver …06, pos_leader …07, b2b_client …08, bez_roli …09.
begin;
select no_plan();

-- ---------------------------------------------------------------------------------------------
-- K6 na danych z migracji i seeda (przed fiksturami).
-- ---------------------------------------------------------------------------------------------
select is(
  (select array[count(*)::int, count(*) filter (where s.haslo_tymczasowe)::int]
     from auth.users u join private.stan_hasla s on s.user_id = u.id
    where u.email like 'konto-techniczne-%@example.test'),
  array[8, 8],
  'W-93/K6: 8 kont technicznych z migracji 20260423124558 ma po migracji N18 hasło tymczasowe'
);
select is(
  (select array[count(*)::int, count(*) filter (where s.haslo_tymczasowe)::int]
     from auth.users u join private.stan_hasla s on s.user_id = u.id
    where u.id between 'a0000000-0000-4000-8000-000000000001' and 'a0000000-0000-4000-8000-000000000009'),
  array[9, 0],
  'W-93/K6, ADR-043 pkt 8: 9 kont z seeda ma wiersz stanu i nie ma hasła tymczasowego'
);
select is(
  (select array_agg(s.user_id::text) from private.stan_hasla s join auth.users u on u.id = s.user_id
    where s.haslo_tymczasowe and u.email not like 'konto-techniczne-%'),
  array['a0000000-0000-4000-8000-000000000010'],
  'ADR-043 pkt 8: jedyne konto seeda z hasłem tymczasowym to konto testowe …10'
);
select is(
  (select count(*)::int from auth.users u where not exists (select 1 from private.stan_hasla s where s.user_id = u.id)),
  0,
  'ADR-043 pkt 1: każde konto ma wiersz stanu hasła'
);

-- Ta sama funkcja, którą woła migracja: konto bez wiersza staje się tymczasowe, istniejące wiersze bez zmian.
delete from private.stan_hasla where user_id = 'a0000000-0000-4000-8000-000000000009';
select is(private.oznacz_istniejace_konta(), 1, 'W-93/K6: oznacz_istniejace_konta dopisuje tylko konto bez wiersza');
select is(
  (select array_agg(haslo_tymczasowe order by user_id) from private.stan_hasla
    where user_id in ('a0000000-0000-4000-8000-000000000008', 'a0000000-0000-4000-8000-000000000009')),
  array[false, true],
  'W-93/K6: konto bez wiersza dostaje hasło tymczasowe, konto z wierszem zostaje bez zmian'
);
select is(private.oznacz_istniejace_konta(), 0, 'ADR-043 pkt 7: ponowne wywołanie bez zmian');
update private.stan_hasla set haslo_tymczasowe = false where user_id = 'a0000000-0000-4000-8000-000000000009';

-- ---------------------------------------------------------------------------------------------
-- Pomocnicze. Rola ceo dla konta …02: baza dalej ją zna (ADR-041 pkt 3), jak w rls_macierz.sql.
-- ---------------------------------------------------------------------------------------------
update public.user_roles set role = 'ceo' where user_id = 'a0000000-0000-4000-8000-000000000002';

create temp table tozsamosci (kto text primary key, uid uuid);
insert into tozsamosci values
  ('admin', 'a0000000-0000-4000-8000-000000000001'),
  ('ceo', 'a0000000-0000-4000-8000-000000000002'),
  ('production_manager', 'a0000000-0000-4000-8000-000000000003'),
  ('warehouse', 'a0000000-0000-4000-8000-000000000004'),
  ('logistics', 'a0000000-0000-4000-8000-000000000005'),
  ('driver', 'a0000000-0000-4000-8000-000000000006'),
  ('pos_leader', 'a0000000-0000-4000-8000-000000000007'),
  ('b2b_client', 'a0000000-0000-4000-8000-000000000008'),
  ('bez_roli', 'a0000000-0000-4000-8000-000000000009');

create function pg_temp.uid(_kto text) returns uuid language sql stable as $$
  select uid from tozsamosci where kto = _kto
$$;

-- Chwila `_przesuniecie` od sesje_wazne_od konta jako iat (pełne sekundy, jak w tokenie Supabase Auth).
create function pg_temp.iat(_kto text, _przesuniecie interval) returns bigint language sql stable as $$
  select floor(extract(epoch from sesje_wazne_od + _przesuniecie))::bigint
  from private.stan_hasla where user_id = pg_temp.uid(_kto)
$$;

-- Zapytanie jako tożsamość w podtransakcji zawsze wycofanej. Wynik: 'ok:N' (N = liczba wierszy instrukcji),
-- 'ok:WARTOŚĆ' (_wartosc = true: pierwsza kolumna jako tekst) albo 'blad:SQLSTATE:komunikat'.
create function pg_temp.proba(_kto text, _sql text, _wartosc boolean default false, _iat bigint default null)
returns text language plpgsql as $$
declare
  _uid uuid := pg_temp.uid(_kto);
  _n bigint;
  _w text;
  _stan text;
  _komunikat text;
  _szczegoly text;
begin
  begin
    if _kto in ('anon', 'service_role') then
      perform set_config('request.jwt.claims', json_build_object('role', _kto)::text, true);
      perform set_config('role', _kto, true);
    else
      perform set_config('request.jwt.claims', json_strip_nulls(
        json_build_object('sub', _uid, 'role', 'authenticated', 'iat', _iat))::text, true);
      perform set_config('role', 'authenticated', true);
    end if;
    if _wartosc then
      execute _sql into _w;
    else
      execute _sql;
      get diagnostics _n = row_count;
      _w := _n::text;
    end if;
    raise exception using errcode = 'PT001', message = 'proba-koniec', detail = coalesce(_w, 'null');
  exception when others then
    get stacked diagnostics _stan = returned_sqlstate, _komunikat = message_text, _szczegoly = pg_exception_detail;
    if _stan = 'PT001' then
      return 'ok:' || _szczegoly;
    end if;
    return 'blad:' || _stan || ':' || _komunikat;
  end;
end
$$;

-- ---------------------------------------------------------------------------------------------
-- K2: próby na każdej tabeli public z RLS, dla każdej roli. INSERT z wartościami domyślnymi: RLS
-- (WITH CHECK) działa przed ograniczeniami tabeli, więc odmowa RLS to 42501, a błąd ograniczenia
-- (np. 23502) znaczy, że RLS przepuścił. UPDATE bez zmiany wartości na kolumnie, którą authenticated może
-- zmieniać (albo pierwszej kolumnie, gdy nie ma prawa do żadnej: 42501).
-- ---------------------------------------------------------------------------------------------
create temp table proby (lp serial, rodzaj text, cel text, sql text);
insert into proby (rodzaj, cel, sql)
select o.rodzaj, t.tabela,
       case o.rodzaj
         when 'SELECT' then format('select 1 from public.%I', t.tabela)
         when 'INSERT' then format('insert into public.%I default values', t.tabela)
         when 'UPDATE' then format('update public.%1$I set %2$I = %2$I', t.tabela, t.kolumna)
         when 'DELETE' then format('delete from public.%I', t.tabela)
       end
from (
  select c.relname::text as tabela,
         (select a.attname from pg_attribute a
           where a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped and a.attgenerated = ''
           order by has_column_privilege('authenticated', c.oid, a.attnum, 'UPDATE') desc,
                    a.attname in ('id', 'user_id'), a.attnum
           limit 1)::text as kolumna
  from pg_class c
  where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' and c.relrowsecurity
) t
cross join unnest(array['SELECT', 'INSERT', 'UPDATE', 'DELETE']) o(rodzaj);
-- Wyzwalacz nadaj_numer_partii (przed RLS) wymaga istniejącego smaku; stałe id, bo zablokowane konto nie
-- odczyta go podzapytaniem.
update proby set sql = format('insert into public.production_batches (flavor_id, quantity) values (%L, 1)',
                              (select id from public.flavors where slug = 'mango'))
  where rodzaj = 'INSERT' and cel = 'production_batches';

-- Dane do sprawdzenia zapisu z prawdziwymi wartościami (sondy z rls_macierz.sql) i RPC z kontrolą roli.
insert into proby (rodzaj, cel, sql) values
  ('ZAPIS', 'flavors', $q$insert into public.flavors (slug, name) values ('n18-proba', 'Próba N18')$q$),
  ('ZAPIS', 'inventory_moves', $q$insert into public.inventory_moves (batch_id, to_location, quantity, type, created_by) values ('d0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000002', 1, 'correction', auth.uid())$q$),
  ('ZAPIS', 'b2b_orders', $q$insert into public.b2b_orders (client_id, status) values (auth.uid(), 'submitted')$q$),
  ('ZAPIS', 'transfer_orders', $q$insert into public.transfer_orders (recipient_type, recipient_name, created_by) values ('pos', 'Próba N18', auth.uid())$q$),
  ('ZAPIS', 'dry_stock_reports', $q$insert into public.dry_stock_reports (location_id, created_by) values ('b0000000-0000-4000-8000-000000000002', auth.uid())$q$),
  ('ZAPIS', 'profiles', $q$update public.profiles set name = name where user_id = auth.uid()$q$),
  ('RPC', 'wersja_uprawnien_widokow', $q$select public.wersja_uprawnien_widokow()$q$),
  ('RPC', 'lista_kierowcow', $q$select * from public.lista_kierowcow()$q$),
  ('RPC', 'get_pos_live_shortages', $q$select * from public.get_pos_live_shortages('b0000000-0000-4000-8000-000000000002')$q$),
  ('RPC', 'get_b2b_availability', $q$select * from public.get_b2b_availability()$q$),
  ('RPC', 'verify_employee_pin', $q$select public.verify_employee_pin('b0000000-0000-4000-8000-000000000002', '0000')$q$),
  ('RPC', 'zarejestruj_partie', format('select public.zarejestruj_partie(%L, 1)',
    (select id from public.flavors where slug = 'mango'))),
  ('RPC', 'adjust_freezer_stock', format('select public.adjust_freezer_stock(%L, %L, %L, 1, %L)',
    (select id from public.flavors where slug = 'mango'), 'full', 'delta', 'Próba N18')),
  ('RPC', 'submit_b2b_order', format('select public.submit_b2b_order(%L::jsonb, %L, null, null)',
    jsonb_build_array(jsonb_build_object('flavor_id', (select flavor_id from public.b2b_allocations order by id limit 1), 'quantity', 1)), 'n18'));

create temp table wyniki (faza text, kto text, lp int, wynik text);
create function pg_temp.zmierz(_faza text, _kto text, _iat bigint default null) returns void language sql as $$
  insert into wyniki select _faza, _kto, p.lp, pg_temp.proba(_kto, p.sql, false, _iat) from proby p
$$;

-- Dostęp: objęty co najmniej jeden wiersz albo błąd inny niż odmowa uprawnień. RPC odmawia błędem 42501,
-- NOT_AUTHORIZED albo pustym wynikiem.
create function pg_temp.ma_dostep(_wynik text) returns boolean language sql immutable as $$
  select not (_wynik = 'ok:0' or _wynik like 'blad:42501:%' or _wynik ~ '^blad:[0-9A-Z]{5}:NOT_AUTHORIZED')
$$;

select pg_temp.zmierz('przed', kto) from tozsamosci;
-- Oznaczenie i zakończenie przez RPC, jako service_role (jak edge functions).
create function pg_temp.serwis(_funkcja text, _argument text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '{"role":"service_role"}', true);
  set local role service_role;
  execute format('select public.%I(%L)', _funkcja, _argument);
  reset role;
  perform set_config('request.jwt.claims', '', true);
end
$$;
select pg_temp.serwis('haslo_oznacz_tymczasowe', uid::text) from tozsamosci;
select pg_temp.zmierz('tymczasowe', kto) from tozsamosci;
select pg_temp.serwis('haslo_zakoncz_zmiane', uid::text) from tozsamosci;
select pg_temp.zmierz('po', kto) from tozsamosci;

select is(
  (select count(distinct cel)::int from proby where rodzaj = 'SELECT'),
  (select count(*)::int from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and relrowsecurity),
  'W-93/K2: próby obejmują każdą tabelę public z RLS'
);
select is(
  (select coalesce(array_agg(format('%s %s: %s', p.rodzaj, p.cel, w.wynik) order by p.lp), '{}')
     from wyniki w join proby p using (lp)
    where w.faza = 'tymczasowe' and w.kto = t.kto and pg_temp.ma_dostep(w.wynik)),
  '{}'::text[],
  format('W-93/K2 (negatywny): %s z hasłem tymczasowym bez dostępu do żadnej tabeli i RPC', t.kto)
) from tozsamosci t order by t.kto;
select is(
  (select coalesce(array_agg(format('%s %s: %s -> %s', p.rodzaj, p.cel, a.wynik, b.wynik) order by p.lp), '{}')
     from wyniki a join wyniki b on b.lp = a.lp and b.kto = a.kto and b.faza = 'po' join proby p on p.lp = a.lp
    where a.faza = 'przed' and a.kto = t.kto and a.wynik is distinct from b.wynik),
  '{}'::text[],
  format('W-93/K2 (pozytywny): %s po haslo_zakoncz_zmiane ma dostęp jak przed oznaczeniem', t.kto)
) from tozsamosci t order by t.kto;
-- Próby nie są puste: każda rola miała przed oznaczeniem dostęp do odczytu i do właściwego RPC.
select ok(
  (select count(*) from wyniki w join proby p using (lp)
    where w.faza = 'przed' and w.kto = t.kto and p.rodzaj = 'SELECT' and pg_temp.ma_dostep(w.wynik))
    >= case t.kto when 'bez_roli' then 1 else 10 end,
  format('W-93/K2: %s przed oznaczeniem czyta dane (próby mierzą dostęp)', t.kto)
) from tozsamosci t order by t.kto;
select ok(
  (select pg_temp.ma_dostep(w.wynik) from wyniki w join proby p using (lp)
    where w.faza = 'po' and w.kto = x.kto and p.rodzaj = 'RPC' and p.cel = x.rpc),
  format('W-93/K2 (pozytywny): %s po haslo_zakoncz_zmiane wykonuje %s', x.kto, x.rpc)
) from (values
  ('admin', 'wersja_uprawnien_widokow'), ('ceo', 'lista_kierowcow'), ('production_manager', 'zarejestruj_partie'),
  ('warehouse', 'lista_kierowcow'), ('logistics', 'lista_kierowcow'), ('driver', 'lista_kierowcow'),
  ('pos_leader', 'get_pos_live_shortages'), ('b2b_client', 'submit_b2b_order')
) x(kto, rpc);

-- RPC SECURITY DEFINER omija polityki restrykcyjne, więc blokada działa tylko przez pomocniki. Nowa taka
-- funkcja bez pomocnika czerwieni test. is_b2b_client_for_location mówi tylko, czy konto jest przypisane do
-- lokalizacji, a RPC łączą ją z has_role; stan_mojego_hasla ma działać przy blokadzie.
select set_eq(
  $$select p.proname::text from pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.prosecdef and p.prorettype <> 'trigger'::regtype
      and has_function_privilege('authenticated', p.oid, 'EXECUTE')
      and p.prosrc !~ '(has_role|is_admin_or_ceo|is_pos_leader_for_location|has_any_role|ma_uprawnienia_logistyki|sesja_zablokowana)\s*\('$$,
  array['is_b2b_client_for_location', 'stan_mojego_hasla'],
  'W-93/K2: każda funkcja SECURITY DEFINER z API sprawdza wołającego pomocnikiem z blokadą (poza dwiema opisanymi)'
);

-- ---------------------------------------------------------------------------------------------
-- Pomocniki ról i świeżość tokenu (ADR-043 pkt 2).
-- ---------------------------------------------------------------------------------------------
-- Wynik pięciu pomocników dla wołającego: has_role | is_admin_or_ceo | is_pos_leader_for_location |
-- has_any_role | ma_uprawnienia_logistyki.
create function pg_temp.pomocniki(_kto text, _iat bigint default null) returns text language sql as $$
  select pg_temp.proba(_kto, format($q$select concat_ws('|', public.has_role(auth.uid(), %L), public.is_admin_or_ceo(auth.uid()),
    public.is_pos_leader_for_location(auth.uid(), 'b0000000-0000-4000-8000-000000000002'),
    private.has_any_role(), private.ma_uprawnienia_logistyki(auth.uid()))$q$, _kto), true, _iat)
$$;
select is(pg_temp.pomocniki('admin'), 'ok:t|t|f|t|f', 'ADR-043 pkt 2: pomocniki ról dla administratora bez blokady');
select is(pg_temp.pomocniki('pos_leader'), 'ok:t|f|t|t|f', 'ADR-043 pkt 2: pomocniki ról dla kierownika punktu bez blokady');
select is(pg_temp.pomocniki('driver'), 'ok:t|f|f|t|t', 'ADR-043 pkt 2: pomocniki ról dla kierowcy bez blokady');
select is(pg_temp.pomocniki('admin', pg_temp.iat('admin', '-1 second')), 'ok:f|f|f|f|f',
  'W-93/K2: token administratora z iat sprzed sesje_wazne_od: wszystkie pomocniki false');
select is(pg_temp.pomocniki('pos_leader', pg_temp.iat('pos_leader', '-1 hour')), 'ok:f|f|f|f|f',
  'W-93/K2: stary token kierownika punktu: wszystkie pomocniki false');
select is(pg_temp.pomocniki('driver', pg_temp.iat('driver', '-1 hour')), 'ok:f|f|f|f|f',
  'W-93/K2: stary token kierowcy: wszystkie pomocniki false');
select is(pg_temp.pomocniki('admin', pg_temp.iat('admin', '0')), 'ok:t|t|f|t|f',
  'ADR-043 pkt 2: token wydany w tej samej sekundzie co zmiana hasła jest ważny');

select pg_temp.zmierz('stary_token', 'admin', pg_temp.iat('admin', '-1 second'));
select is(
  (select coalesce(array_agg(format('%s %s: %s', p.rodzaj, p.cel, w.wynik) order by p.lp), '{}')
     from wyniki w join proby p using (lp) where w.faza = 'stary_token' and pg_temp.ma_dostep(w.wynik)),
  '{}'::text[],
  'W-93/K2: token sprzed sesje_wazne_od (hasło własne) bez dostępu do żadnej tabeli i RPC'
);

create function pg_temp.blokada(_kto text, _iat bigint default null) returns text language sql as $$
  select pg_temp.proba(_kto, 'select public.czy_sesja_zablokowana()', true, _iat)
$$;
create function pg_temp.stan(_kto text, _iat bigint default null) returns text language sql as $$
  select pg_temp.proba(_kto, $q$select haslo_tymczasowe || '|' || token_aktualny from public.stan_mojego_hasla()$q$, true, _iat)
$$;
select is(pg_temp.blokada('warehouse'), 'ok:false', 'ADR-043 pkt 2: brak iat w tokenie: porównanie pominięte, sesja niezablokowana');
select is(pg_temp.stan('warehouse'), 'ok:false|true', 'ADR-043 pkt 2: stan_mojego_hasla bez iat: hasło własne, token aktualny');
select is(pg_temp.stan('warehouse', pg_temp.iat('warehouse', '-1 second')), 'ok:false|false',
  'ADR-043 pkt 2: stan_mojego_hasla: hasło własne, stary token');

select pg_temp.serwis('haslo_oznacz_tymczasowe', pg_temp.uid('driver')::text);
select is(pg_temp.stan('driver', pg_temp.iat('driver', '-1 second')), 'ok:true|false',
  'ADR-043 pkt 2: stan_mojego_hasla konta tymczasowego ze starym iat: token_aktualny false');
select is(pg_temp.stan('driver', pg_temp.iat('driver', '1 second')), 'ok:true|true',
  'ADR-043 pkt 2: stan_mojego_hasla konta tymczasowego ze świeżym iat: token_aktualny true');
select is(pg_temp.blokada('driver', pg_temp.iat('driver', '1 second')), 'ok:true',
  'W-93/K2: konto tymczasowe ze świeżym tokenem jest zablokowane');
select is(
  pg_temp.proba('admin', format($q$select public.has_role(%L, 'driver')$q$, pg_temp.uid('driver')), true),
  'ok:true',
  'ADR-043 pkt 2: has_role o inne konto (kierowca z hasłem tymczasowym) działa jak dotąd'
);
select is(
  pg_temp.proba('logistics', format($q$select count(*) from public.lista_kierowcow() where user_id = %L$q$, pg_temp.uid('driver')), true),
  'ok:1',
  'ADR-043 pkt 2: lista kierowców pokazuje kierowcę z hasłem tymczasowym'
);

delete from private.stan_hasla where user_id = pg_temp.uid('warehouse');
select is(pg_temp.blokada('warehouse'), 'ok:true', 'ADR-043 pkt 2: brak wiersza stanu: sesja zablokowana');
select is(pg_temp.stan('warehouse'), 'ok:true|false', 'ADR-043 pkt 2: stan_mojego_hasla bez wiersza stanu: odmowa w obu polach');
select is(
  pg_temp.proba('warehouse', 'select 1 from public.flavors'), 'ok:0',
  'ADR-043 pkt 2: konto bez wiersza stanu nie czyta danych'
);

-- Brak auth.uid(): anon i service_role nie są zablokowane.
select set_config('request.jwt.claims', '{"role":"service_role"}', true);
select is(private.sesja_zablokowana(), false, 'ADR-043 pkt 2: service_role (bez uid) niezablokowana');
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is(private.sesja_zablokowana(), false, 'ADR-043 pkt 2: anon (bez uid) niezablokowany');
select set_config('request.jwt.claims', '', true);

-- ---------------------------------------------------------------------------------------------
-- RPC zmiany stanu: skutki.
-- ---------------------------------------------------------------------------------------------
update private.stan_hasla set sesje_wazne_od = now() - interval '1 day', zmieniono_o = null
  where user_id = pg_temp.uid('b2b_client');
select pg_temp.serwis('haslo_oznacz_tymczasowe', pg_temp.uid('b2b_client')::text);
select is(
  (select array[haslo_tymczasowe, sesje_wazne_od = now(), zmieniono_o is null] from private.stan_hasla
    where user_id = pg_temp.uid('b2b_client')),
  array[true, true, true],
  'ADR-043 pkt 1, 6: haslo_oznacz_tymczasowe ustawia stan i unieważnia wcześniejsze tokeny'
);
update private.stan_hasla set sesje_wazne_od = now() - interval '1 day' where user_id = pg_temp.uid('b2b_client');
select pg_temp.serwis('haslo_zakoncz_zmiane', pg_temp.uid('b2b_client')::text);
select is(
  (select array[haslo_tymczasowe, sesje_wazne_od = now(), zmieniono_o = now()] from private.stan_hasla
    where user_id = pg_temp.uid('b2b_client')),
  array[false, true, true],
  'ADR-043 pkt 1: haslo_zakoncz_zmiane zdejmuje stan, unieważnia wcześniejsze tokeny i zapisuje czas zmiany'
);

insert into auth.sessions (id, user_id, created_at, updated_at) values
  ('18180000-0000-4000-8000-0000000000a1', pg_temp.uid('b2b_client'), now(), now()),
  ('18180000-0000-4000-8000-0000000000a2', pg_temp.uid('admin'), now(), now());
insert into auth.refresh_tokens (token, user_id, session_id, revoked, created_at, updated_at) values
  ('n18-token-klienta', pg_temp.uid('b2b_client')::text, '18180000-0000-4000-8000-0000000000a1', false, now(), now());
select pg_temp.serwis('konto_usun_sesje', pg_temp.uid('b2b_client')::text);
select is(
  array[
    (select count(*)::int from auth.sessions where user_id = pg_temp.uid('b2b_client')),
    (select count(*)::int from auth.refresh_tokens where token = 'n18-token-klienta'),
    (select count(*)::int from auth.sessions where id = '18180000-0000-4000-8000-0000000000a2')],
  array[0, 0, 1],
  'ADR-043 pkt 1: konto_usun_sesje usuwa sesje i tokeny odświeżania tylko wskazanego konta'
);

select pg_temp.serwis('konto_zgoda_zalozenia', '  Nowe.Konto@Example.test ');
select is(
  (select array_agg(email || '|' || (wazna_do = now() + interval '5 minutes')::text) from private.zgody_zalozenia),
  array['nowe.konto@example.test|true'],
  'ADR-043 pkt 3: zgoda na adres małymi literami, ważna 5 minut'
);
select pg_temp.serwis('konto_zgoda_zalozenia', 'nowe.konto@example.test');
select is((select count(*)::int from private.zgody_zalozenia), 1, 'ADR-043 pkt 3: ponowna zgoda na ten sam adres odnawia wiersz');
select pg_temp.serwis('konto_cofnij_zgode', 'NOWE.konto@example.test');
select is((select count(*)::int from private.zgody_zalozenia), 0, 'ADR-043 pkt 3: konto_cofnij_zgode usuwa zgodę');
select throws_ok($$select private.konto_zgoda_zalozenia('  ')$$, '22023', null, 'ADR-043 pkt 3: zgoda bez adresu odrzucona');

-- ---------------------------------------------------------------------------------------------
-- Granty (ADR-043 pkt 1, test negatywny).
-- ---------------------------------------------------------------------------------------------
create temp table rpc_serwisowe (nazwa text, argument text);
insert into rpc_serwisowe values
  ('haslo_oznacz_tymczasowe', 'a0000000-0000-4000-8000-000000000001'),
  ('haslo_zakoncz_zmiane', 'a0000000-0000-4000-8000-000000000001'),
  ('konto_usun_sesje', 'a0000000-0000-4000-8000-000000000001'),
  ('konto_zgoda_zalozenia', 'obcy@example.test'),
  ('konto_cofnij_zgode', 'obcy@example.test');
select is(
  pg_temp.proba(k.kto, format('select public.%I(%L)', r.nazwa, r.argument)),
  'blad:42501:permission denied for function ' || r.nazwa,
  format('ADR-043 pkt 1 (negatywny): %s jako %s: brak EXECUTE', r.nazwa, k.kto)
) from rpc_serwisowe r cross join (values ('anon'), ('admin')) k(kto) order by r.nazwa, k.kto;
select is(
  pg_temp.proba('admin', format('select private.%I(%L)', r.nazwa, r.argument)),
  'blad:42501:permission denied for function ' || r.nazwa,
  format('ADR-043 pkt 1 (negatywny): private.%s jako authenticated: brak EXECUTE', r.nazwa)
) from rpc_serwisowe r order by r.nazwa;
select is(
  pg_temp.proba('anon', format('select * from public.%I()', f)),
  'blad:42501:permission denied for function ' || f,
  format('ADR-043 pkt 2 (negatywny): %s jako anon: brak EXECUTE', f)
) from unnest(array['czy_sesja_zablokowana', 'stan_mojego_hasla']) f;
select is(
  (select coalesce(array_agg(format('%s %s %s', r, t, p) order by r, t, p), '{}')
     from unnest(array['anon', 'authenticated', 'service_role']) r
     cross join unnest(array['private.stan_hasla', 'private.zgody_zalozenia']) t
     cross join unnest(array['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE']) p
    where has_table_privilege(r, t, p)),
  '{}'::text[],
  'ADR-043 pkt 1 (negatywny): role API bez żadnych praw do private.stan_hasla i private.zgody_zalozenia'
);
select is(
  pg_temp.proba('admin', $q$update private.stan_hasla set haslo_tymczasowe = false$q$),
  'blad:42501:permission denied for table stan_hasla',
  'ADR-043 pkt 1 (negatywny): authenticated nie zapisze private.stan_hasla'
);
select is(
  pg_temp.proba('admin', $q$insert into private.zgody_zalozenia (email, wazna_do) values ('obcy@example.test', now() + interval '1 day')$q$),
  'blad:42501:permission denied for table zgody_zalozenia',
  'ADR-043 pkt 3 (negatywny): authenticated nie zapisze private.zgody_zalozenia'
);

-- ---------------------------------------------------------------------------------------------
-- Straż zakładania kont i wiersz stanu dla wstawienia postgres (ADR-043 pkt 1, 3).
-- ---------------------------------------------------------------------------------------------
select is(
  (select array_agg(t.tgname || '|' || pg_get_triggerdef(t.oid) order by t.tgname) from pg_trigger t
    where t.tgrelid = 'auth.users'::regclass and t.tgname in ('straz_zakladania_kont', 'zaloz_stan_hasla')
      and t.tgenabled = 'O'),
  array[
    'straz_zakladania_kont|CREATE TRIGGER straz_zakladania_kont BEFORE INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION private.straz_zakladania_kont()',
    'zaloz_stan_hasla|CREATE TRIGGER zaloz_stan_hasla AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION private.zaloz_stan_hasla()'],
  'ADR-043 pkt 1, 3: wyzwalacze auth.users straz_zakladania_kont i zaloz_stan_hasla istnieją i są włączone'
);
select lives_ok(
  $$insert into auth.users (instance_id, id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
    values ('00000000-0000-0000-0000-000000000000', '18180000-0000-4000-8000-000000000001', 'authenticated', 'authenticated',
            'n18-postgres@example.test', '{"provider":"email","providers":["email"]}', '{"name":"Fikstura N18"}', now(), now())$$,
  'ADR-043 pkt 3: wstawienie konta jako postgres bez zgody przechodzi'
);
select is(
  (select haslo_tymczasowe from private.stan_hasla where user_id = '18180000-0000-4000-8000-000000000001'),
  false,
  'ADR-043 pkt 1: konto wstawione jako postgres nie jest tymczasowe'
);
delete from auth.users where id = '18180000-0000-4000-8000-000000000001';
select is(
  (select count(*)::int from private.stan_hasla where user_id = '18180000-0000-4000-8000-000000000001'),
  0,
  'ADR-043 pkt 1: usunięcie konta usuwa wiersz stanu'
);

select * from finish();
rollback;

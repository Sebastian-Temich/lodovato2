-- RPC zamówień B2B (issue #10, T3; analiza: „RPC i triggery”; ADR-003 pkt 2).
--
-- submit_b2b_order (SECURITY DEFINER): sprawdza tylko zalogowanie, nie rolę b2b_client, i pomija
-- b2b_allocations (🟡). get_b2b_availability (SECURITY DEFINER): GRANT dla authenticated bez REVOKE
-- z PUBLIC, więc wywołuje go anon (🟡). Każda funkcja: anon, zalogowany bez roli, właściwa rola.
-- Luki jako todo z B-1NN (docs/07-realizacja/T-10.md).
begin;

create function pg_temp.uid(_kto text) returns uuid language sql immutable as $$
  select (case _kto
    when 'b2b_client' then 'a0000000-0000-4000-8000-000000000008'
    when 'bez_roli' then 'a0000000-0000-4000-8000-000000000009'
  end)::uuid
$$;

create function pg_temp.wartosc(_kto text, _sql text) returns text language plpgsql as $$
declare
  _w text;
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
    execute _sql into _w;
    raise exception using errcode = 'PT001', message = 'proba-koniec', detail = coalesce(_w, '<null>');
  exception when others then
    get stacked diagnostics _stan = returned_sqlstate, _komunikat = message_text, _szczegoly = pg_exception_detail;
    if _stan = 'PT001' then
      return 'ok:' || _szczegoly;
    end if;
    return 'blad:' || _stan || ':' || _komunikat;
  end;
end
$$;

-- Zamówienie N szt. Śmietanki (smak B2B, widoczność 15, alokacja klienta 10 na tydzień).
-- flavor_id jest wstawiany jako literał, wyliczony przed zmianą roli (anon nie widzi flavors, więc
-- podzapytanie w treści wywołania dałoby NULL i błąd NOT_FOUND zamiast odmowy dostępu).
create function pg_temp.zamowienie(_ilosc int) returns text language sql as $$
  select format(
    $q$select public.submit_b2b_order(jsonb_build_array(jsonb_build_object('flavor_id', %L::uuid, 'quantity', %s)), 'rls-test', current_date + 1, null)::text$q$,
    (select id from public.flavors where slug = 'smietanka'), _ilosc)
$$;

-- Odmowa dostępu do funkcji: brak EXECUTE (42501) albo odmowa z kontroli w treści (P0001 z
-- komunikatem o zalogowaniu lub uprawnieniach). Inny błąd (np. NOT_FOUND, OVERBOOK) nie jest odmową.
create function pg_temp.odmowa(_wynik text, _funkcja text) returns boolean language sql immutable as $$
  select _wynik ~ ('^blad:(42501:permission denied for function ' || _funkcja
    || '|P0001:(Not authenticated|NOT_AUTHENTICATED|Not authorized.*|NOT_AUTHORIZED.*))$')
$$;

select plan(9);

-- Argumenty wywołania są poprawne: właściciel bazy (bez RLS) widzi smak B2B.
select isnt(
  (select id from public.flavors where slug = 'smietanka' and is_b2b_available),
  null,
  'fikstura: Śmietanka istnieje i jest dostępna w B2B (zamówienia nie padają na NOT_FOUND)'
);

-- submit_b2b_order
select is(
  pg_temp.wartosc('anon', pg_temp.zamowienie(1)),
  'blad:P0001:Not authenticated',
  'submit_b2b_order: anon nie składa zamówienia (Not authenticated)'
);
select todo('B-113', 1);
select ok(
  pg_temp.odmowa(pg_temp.wartosc('bez_roli', pg_temp.zamowienie(1)), 'submit_b2b_order'),
  'B-113: submit_b2b_order odmawia zalogowanemu bez roli b2b_client'
);
select ok(
  pg_temp.wartosc('b2b_client', pg_temp.zamowienie(1)) like 'ok:{"order_id": %',
  'submit_b2b_order: klient B2B składa zamówienie (F-25)'
);
select ok(
  pg_temp.wartosc('b2b_client', pg_temp.zamowienie(100)) like 'blad:P0001:OVERBOOK:%',
  'submit_b2b_order: zamówienie ponad dostępność daje OVERBOOK'
);
select todo('B-114', 1);
-- Po naprawie oczekiwany błąd biznesowy o alokacji (P0001 z „alloc”/„alokac” w komunikacie), a nie
-- dowolny błąd.
select ok(
  pg_temp.wartosc('b2b_client', pg_temp.zamowienie(11)) ~* '^blad:P0001:.*(alloc|alokac)',
  'B-114: submit_b2b_order odmawia zamówienia ponad alokację klienta (Śmietanka 10 na tydzień)'
);

-- get_b2b_availability
select todo('B-117', 1);
select is(
  pg_temp.wartosc('anon', $q$select count(*)::text from public.get_b2b_availability()$q$),
  'blad:42501:permission denied for function get_b2b_availability',
  'B-117: anon nie ma EXECUTE na get_b2b_availability'
);
select todo('B-110', 1);
select ok(
  pg_temp.wartosc('bez_roli', $q$select count(*)::text from public.get_b2b_availability()$q$) = 'ok:0'
    or pg_temp.odmowa(pg_temp.wartosc('bez_roli', $q$select count(*)::text from public.get_b2b_availability()$q$), 'get_b2b_availability'),
  'B-110: zalogowany bez roli nie widzi dostępności B2B (pusty wynik albo odmowa)'
);
select ok(
  pg_temp.wartosc('b2b_client', $q$select count(*)::text from public.get_b2b_availability()$q$) ~ '^ok:[1-9]',
  'get_b2b_availability: klient B2B widzi dostępność smaków B2B (F-25)'
);

select * from finish();
rollback;

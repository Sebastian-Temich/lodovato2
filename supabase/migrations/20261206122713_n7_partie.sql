-- N7 (issue #67, T16): partie i korekty mroźni w jednej operacji z numerem z bazy. ADR-022 (operacje
-- wieloetapowe w funkcjach bazy SECURITY INVOKER), ADR-023 (numer partii nadawany w bazie: licznik
-- smaku i dnia, trigger, partie techniczne ADJ-), ADR-024 pkt 1 (migracja _n7_partie.sql).
--
-- Zgodność wstecz: bez nowych tabel, kolumn, indeksów i polityk; istniejące polityki, seed i dane bez
-- zmian. Dodaje dwie funkcje w private (licznik numeru partii, funkcja triggera), trigger BEFORE INSERT
-- na production_batches i dwie funkcje operacji w public (SECURITY INVOKER). Funkcje korekt
-- adjust_freezer_stock i adjust_freezer_inventory_bulk: create or replace z tą samą sygnaturą, typem
-- wyniku, SECURITY DEFINER, search_path i kontrolą wywołującego z N4; granty z N4 zostają (create or
-- replace ich nie zmienia). Stara wersja ekranu działa: zapis partii wprost z numerem LOD-… przechodzi,
-- a baza nadaje własny numer (ADR-023 pkt 2, W-34 Z3). Istniejące numery partii zostają (W-34 R4).
-- Ponowne `supabase db reset` przechodzi (`create or replace`, `drop trigger if exists`).
--
-- Migracja tylko lokalnie i w CI: agenci nie stosują jej w chmurze i nie publikują w Lovable (ADR-024
-- pkt 9).
--
-- Cofnięcie (ADR-024 pkt 7): nowa migracja z
--   drop function if exists public.zmien_ilosc_partii(uuid, integer);
--   drop function if exists public.zarejestruj_partie(uuid, integer, text, numeric, text);
--   drop trigger if exists nadaj_numer_partii on public.production_batches;
--   drop function if exists private.nadaj_numer_partii();
--   treść public.adjust_freezer_stock z migracji 20260423114825_e78f902b-…sql (create or replace, przed
--   drop function private.nastepny_numer_partii);
--   drop function if exists private.nastepny_numer_partii(uuid, text);
-- Nadane numery zostają; ekran po cofnięciu zapisuje partię zapisem zapasowym (PGRST202). Tej migracji
-- nie edytuje się po scaleniu.

-- ---------------------------------------------------------------------------------------------
-- (a) Licznik numeru partii (ADR-023 pkt 1): RRRRMMDD-slug-NN (dzień w Europe/Warsaw, skrót smaku,
-- kolejny numer smaku w dniu od 01; setna partia ma trzy cyfry), z przedrostkiem '' albo 'ADJ-'.
-- Jeden licznik dla partii i partii technicznych korekt. Blokada doradcza transakcji na (smak, dzień)
-- szereguje równoległe rejestracje; jest ponownie wchodząca, więc dwa numery w jednej transakcji to
-- -01 i -02. SECURITY DEFINER: widzi wszystkie partie niezależnie od RLS wołającego; schemat private
-- nie jest wystawiony w API. Zapytanie licznika bez indeksu (ADR-023, „Konsekwencje”; EXPLAIN w raporcie
-- T-67.md): baza ma collation en_US.UTF-8, więc indeks unikalny batch_number nie obsługuje wyszukiwania
-- po przedrostku.
-- ---------------------------------------------------------------------------------------------
create or replace function private.nastepny_numer_partii(_flavor_id uuid, _prefiks text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  _dzien date := (now() at time zone 'Europe/Warsaw')::date;
  _slug text;
  _rdzen text;
  _nr bigint;
begin
  if _prefiks is null or _prefiks not in ('', 'ADJ-') then
    raise exception 'Nieprawidłowy przedrostek numeru partii' using errcode = '22023';
  end if;

  select f.slug into _slug from public.flavors f where f.id = _flavor_id;
  if _slug is null then
    raise exception 'Nieznany smak' using errcode = 'P0001';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('numer_partii:' || _flavor_id::text || ':' || _dzien::text, 0));

  _rdzen := to_char(_dzien, 'YYYYMMDD') || '-' || _slug || '-';

  select coalesce(max(x.nr::bigint), 0) + 1 into _nr
  from (
    select case
             when starts_with(b.batch_number, _rdzen) then substr(b.batch_number, length(_rdzen) + 1)
             else substr(b.batch_number, length('ADJ-' || _rdzen) + 1)
           end as nr
    from public.production_batches b
    where starts_with(b.batch_number, _rdzen) or starts_with(b.batch_number, 'ADJ-' || _rdzen)
  ) x
  where x.nr ~ '^[0-9]{1,9}$';

  return _prefiks || _rdzen || case when _nr < 10 then '0' || _nr::text else _nr::text end;
end;
$$;

revoke all on function private.nastepny_numer_partii(uuid, text) from public, anon;
grant execute on function private.nastepny_numer_partii(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------------------------
-- (b) Trigger nadaj_numer_partii (ADR-023 pkt 2). SECURITY INVOKER, żeby current_user był rolą
-- wołającego. Zapis z API (authenticated: stary i nowy ekran, także przez zarejestruj_partie): numer
-- zawsze z licznika, bez przedrostka, niezależnie od przysłanej wartości (LOD-…, ADJ-…, pusta). Inne
-- role (funkcje korekt SECURITY DEFINER, seed, migracje, service_role, fikstury): numer bez zmian,
-- licznik tylko dla NULL. Tylko INSERT: UPDATE i istniejące wiersze bez zmian.
-- ---------------------------------------------------------------------------------------------
create or replace function private.nadaj_numer_partii()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if current_user = 'authenticated' or NEW.batch_number is null then
    NEW.batch_number := private.nastepny_numer_partii(NEW.flavor_id, '');
  end if;
  return NEW;
end;
$$;

revoke all on function private.nadaj_numer_partii() from public, anon;
grant execute on function private.nadaj_numer_partii() to authenticated;

drop trigger if exists nadaj_numer_partii on public.production_batches;
create trigger nadaj_numer_partii
  before insert on public.production_batches
  for each row execute function private.nadaj_numer_partii();

-- ---------------------------------------------------------------------------------------------
-- (c) Funkcje korekt (ADR-023 pkt 3, W-36, B-604). adjust_freezer_stock: jedyna zmiana treści względem
-- migracji 20260423114825_e78f902b-…sql to numer partii technicznej z licznika z przedrostkiem 'ADJ-'
-- zamiast 'ADJ-' || to_char(now(), 'YYYYMMDDHH24MISS'). Funkcja działa jako właściciel (current_user
-- <> 'authenticated'), więc trigger z (b) nie nadpisuje numeru ADJ-.
-- ---------------------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.adjust_freezer_stock(_flavor_id uuid, _batch_type text, _mode text, _value integer, _reason text, _force boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _user_id uuid := auth.uid();
  _warehouse_id uuid := '4e26573c-b007-4136-aea4-c2ba110dcda2'::uuid;
  _flavor record;
  _current_qty integer := 0;
  _new_qty integer;
  _diff integer;
  _reserved integer := 0;
  _batch_id uuid;
  _move_id uuid;
  _flavor_name text;
BEGIN
  IF _user_id IS NULL THEN RAISE EXCEPTION 'NOT_AUTHENTICATED'; END IF;
  IF NOT public.is_admin_or_ceo(_user_id) THEN RAISE EXCEPTION 'NOT_AUTHORIZED'; END IF;

  IF _reason IS NULL OR length(trim(_reason)) < 3 THEN
    RAISE EXCEPTION 'NULL_REASON:Powód korekty wymagany (min 3 znaki)';
  END IF;

  IF _batch_type NOT IN ('full','leftover') THEN
    RAISE EXCEPTION 'INVALID_BATCH_TYPE:%', _batch_type;
  END IF;

  IF _mode NOT IN ('set','delta') THEN
    RAISE EXCEPTION 'INVALID_MODE:%', _mode;
  END IF;

  SELECT id, name, b2b_visible_qty INTO _flavor
  FROM flavors WHERE id = _flavor_id FOR UPDATE;

  IF _flavor.id IS NULL THEN RAISE EXCEPTION 'FLAVOR_NOT_FOUND'; END IF;
  _flavor_name := _flavor.name;

  IF _batch_type = 'full' THEN
    SELECT COALESCE(total_full_qty, 0)::integer INTO _current_qty
    FROM freezer_summary WHERE flavor_id = _flavor_id;
  ELSE
    SELECT COALESCE(total_leftover_qty, 0)::integer INTO _current_qty
    FROM freezer_summary WHERE flavor_id = _flavor_id;
  END IF;
  _current_qty := COALESCE(_current_qty, 0);

  IF _mode = 'set' THEN
    IF _value < 0 THEN RAISE EXCEPTION 'NEGATIVE_RESULT:Stan nie może być ujemny'; END IF;
    _new_qty := _value;
    _diff := _new_qty - _current_qty;
  ELSE
    _new_qty := _current_qty + _value;
    IF _new_qty < 0 THEN RAISE EXCEPTION 'NEGATIVE_RESULT:Wynikowy stan ujemny (%)', _new_qty; END IF;
    _diff := _value;
  END IF;

  IF _diff = 0 THEN
    RETURN jsonb_build_object('move_id', NULL, 'old_qty', _current_qty, 'new_qty', _new_qty, 'diff', 0, 'noop', true);
  END IF;

  IF _batch_type = 'full' THEN
    WITH locked_reservations AS (
      SELECT id, quantity
      FROM b2b_reservations
      WHERE flavor_id = _flavor_id AND is_active = true
      FOR UPDATE
    )
    SELECT COALESCE(SUM(quantity), 0)::integer
    INTO _reserved
    FROM locked_reservations;

    IF _new_qty < _reserved AND NOT _force THEN
      RAISE EXCEPTION 'BELOW_RESERVED:%:reserved=%,new=%', _flavor_name, _reserved, _new_qty;
    END IF;
  END IF;

  IF _diff < 0 THEN
    SELECT b.id INTO _batch_id
    FROM production_batches b
    WHERE b.flavor_id = _flavor_id AND b.status = 'active'
      AND COALESCE((
        SELECT SUM(CASE
          WHEN m.to_location = _warehouse_id AND m.batch_type = _batch_type THEN m.quantity
          WHEN m.from_location = _warehouse_id AND m.batch_type = _batch_type THEN -m.quantity
          ELSE 0 END)
        FROM inventory_moves m WHERE m.batch_id = b.id
      ), 0) > 0
    ORDER BY b.production_date ASC
    LIMIT 1;

    IF _batch_id IS NULL THEN
      SELECT b.id INTO _batch_id FROM production_batches b
      WHERE b.flavor_id = _flavor_id AND b.status = 'active'
      ORDER BY b.production_date DESC LIMIT 1;
    END IF;
  ELSE
    SELECT b.id INTO _batch_id FROM production_batches b
    WHERE b.flavor_id = _flavor_id AND b.status = 'active'
    ORDER BY b.production_date DESC LIMIT 1;
  END IF;

  IF _batch_id IS NULL THEN
    INSERT INTO production_batches (flavor_id, batch_number, quantity, status, produced_by)
    VALUES (_flavor_id, private.nastepny_numer_partii(_flavor_id, 'ADJ-'), 0, 'active', _user_id)
    RETURNING id INTO _batch_id;
  END IF;

  INSERT INTO inventory_moves (
    batch_id, batch_type, quantity, type, from_location, to_location, created_by, notes
  ) VALUES (
    _batch_id, _batch_type, ABS(_diff), 'correction'::inventory_move_type,
    CASE WHEN _diff < 0 THEN _warehouse_id ELSE NULL END,
    CASE WHEN _diff > 0 THEN _warehouse_id ELSE NULL END,
    _user_id,
    'ADJ: ' || _reason
  ) RETURNING id INTO _move_id;

  IF _batch_type = 'full' AND _new_qty < COALESCE(_flavor.b2b_visible_qty, 0) THEN
    UPDATE flavors SET b2b_visible_qty = _new_qty WHERE id = _flavor_id;
  END IF;

  INSERT INTO alerts (type, message, location)
  VALUES (
    CASE WHEN _force AND _batch_type = 'full' AND _new_qty < _reserved THEN 'warning' ELSE 'info' END,
    'Korekta mroźni: ' || _flavor_name || ' (' || upper(_batch_type) || '): ' ||
      _current_qty || ' → ' || _new_qty || ' (Δ ' || (CASE WHEN _diff > 0 THEN '+' ELSE '' END) || _diff || '). Powód: ' || _reason,
    'Mroźnia Centralna'
  );

  RETURN jsonb_build_object(
    'move_id', _move_id,
    'old_qty', _current_qty,
    'new_qty', _new_qty,
    'diff', _diff,
    'reserved', _reserved,
    'forced', (_force AND _batch_type = 'full' AND _new_qty < _reserved)
  );
END;
$function$;

-- adjust_freezer_inventory_bulk: treść bez zmian względem migracji 20260421114658_27206f32-…sql
-- (create or replace z tą samą sygnaturą i definicją, ADR-023 pkt 3). Pętla woła adjust_freezer_stock
-- dla każdego smaku, więc każdy smak bez aktywnej partii dostaje w tej samej transakcji własny numer
-- ADJ- z licznika (B-604); definicja zapisana tu jawnie jako część operacji N7.
CREATE OR REPLACE FUNCTION public.adjust_freezer_inventory_bulk(
  _items jsonb,
  _reason text,
  _force boolean DEFAULT false
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _user_id uuid := auth.uid();
  _session_id uuid := gen_random_uuid();
  _item jsonb;
  _result jsonb;
  _applied integer := 0;
  _conflicts jsonb := '[]'::jsonb;
  _flavor_id uuid;
  _batch_type text;
  _new_qty integer;
  _flavor_name text;
  _reserved integer;
  _current_full integer;
BEGIN
  IF _user_id IS NULL THEN RAISE EXCEPTION 'NOT_AUTHENTICATED'; END IF;
  IF NOT public.is_admin_or_ceo(_user_id) THEN RAISE EXCEPTION 'NOT_AUTHORIZED'; END IF;

  IF _reason IS NULL OR length(trim(_reason)) < 3 THEN
    RAISE EXCEPTION 'NULL_REASON:Powód inwentaryzacji wymagany (min 3 znaki)';
  END IF;

  -- Pre-walidacja konfliktów (bez force)
  IF NOT _force THEN
    FOR _item IN SELECT * FROM jsonb_array_elements(_items) LOOP
      _flavor_id := (_item->>'flavor_id')::uuid;
      _batch_type := _item->>'batch_type';
      _new_qty := COALESCE((_item->>'new_qty')::integer, 0);

      IF _batch_type = 'full' THEN
        SELECT COALESCE(SUM(quantity), 0)::integer INTO _reserved
        FROM b2b_reservations WHERE flavor_id = _flavor_id AND is_active = true;

        IF _new_qty < _reserved THEN
          SELECT name INTO _flavor_name FROM flavors WHERE id = _flavor_id;
          _conflicts := _conflicts || jsonb_build_object(
            'flavor_id', _flavor_id, 'flavor_name', _flavor_name,
            'reserved', _reserved, 'new_qty', _new_qty
          );
        END IF;
      END IF;
    END LOOP;

    IF jsonb_array_length(_conflicts) > 0 THEN
      RAISE EXCEPTION 'BULK_CONFLICTS:%', _conflicts::text;
    END IF;
  END IF;

  -- Wykonanie
  FOR _item IN SELECT * FROM jsonb_array_elements(_items) LOOP
    _flavor_id := (_item->>'flavor_id')::uuid;
    _batch_type := _item->>'batch_type';
    _new_qty := COALESCE((_item->>'new_qty')::integer, 0);

    BEGIN
      _result := public.adjust_freezer_stock(
        _flavor_id, _batch_type, 'set', _new_qty,
        'INV[' || _session_id::text || '] ' || _reason,
        _force
      );
      IF NOT COALESCE((_result->>'noop')::boolean, false) THEN
        _applied := _applied + 1;
      END IF;
    EXCEPTION WHEN OTHERS THEN
      RAISE; -- propaguje, transakcja rollback
    END;
  END LOOP;

  RETURN jsonb_build_object(
    'session_id', _session_id,
    'applied', _applied,
    'total', jsonb_array_length(_items)
  );
END;
$$;

-- ---------------------------------------------------------------------------------------------
-- (d) Rejestracja partii w jednej operacji (ADR-022 pkt 1, W-34, B-611, B-601). SECURITY INVOKER:
-- polityki INSERT production_batches i inventory_moves, trigger numeru (b), trigger
-- trg_validate_production_move (Mroźnia Centralna) i trigger stanu działają jak przy zapisie z ekranu.
-- Partia i ruch production do Mroźni Centralnej w jednej transakcji: błąd dowolnego kroku wycofuje
-- oba. Numer nadaje trigger (b); funkcja zwraca partię z numerem.
-- ---------------------------------------------------------------------------------------------
create or replace function public.zarejestruj_partie(
  _flavor_id uuid,
  _quantity integer,
  _batch_type text default 'full',
  _weight_net_total numeric default null,
  _notes text default null
)
returns public.production_batches
language plpgsql
security invoker
set search_path = ''
as $$
declare
  _uid uuid := (select auth.uid());
  _mroznia constant uuid := '4e26573c-b007-4136-aea4-c2ba110dcda2';
  _partia public.production_batches;
begin
  if _uid is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;
  if _quantity is null or _quantity <= 0 then
    raise exception 'Ilość musi być większa od 0' using errcode = '22023';
  end if;
  if _batch_type is null or _batch_type not in ('full', 'leftover') then
    raise exception 'Nieprawidłowy typ partii' using errcode = '22023';
  end if;
  if _weight_net_total is not null and _weight_net_total <= 0 then
    raise exception 'Podaj poprawną wagę netto (> 0)' using errcode = '22023';
  end if;

  insert into public.production_batches (flavor_id, quantity, batch_number, produced_by)
  values (_flavor_id, _quantity, null, _uid)
  returning * into _partia;

  insert into public.inventory_moves
    (batch_id, to_location, quantity, type, created_by, batch_type, weight_net_total, notes)
  values
    (_partia.id, _mroznia, _quantity, 'production', _uid, _batch_type, _weight_net_total, nullif(_notes, ''));

  return _partia;
end;
$$;

revoke all on function public.zarejestruj_partie(uuid, integer, text, numeric, text) from public, anon;
grant execute on function public.zarejestruj_partie(uuid, integer, text, numeric, text) to authenticated;

-- ---------------------------------------------------------------------------------------------
-- (e) Zmiana ilości partii w jednej operacji (ADR-022 pkt 1, W-35, B-611, B-610). SECURITY INVOKER.
-- Blokada wiersza partii (for update: druga równoległa zmiana liczy różnicę od wyniku pierwszej), ruch
-- production (brak: P0001), UPDATE quantity (0 wierszy: 42501), korekta o różnicę z wagą
-- waga_production / ilość_production × |różnica| ze znakiem różnicy albo NULL (W-35 R3, R4; waga
-- sztuki z ruchu production, więc kolejne zmiany ilości tej samej partii dają wagę zmienionych sztuk;
-- ruch bez wagi albo z ilością 0: NULL, bez dzielenia przez zero). Ta sama ilość: bez zapisu
-- (W-35 R2). Trigger stanu odrzuca zejście poniżej zera i wycofuje też UPDATE (W-35/K3).
-- ---------------------------------------------------------------------------------------------
create or replace function public.zmien_ilosc_partii(_batch_id uuid, _new_quantity integer)
returns public.production_batches
language plpgsql
security invoker
set search_path = ''
as $$
declare
  _uid uuid := (select auth.uid());
  _mroznia constant uuid := '4e26573c-b007-4136-aea4-c2ba110dcda2';
  _partia public.production_batches;
  _ruch record;
  _roznica integer;
  _zmienione integer;
begin
  if _uid is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;
  if _new_quantity is null or _new_quantity <= 0 then
    raise exception 'Ilość musi być większa od 0' using errcode = '22023';
  end if;

  select * into _partia from public.production_batches b where b.id = _batch_id for update;
  if not found then
    raise exception 'NOT_AUTHORIZED:Brak uprawnień' using errcode = '42501';
  end if;

  _roznica := _new_quantity - _partia.quantity;
  if _roznica = 0 then
    return _partia;
  end if;

  select m.batch_type, m.weight_net_total, m.quantity into _ruch
  from public.inventory_moves m
  where m.batch_id = _batch_id and m.type = 'production'
  order by m.created_at
  limit 1;
  if not found then
    raise exception 'Brak ruchu produkcji dla partii' using errcode = 'P0001';
  end if;

  update public.production_batches b set quantity = _new_quantity where b.id = _batch_id;
  get diagnostics _zmienione = row_count;
  if _zmienione = 0 then
    raise exception 'NOT_AUTHORIZED:Brak uprawnień' using errcode = '42501';
  end if;

  insert into public.inventory_moves
    (batch_id, from_location, to_location, quantity, type, batch_type, weight_net_total, created_by, notes)
  values (
    _batch_id,
    case when _roznica < 0 then _mroznia end,
    case when _roznica > 0 then _mroznia end,
    abs(_roznica),
    'correction',
    coalesce(_ruch.batch_type, 'full'),
    case when _ruch.weight_net_total is null or coalesce(_ruch.quantity, 0) = 0 then null
         else (case when _roznica < 0 then -1 else 1 end) * _ruch.weight_net_total * abs(_roznica) / _ruch.quantity end,
    _uid,
    'Korekta ilości partii: ' || _partia.quantity || ' → ' || _new_quantity
  );

  _partia.quantity := _new_quantity;
  return _partia;
end;
$$;

revoke all on function public.zmien_ilosc_partii(uuid, integer) from public, anon;
grant execute on function public.zmien_ilosc_partii(uuid, integer) to authenticated;

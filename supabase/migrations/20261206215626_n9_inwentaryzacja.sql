-- N9 (issue #85, T21; ADR-027; W-46, W-48; naprawa B-121): nowa treść
-- public.submit_pos_inventory_v2(uuid, jsonb, jsonb, jsonb, uuid, integer).
--
-- Ta sama sygnatura, wartości domyślne, wynik jsonb, język plpgsql i SECURITY DEFINER; CREATE OR REPLACE
-- zachowuje właściciela i granty z N4 (20261205200013_n4_rpc_i_granty.sql), więc bez grant/revoke.
-- Względem poprzedniej treści tylko trzy zmiany (ADR-027 pkt 2), reszta przepisana bez zmian:
--   1. ilość pozycji zapotrzebowania: COALESCE((s->>'shortage_qty')::integer, 0) zamiast s->>'quantity'
--      (B-121), przy tym samym filtrze shortage_qty > 0 i tym samym wykryciu _has_shortages (Z7);
--   2. dzień anulowania dzisiejszego zapotrzebowania: zakres created_at od północy do północy dnia
--      polskiego (Europe/Warsaw) zamiast date_trunc('day', now()) w strefie sesji (pytanie 7);
--   3. SET search_path = '' i pełne nazwy obiektów (public.…; ADR-013, ADR-014, ADR-022).
-- Wersja pięcioargumentowa i submit_pos_inventory (v1) bez zmian.
--
-- Cofnięcie (ADR-027 pkt 9): nowa migracja (bez edycji tej) z poprzednią treścią funkcji skopiowaną z
-- supabase/migrations/20260421104304_8df17e89-6719-4443-9534-57a35c3dd030.sql, linie 69-252 (blok
-- „CREATE OR REPLACE FUNCTION public.submit_pos_inventory_v2(… _empty_containers integer DEFAULT 0)”
-- do końca pliku: SET search_path TO 'public', ilość z s->>'quantity', dzień UTC), oraz przywrócenie w
-- supabase/tests/katalog.sql wiersza search_path tego przeciążenia ({search_path=public}) i sumy
-- definicji sprzed N9. Ekran po cofnięciu działa (wysyła quantity). Migracja tylko lokalnie i w CI;
-- nie stosuje się jej w bazie w chmurze ani przez Lovable (ADR-027 pkt 10).

CREATE OR REPLACE FUNCTION public.submit_pos_inventory_v2(
  _location_id uuid,
  _items jsonb,
  _dry_items jsonb,
  _shortages jsonb,
  _client_request_id uuid DEFAULT NULL::uuid,
  _empty_containers integer DEFAULT 0
)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = ''
AS $function$
DECLARE
  _user_id uuid := auth.uid();
  _inventory_id uuid;
  _existing_id uuid;
  _has_shortages boolean := false;
  _request_id uuid;
  _flavor record;
  _current_qty integer;
  _diff integer;
  _dup_flavor_name text;
  -- N9, ADR-027 pkt 2: dzisiejszy dzień polski (ta sama reguła dnia co private.nastepny_numer_partii).
  _dzien date := (now() AT TIME ZONE 'Europe/Warsaw')::date;
BEGIN
  IF _user_id IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;

  IF NOT (public.is_pos_leader_for_location(_user_id, _location_id) OR public.is_admin_or_ceo(_user_id)) THEN
    RAISE EXCEPTION 'Not authorized for this location';
  END IF;

  IF _client_request_id IS NOT NULL THEN
    SELECT id INTO _existing_id FROM public.pos_inventories WHERE client_request_id = _client_request_id;
    IF _existing_id IS NOT NULL THEN
      RETURN jsonb_build_object('inventory_id', _existing_id, 'has_shortages', false, 'idempotent', true);
    END IF;
  END IF;

  SELECT f.name INTO _dup_flavor_name
  FROM (
    SELECT (item->>'flavor_id')::uuid AS flavor_id, COUNT(*) AS c
    FROM jsonb_array_elements(COALESCE(_items, '[]'::jsonb)) item
    GROUP BY (item->>'flavor_id')::uuid
    HAVING COUNT(*) > 1
    LIMIT 1
  ) d
  JOIN public.flavors f ON f.id = d.flavor_id;

  IF _dup_flavor_name IS NOT NULL THEN
    RAISE EXCEPTION 'DUPLICATE_FLAVOR:%', _dup_flavor_name;
  END IF;

  INSERT INTO public.pos_inventories (location_id, created_by, client_request_id, empty_containers_qty)
  VALUES (_location_id, _user_id, _client_request_id, GREATEST(0, COALESCE(_empty_containers, 0)))
  RETURNING id INTO _inventory_id;

  IF jsonb_array_length(COALESCE(_items, '[]'::jsonb)) > 0 THEN
    INSERT INTO public.pos_inventory_items (
      inventory_id, flavor_id, section, quantity,
      display_top_grams, display_bottom_grams, freezer_units
    )
    SELECT
      _inventory_id,
      (item->>'flavor_id')::uuid,
      NULL,
      COALESCE((item->>'freezer_units')::integer, 0),
      COALESCE((item->>'display_top_grams')::numeric, 0),
      COALESCE((item->>'display_bottom_grams')::numeric, 0),
      COALESCE((item->>'freezer_units')::integer, 0)
    FROM jsonb_array_elements(_items) item;
  END IF;

  IF jsonb_array_length(COALESCE(_dry_items, '[]'::jsonb)) > 0 THEN
    INSERT INTO public.pos_inventory_dry_items (inventory_id, dry_product_id, quantity)
    SELECT _inventory_id, (item->>'dry_product_id')::uuid,
      COALESCE((item->>'quantity')::integer, 0)
    FROM jsonb_array_elements(_dry_items) item;
  END IF;

  FOR _flavor IN
    SELECT (item->>'flavor_id')::uuid AS flavor_id,
           COALESCE((item->>'freezer_units')::integer, 0) AS new_qty
    FROM jsonb_array_elements(COALESCE(_items, '[]'::jsonb)) item
  LOOP
    SELECT COALESCE(SUM(
      CASE WHEN m.to_location = _location_id THEN m.quantity
           WHEN m.from_location = _location_id THEN -m.quantity ELSE 0 END
    ), 0)::integer INTO _current_qty
    FROM public.inventory_moves m
    JOIN public.production_batches b ON b.id = m.batch_id
    WHERE b.flavor_id = _flavor.flavor_id
      AND (m.to_location = _location_id OR m.from_location = _location_id);

    _diff := _flavor.new_qty - _current_qty;

    IF _diff <> 0 THEN
      DECLARE
        _batch_id uuid;
      BEGIN
        IF _diff < 0 THEN
          SELECT b.id INTO _batch_id
          FROM public.production_batches b
          WHERE b.flavor_id = _flavor.flavor_id AND b.status = 'active'
            AND COALESCE((
              SELECT SUM(CASE WHEN m.to_location = _location_id THEN m.quantity
                              WHEN m.from_location = _location_id THEN -m.quantity ELSE 0 END)
              FROM public.inventory_moves m WHERE m.batch_id = b.id
            ), 0) > 0
          ORDER BY b.production_date ASC
          LIMIT 1;

          IF _batch_id IS NULL THEN
            SELECT b.id INTO _batch_id
            FROM public.production_batches b
            WHERE b.flavor_id = _flavor.flavor_id AND b.status = 'active'
            ORDER BY b.production_date DESC
            LIMIT 1;
          END IF;
        ELSE
          SELECT b.id INTO _batch_id
          FROM public.production_batches b
          WHERE b.flavor_id = _flavor.flavor_id AND b.status = 'active'
          ORDER BY b.production_date DESC
          LIMIT 1;
        END IF;

        IF _batch_id IS NOT NULL THEN
          INSERT INTO public.inventory_moves (
            batch_id, quantity, type, from_location, to_location, created_by, notes
          ) VALUES (
            _batch_id, ABS(_diff), 'correction'::public.inventory_move_type,
            CASE WHEN _diff < 0 THEN _location_id ELSE NULL END,
            CASE WHEN _diff > 0 THEN _location_id ELSE NULL END,
            _user_id,
            'POS inventory v2 sync (#' || _inventory_id::text || ')'
          );
        END IF;
      END;
    END IF;
  END LOOP;

  IF jsonb_array_length(COALESCE(_shortages, '[]'::jsonb)) > 0 THEN
    INSERT INTO public.pos_shortage_results (inventory_id, shortage_type, reference_key, optimal_qty, current_qty, shortage_qty)
    SELECT _inventory_id, s->>'shortage_type', s->>'reference_key',
      COALESCE((s->>'optimal_qty')::integer, 0),
      COALESCE((s->>'current_qty')::integer, 0),
      COALESCE((s->>'shortage_qty')::integer, 0)
    FROM jsonb_array_elements(_shortages) s;

    SELECT EXISTS (
      SELECT 1 FROM jsonb_array_elements(_shortages) s
      WHERE COALESCE((s->>'shortage_qty')::integer, 0) > 0
    ) INTO _has_shortages;
  END IF;

  -- N9, ADR-027 pkt 2: dzień polski od północy do północy (23 albo 25 godzin w dniu zmiany czasu).
  UPDATE public.pos_requests SET status = 'cancelled'
  WHERE location_id = _location_id
    AND status IN ('submitted', 'accepted')
    AND created_at >= (_dzien::timestamp AT TIME ZONE 'Europe/Warsaw')
    AND created_at < ((_dzien + 1)::timestamp AT TIME ZONE 'Europe/Warsaw');

  IF _has_shortages THEN
    INSERT INTO public.pos_requests (location_id, created_by, notes, status)
    VALUES (_location_id, _user_id, 'Automatyczne zapotrzebowanie z inwentaryzacji', 'submitted')
    RETURNING id INTO _request_id;

    -- N9, ADR-027 pkt 2 (B-121): ilość z shortage_qty; pole quantity z ekranu pomijane (Z7).
    INSERT INTO public.pos_request_shortage_items (request_id, shortage_type, reference_key, quantity)
    SELECT _request_id, s->>'shortage_type', s->>'reference_key',
      COALESCE((s->>'shortage_qty')::integer, 0)
    FROM jsonb_array_elements(_shortages) s
    WHERE COALESCE((s->>'shortage_qty')::integer, 0) > 0;
  END IF;

  RETURN jsonb_build_object('inventory_id', _inventory_id, 'has_shortages', _has_shortages, 'idempotent', false);
END;
$function$;

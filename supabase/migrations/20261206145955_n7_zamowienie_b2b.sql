-- N7 (issue #70, T19): zamiana pozycji i rezerwacji zamówienia hurtowego w jednej operacji. ADR-022 pkt 3
-- (wyjątek SECURITY DEFINER z kontrolą is_admin_or_ceo), pkt 4 (granty), ADR-024 pkt 1 i 5 (migracja
-- _n7_zamowienie_b2b.sql, funkcja serwerowa update-b2b-order woła ją tokenem użytkownika). Karta W-40
-- (B-615).
--
-- Zgodność wstecz: bez nowych tabel, kolumn, indeksów, triggerów i polityk; istniejące polityki,
-- strażnicy, trigger rezerwacji, seed i dane bez zmian. Dodaje jedną funkcję w public. Stara funkcja
-- serwerowa (sprzed N7) działa jak dziś: zapisuje kluczem service_role wprost do tych samych tabel. Nowa
-- funkcja serwerowa na starej bazie dostaje PGRST202 i zapisuje tak samo, z kontrolą błędów każdego
-- kroku (ADR-024 pkt 5). Ponowne `supabase db reset` przechodzi (`create or replace`).
--
-- Migracja tylko lokalnie i w CI: agenci nie stosują jej w chmurze, nie wdrażają funkcji serwerowej i
-- nie publikują w Lovable (ADR-024 pkt 9).
--
-- Cofnięcie (ADR-024 pkt 7): nowa migracja z
--   drop function if exists public.zamien_pozycje_zamowienia_b2b(uuid, jsonb);
-- Funkcja serwerowa po cofnięciu zapisuje zapisem zapasowym (PGRST202). Tej migracji nie edytuje się po
-- scaleniu.

-- ---------------------------------------------------------------------------------------------
-- Zamiana pozycji zamówienia hurtowego (ADR-022 pkt 3, W-40 R1–R3, K1, K2, K5; B-615). W jednej
-- transakcji: blokada zamówienia (`for update`; druga równoległa edycja czeka i nadpisuje pierwszą w
-- całości), DELETE pozycji i rezerwacji zamówienia, INSERT nowych pozycji i aktywnych rezerwacji.
-- Reguły:
--   - SECURITY DEFINER, bo dziś zapis idzie jako service_role (ADR-022 opcja D); kontrola wołającego
--     według ADR-014: brak użytkownika → 42501 „Not authenticated”, aktualna rola spoza zarządu
--     (is_admin_or_ceo) → 42501 „NOT_AUTHORIZED:Brak uprawnień”, przed odczytem i zapisem;
--   - pozycje [{"flavorId": uuid, "quantity": int, "price": numeric}] jak w żądaniu funkcji serwerowej,
--     wyłącznie jako parametr jsonb (W-40 R3); inna wartość niż tablica → 22023;
--   - ilość > 0 i cena >= 0, inaczej P0001; nieistniejący smak → 23503 z klucza obcego; każdy błąd
--     wycofuje całość (W-40/K2);
--   - nieistniejące zamówienie → P0001; pusta lista → zamówienie bez pozycji i rezerwacji (W-40 Z2);
--   - stan zamówienia bez nowych ograniczeń (jak dziś); strażnik b2b_orders nie dotyczy (zamówienie
--     tylko zablokowane, bez UPDATE), strażnik rezerwacji N3 dotyczy tylko UPDATE z roli authenticated.
-- ---------------------------------------------------------------------------------------------
create or replace function public.zamien_pozycje_zamowienia_b2b(_order_id uuid, _items jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  _uid uuid := (select auth.uid());
  _pozycja jsonb;
  _ilosc integer;
  _cena numeric;
begin
  if _uid is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;
  if not public.is_admin_or_ceo(_uid) then
    raise exception 'NOT_AUTHORIZED:Brak uprawnień' using errcode = '42501';
  end if;
  if _items is null or pg_catalog.jsonb_typeof(_items) <> 'array' then
    raise exception 'Nieprawidłowe pozycje zamówienia' using errcode = '22023';
  end if;

  perform 1 from public.b2b_orders o where o.id = _order_id for update;
  if not found then
    raise exception 'Brak zamówienia' using errcode = 'P0001';
  end if;

  for _pozycja in select e from pg_catalog.jsonb_array_elements(_items) e loop
    if pg_catalog.jsonb_typeof(_pozycja) <> 'object' then
      raise exception 'Nieprawidłowa pozycja zamówienia' using errcode = '22023';
    end if;
    _ilosc := (_pozycja->>'quantity')::integer;
    _cena := (_pozycja->>'price')::numeric;
    if _ilosc is null or _ilosc <= 0 then
      raise exception 'Nieprawidłowa ilość pozycji' using errcode = 'P0001';
    end if;
    if _cena is null or _cena < 0 then
      raise exception 'Nieprawidłowa cena pozycji' using errcode = 'P0001';
    end if;
  end loop;

  delete from public.b2b_order_items i where i.order_id = _order_id;
  delete from public.b2b_reservations r where r.order_id = _order_id;

  insert into public.b2b_order_items (order_id, flavor_id, quantity, price)
  select _order_id, (e.v->>'flavorId')::uuid, (e.v->>'quantity')::integer, (e.v->>'price')::numeric
  from pg_catalog.jsonb_array_elements(_items) with ordinality as e(v, lp)
  order by e.lp;

  insert into public.b2b_reservations (order_id, flavor_id, quantity, is_active)
  select _order_id, (e.v->>'flavorId')::uuid, (e.v->>'quantity')::integer, true
  from pg_catalog.jsonb_array_elements(_items) with ordinality as e(v, lp)
  order by e.lp;
end;
$$;

revoke all on function public.zamien_pozycje_zamowienia_b2b(uuid, jsonb) from public, anon, service_role;
grant execute on function public.zamien_pozycje_zamowienia_b2b(uuid, jsonb) to authenticated;

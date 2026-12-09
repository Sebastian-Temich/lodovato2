-- N13 (issue #150, T51; W-77 grupa 5): porządki bazy.
--
-- 1. Contract funkcji inwentaryzacji (W-77/K5): usunięcie submit_pos_inventory (v1) i
--    pięcioargumentowej submit_pos_inventory_v2. Zostaje submit_pos_inventory_v2 z 6 argumentami
--    (_empty_containers DEFAULT 0, N9 ADR-027), jedyna wołana przez aplikację
--    (src/hooks/usePOSInventory.ts); wywołanie z 5 argumentami trafia teraz w nią zamiast kończyć się
--    błędem niejednoznaczności (42725). Ekran poprzedniego wydania woła wersję 6-argumentową, więc
--    działa na nowym schemacie.
-- 2. Polityki SELECT profiles: „Admins can view all profiles” dublowała odczyt z polityki ALL „Admins
--    can manage all profiles” (ten sam warunek is_admin_or_ceo); „Users can view own profile” i
--    „Operational roles can view profiles” scalone w jedną politykę z (select auth.uid()). Wynik odczytu
--    każdej roli bez zmian (supabase/tests/n13_porzadki.sql, rls_macierz.sql bez zmian oczekiwań).
-- 3. Indeksy: delivery_items(delivery_point_id) (klucz obcy bez indeksu, review PR #73) i indeksy pod
--    zapytania N10 (review PR #96): dry_stock_reports(location_id, created_at),
--    dry_stock_report_items(report_id), b2b_orders(client_id, created_at), b2b_order_items(flavor_id).
--
-- Bez zmian kolumn i danych; jedna transakcja migracji.

-- 1. Contract funkcji inwentaryzacji.
drop function if exists public.submit_pos_inventory(uuid, jsonb, jsonb, jsonb, uuid);
drop function if exists public.submit_pos_inventory_v2(uuid, jsonb, jsonb, jsonb, uuid);

-- 2. Polityki SELECT profiles.
drop policy if exists "Admins can view all profiles" on public.profiles;
drop policy if exists "Users can view own profile" on public.profiles;
drop policy if exists "Operational roles can view profiles" on public.profiles;

create policy "Users read own profile, operational roles read all (N13)" on public.profiles
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select public.has_role((select auth.uid()), 'logistics'::public.app_role))
    or (select public.has_role((select auth.uid()), 'warehouse'::public.app_role))
    or (select public.has_role((select auth.uid()), 'driver'::public.app_role))
  );

-- 3. Indeksy.
create index if not exists idx_delivery_items_delivery_point_id
  on public.delivery_items (delivery_point_id);
create index if not exists idx_dry_stock_reports_location_created
  on public.dry_stock_reports (location_id, created_at);
create index if not exists idx_dry_stock_report_items_report_id
  on public.dry_stock_report_items (report_id);
create index if not exists idx_b2b_orders_client_created
  on public.b2b_orders (client_id, created_at);
create index if not exists idx_b2b_order_items_flavor_id
  on public.b2b_order_items (flavor_id);

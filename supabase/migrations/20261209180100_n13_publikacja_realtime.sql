-- N13 (issue #148, T47; ADR-033 pkt 1; karta W-71, kryteria K1 i K3): tabele łańcucha w publikacji
-- supabase_realtime, żeby zmiany docierały do otwartych paneli innych ról (Postgres Changes).
--
-- Dopisuje tabele z ADR-033 pkt 1, których jeszcze nie ma w publikacji. Idempotentnie: tabela już
-- obecna w pg_publication_tables jest pomijana, więc ponowne uruchomienie niczego nie zmienia.
--
-- Zgodność wstecz (expand/contract): tylko dopisanie do publikacji. Schemat, polityki RLS i tożsamość
-- replikacji (domyślna, bez REPLICA IDENTITY FULL; ADR-033 pkt 1) bez zmian; tabele już obecne w
-- publikacji (b2b_reservations, b2b_orders, flavors, pos_inventories, pos_inventory_items) zostają.
-- Stara aplikacja nie subskrybuje nowych tabel i działa bez zmian. Realtime przekazuje zdarzenie tylko
-- subskrybentowi, którego polityka SELECT obejmuje wiersz (W-71 R2).
--
-- Cofnięcie (kolejne wydanie, osobnym zadaniem):
--   alter publication supabase_realtime drop table public.production_batches, public.inventory_moves,
--     public.pos_requests, public.pos_request_items, public.b2b_order_items, public.delivery_points,
--     public.delivery_items, public.transfer_orders, public.pos_locations;

do $$
declare
  _tabela text;
begin
  foreach _tabela in array array[
    'production_batches',
    'inventory_moves',
    'pos_requests',
    'pos_request_items',
    'b2b_order_items',
    'delivery_points',
    'delivery_items',
    'transfer_orders',
    'pos_locations'
  ] loop
    if not exists (
      select 1
      from pg_catalog.pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = _tabela
    ) then
      execute format('alter publication supabase_realtime add table public.%I', _tabela);
    end if;
  end loop;
end
$$;

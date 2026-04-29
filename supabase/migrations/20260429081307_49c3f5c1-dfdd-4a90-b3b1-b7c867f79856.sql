
-- Wyczyszczenie danych operacyjnych w bezpiecznej kolejności
BEGIN;

-- B2B
DELETE FROM b2b_reservations;
DELETE FROM b2b_order_items;
DELETE FROM b2b_orders;

-- Dostawy
DELETE FROM delivery_items;
DELETE FROM delivery_points;

-- Transfery
DELETE FROM transfer_order_items;
DELETE FROM transfer_orders;

-- POS inwentaryzacje
DELETE FROM pos_shortage_results;
DELETE FROM pos_inventory_items;
DELETE FROM pos_inventory_dry_items;
DELETE FROM pos_inventories;

-- POS zapotrzebowania
DELETE FROM pos_request_items;
DELETE FROM pos_request_shortage_items;
DELETE FROM pos_requests;

-- POS raporty
DELETE FROM pos_shortage_reports;
DELETE FROM pos_daily_reports;

-- Dry stock raporty
DELETE FROM dry_stock_report_items;
DELETE FROM dry_stock_reports;

-- Ledger i partie
DELETE FROM inventory_moves;
DELETE FROM production_batches;

-- Stany
DELETE FROM location_stocks;

-- Alerty
DELETE FROM alerts;

-- Pracownicy punktów (PIN-y)
DELETE FROM point_employees;

-- Wyzeruj leader_id dla lokalizacji przypisanych do usuwanych użytkowników
UPDATE pos_locations SET leader_id = NULL
WHERE leader_id IN (
  SELECT user_id FROM profiles
  WHERE email IN (
    'super_admin@lodowato.pl',
    'kierowca-qa@lodowato.pl',
    'temich.sebastian@gmail.com',
    'tomek@lodowato.pl'
  )
);

COMMIT;

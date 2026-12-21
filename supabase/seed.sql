-- =====================================================================================================
-- Seed lokalnej bazy lodovato (issue #8, T2; Z-02, ADR-003 pkt 5, ADR-004 pkt 3).
--
-- WYŁĄCZNIE DANE SYNTETYCZNE dla lokalnego Supabase (shctl db reset) i CI. Nigdy nie stosować w
-- chmurze. Adresy e-mail tylko w domenie zarezerwowanej @example.test; nazwy osób, punktów i adresów
-- są wymyślone (prefiks „Seed” / „Testow…”), bez danych z docs/00-analiza.
--
-- Hasło testowe: jedno, wspólne dla kont seeda (poza kontem z hasłem tymczasowym), jawne, tylko dla
-- lokalnej bazy (ADR-003 pkt 5). Ta sama wartość jest w e2e/fikstury/konta.ts (HASLO_TESTOWE).
--
-- Konta (auth.users + auth.identities, potwierdzone, logowanie e-mailem i hasłem):
--   admin@example.test          admin               → /admin
--   prezes@example.test         admin               → /admin (drugie konto administratora, N17, ADR-041 pkt 5)
--   produkcja@example.test      production_manager  → /production
--   magazyn@example.test        warehouse           → /warehouse
--   logistyka@example.test      logistics           → /logistics (lider „Auto Testowe 2”)
--   kierowca@example.test       driver              → /logistics (lider „Auto Testowe 1”)
--   punkt@example.test          pos_leader          → /pos (lider „Punkt Testowy Rynek”)
--   klient-b2b@example.test     b2b_client          → /b2b (lider „Kawiarnia Testowa”, alokacje)
--   bez-roli@example.test       (brak roli)         → /oczekiwanie
--   haslo-tymczasowe@example.test  warehouse, hasło tymczasowe i inne niż wspólne (N18, W-93); bez dostępu
--                               do danych do ustawienia własnego hasła
--
-- Karta → dane (stan po reset; „dziś” = dzień w Polsce, (now() at time zone 'Europe/Warsaw')::date, jak w aplikacji od N8):
--   F-01 logowanie         10 kont wyżej; alert „Nowa rejestracja” tylko dla konta bez roli
--   F-02 pulpit            B2B submitted ×2 (O1, O2), accepted O3, in_route O4/O7/O8; POS aktywne
--                          R1, R3, R4, R5; dostawy pending DP1–DP4; braki suche (raport Rynek);
--                          nierozwiązane alerty: blokada partii B6 (error), konto bez roli (warning)
--   F-03 użytkownicy       8 ról + konto bez roli (pierwsze na liście); konta techniczne z migracji
--                          20260423124558 zanonimizowane (sekcja 1b)
--   F-04 smaki             z migracji: B2B tak (Śmietanka, Czekolada, Truskawka, Pistacja), B2B nie
--                          (Mango), nieaktywny (Solony Karmel); smaki z partiami (blokada usunięcia)
--   F-05 lokalizacje       mroźnia, magazyn suchy, POS z liderem (Rynek) i bez (Park, Dworzec),
--                          punkt B2B z klientem (Kawiarnia), auta z liderem (Auto 1, Auto 2)
--   F-06 konfig. POS       Rynek: witryna/szafa, klasyki, optima kategorii/klasyków/suchych;
--                          produkty suche aktywne i nieaktywny (Łyżeczki); raport suchy z brakiem
--   F-07 mroźnia, stan     pełne i resztki (B7), b2b_visible_qty, rezerwacje, towar na autach i w
--                          punktach (macierz)
--   F-08 korekty, dziennik ruchy production/transfer/delivery/loss/correction, rezerwacje do konfliktu
--   F-09 B2B admin         zamówienia submitted, accepted, in_route, delivered, cancelled, submitted
--                          starsze niż 14 dni (O2)
--   F-10 alokacje          klient-b2b: Śmietanka 10/tydz., Pistacja 4/mies.; klient B2B bez
--                          alokacji: konto techniczne b2b_client z migracji (sekcja 1b)
--   F-11 zapotrzebowania   R1 submitted dziś, R2 delivered, R3 submitted 20 dni, R4/R5 in_route;
--                          inwentaryzacja Rynek (2 dni), Dworzec (10 dni), Park bez inwentaryzacji
--   F-12 blokada partii    aktywne B1–B5, B7; zablokowana B6 (w mroźni)
--   F-13 trasy, porządki   trasy pending/delivered; stare: B2B O2, POS R3 (>14 dni), dostawa DP4
--                          (>7 dni)
--   F-14 produkcja         partie dzisiejsza młodsza niż 18 h (B4 Pistacja) i starsze; historia zasileń
--   F-15 magazyn           partie w mroźni (FIFO), DOJRZEWANIE (B4), ZALEGAJĄCE >14 dni (B5 Mango);
--                          odbiorcy (punkty, B2B), kierowca z autem
--   F-16 logistyka         O1/O2 submitted, O3 accepted, R1 submitted; logistyk lider Auto 2
--   F-17 auto              Auto 2: towar (B3) i dostawa DP3 na dziś dla logistyka
--   F-18 trasa kierowcy    Auto 1: dwa punkty na dziś (DP1 B2B, DP2 POS) z towarem na aucie
--   F-19 zwroty, straty    towar na Auto 2 ponad dostawę DP3 (2 szt. B3)
--   F-20 POS ekran         Rynek: stan (Czekolada 2 szt. = niski stan), inwentaryzacja, historia
--   F-21 inwentaryzacja    Rynek: poprzednia inwentaryzacja, optima, dzisiejsze zapotrzebowanie R1
--   F-22 braki, suche      wyniki braków inwentaryzacji Rynek, aktywne produkty suche z optimum
--   F-23 odbiór dostaw     DP7 (Rynek) i DP8 (Kawiarnia): delivered, recipient_confirmed = false
--   F-24 raport dzienny    pracownik punktu z PIN-em (Rynek); ekrany martwe (brak danych do UI)
--   F-25 katalog B2B       smaki B2B z widocznością, rezerwacje, młoda partia (dojrzewanie), alokacje
--   F-26 zamówienia B2B    zamówienia klienta we wszystkich statusach (aktywne i historia)
-- =====================================================================================================

-- -----------------------------------------------------------------------------------------------------
-- 1. Konta Auth (wzorzec Supabase local: auth.users + auth.identities); profil i alert tworzy trigger
--    on_auth_user_created (handle_new_user).
-- -----------------------------------------------------------------------------------------------------
WITH konta (id, email, imie) AS (
  VALUES
    ('a0000000-0000-4000-8000-000000000001'::uuid, 'admin@example.test',      'Seed Administrator'),
    ('a0000000-0000-4000-8000-000000000002'::uuid, 'prezes@example.test',     'Seed Prezes'),
    ('a0000000-0000-4000-8000-000000000003'::uuid, 'produkcja@example.test',  'Seed Produkcja'),
    ('a0000000-0000-4000-8000-000000000004'::uuid, 'magazyn@example.test',    'Seed Magazyn'),
    ('a0000000-0000-4000-8000-000000000005'::uuid, 'logistyka@example.test',  'Seed Logistyka'),
    ('a0000000-0000-4000-8000-000000000006'::uuid, 'kierowca@example.test',   'Seed Kierowca'),
    ('a0000000-0000-4000-8000-000000000007'::uuid, 'punkt@example.test',      'Seed Kierownik Punktu'),
    ('a0000000-0000-4000-8000-000000000008'::uuid, 'klient-b2b@example.test', 'Seed Klient Hurtowy'),
    ('a0000000-0000-4000-8000-000000000009'::uuid, 'bez-roli@example.test',   'Seed Bez Roli'),
    ('a0000000-0000-4000-8000-000000000010'::uuid, 'haslo-tymczasowe@example.test', 'Seed Hasło Tymczasowe')
),
haslo (wartosc) AS (
  SELECT 'seed-lokalne-haslo-testowe'::text -- hasło testowe, tylko lokalnie (ADR-003 pkt 5)
)
INSERT INTO auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change,
  email_change_token_current, phone_change, phone_change_token, reauthentication_token
)
SELECT
  '00000000-0000-0000-0000-000000000000'::uuid, k.id, 'authenticated', 'authenticated', k.email,
  extensions.crypt(h.wartosc, extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name', k.imie),
  now() - interval '30 days', now() - interval '30 days',
  '', '', '', '', '', '', '', ''
FROM konta k CROSS JOIN haslo h;

INSERT INTO auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
SELECT gen_random_uuid(), u.id, u.id::text,
       jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
       'email', now(), u.created_at, u.created_at
FROM auth.users u
WHERE u.email LIKE '%@example.test' AND u.encrypted_password IS NOT NULL;

INSERT INTO public.user_roles (user_id, role) VALUES
  ('a0000000-0000-4000-8000-000000000001', 'admin'),
  ('a0000000-0000-4000-8000-000000000002', 'admin'),
  ('a0000000-0000-4000-8000-000000000003', 'production_manager'),
  ('a0000000-0000-4000-8000-000000000004', 'warehouse'),
  ('a0000000-0000-4000-8000-000000000005', 'logistics'),
  ('a0000000-0000-4000-8000-000000000006', 'driver'),
  ('a0000000-0000-4000-8000-000000000007', 'pos_leader'),
  ('a0000000-0000-4000-8000-000000000008', 'b2b_client'),
  ('a0000000-0000-4000-8000-000000000010', 'warehouse');

-- Konto z hasłem tymczasowym (N18, ADR-043 pkt 8, W-93): własne hasło testowe, tylko lokalnie. Pozostałe
-- konta seeda mają stan „hasło własne” z wyzwalacza zaloz_stan_hasla (wstawienie jako postgres).
UPDATE auth.users SET encrypted_password = extensions.crypt('seed-tymczasowe-haslo-1', extensions.gen_salt('bf'))
WHERE id = 'a0000000-0000-4000-8000-000000000010';
UPDATE private.stan_hasla SET haslo_tymczasowe = true
WHERE user_id = 'a0000000-0000-4000-8000-000000000010';

-- Alerty „Nowa rejestracja” z triggera: konta z rolą nie czekają na rolę (zamknięte), zostaje
-- nierozwiązany alert konta bez roli.
UPDATE public.alerts SET is_resolved = true
WHERE message LIKE 'Nowa rejestracja:%' AND message NOT LIKE '%bez-roli@example.test%';

-- -----------------------------------------------------------------------------------------------------
-- 1b. Konta techniczne z migracji 20260423124558 (bez hasła, nie logują się): profile z migracji
--     20260423124559 dostają adresy i nazwy syntetyczne, a puste tokeny Auth zamiast NULL (lista
--     użytkowników w Auth admin API, F-03).
-- -----------------------------------------------------------------------------------------------------
UPDATE public.profiles p
SET email = u.email, name = 'Konto techniczne ' || left(u.id::text, 8)
FROM auth.users u
WHERE u.id = p.user_id AND u.email LIKE 'konto-techniczne-%@example.test';

UPDATE auth.users
SET confirmation_token = COALESCE(confirmation_token, ''),
    recovery_token = COALESCE(recovery_token, ''),
    email_change_token_new = COALESCE(email_change_token_new, ''),
    email_change = COALESCE(email_change, ''),
    email_change_token_current = COALESCE(email_change_token_current, ''),
    phone_change = COALESCE(phone_change, ''),
    phone_change_token = COALESCE(phone_change_token, ''),
    reauthentication_token = COALESCE(reauthentication_token, '')
WHERE email LIKE 'konto-techniczne-%@example.test';

-- -----------------------------------------------------------------------------------------------------
-- 2. Smaki (6 z migracji 20260206140828): widoczność B2B, klasyki.
-- -----------------------------------------------------------------------------------------------------
UPDATE public.flavors SET b2b_visible_qty = 15, default_net_weight = 4000 WHERE slug = 'smietanka';
UPDATE public.flavors SET b2b_visible_qty = 10, default_net_weight = 4000 WHERE slug = 'czekolada';
UPDATE public.flavors SET b2b_visible_qty = 5,  default_net_weight = 4000 WHERE slug = 'truskawka';
UPDATE public.flavors SET b2b_visible_qty = 6,  default_net_weight = 4000 WHERE slug = 'pistacja';

INSERT INTO public.ice_classics (flavor_id, classic_type)
SELECT id, 'cream'::public.classic_type FROM public.flavors WHERE slug = 'smietanka'
UNION ALL SELECT id, 'chocolate'::public.classic_type FROM public.flavors WHERE slug = 'czekolada'
UNION ALL SELECT id, 'strawberry'::public.classic_type FROM public.flavors WHERE slug = 'truskawka';

-- -----------------------------------------------------------------------------------------------------
-- 3. Lokalizacje (Mroźnia Centralna 4e26573c-… istnieje z migracji).
-- -----------------------------------------------------------------------------------------------------
UPDATE public.pos_locations SET freezer_capacity = 10000 WHERE id = '4e26573c-b007-4136-aea4-c2ba110dcda2';

INSERT INTO public.pos_locations (id, name, address, type, leader_id, has_display_case, has_pos_freezer, display_capacity, freezer_capacity) VALUES
  ('b0000000-0000-4000-8000-000000000001', 'Magazyn Suchy Testowy', 'ul. Testowa 1, 00-001 Testowo', 'dry_storage', NULL, false, false, 0, 0),
  ('b0000000-0000-4000-8000-000000000002', 'Punkt Testowy Rynek',   'ul. Testowa 2, 00-001 Testowo', 'pos', 'a0000000-0000-4000-8000-000000000007', true, true, 12, 20),
  ('b0000000-0000-4000-8000-000000000003', 'Punkt Testowy Park',    'ul. Testowa 3, 00-001 Testowo', 'pos', NULL, false, false, 0, 0),
  ('b0000000-0000-4000-8000-000000000004', 'Kawiarnia Testowa',     'ul. Testowa 4, 00-001 Testowo', 'b2b_virtual', 'a0000000-0000-4000-8000-000000000008', false, false, 0, 0),
  ('b0000000-0000-4000-8000-000000000005', 'Auto Testowe 1',        'Baza aut, 00-001 Testowo',      'truck', 'a0000000-0000-4000-8000-000000000006', false, false, 0, 0),
  ('b0000000-0000-4000-8000-000000000006', 'Auto Testowe 2',        'Baza aut, 00-001 Testowo',      'truck', 'a0000000-0000-4000-8000-000000000005', false, false, 0, 0),
  ('b0000000-0000-4000-8000-000000000007', 'Punkt Testowy Dworzec', 'ul. Testowa 7, 00-001 Testowo', 'pos', NULL, true, true, 8, 10);

-- Pracownik punktu z PIN-em (F-24, RPC verify_employee_pin); PIN testowy 1234, tylko lokalnie.
INSERT INTO public.point_employees (location_id, name, pin_hash) VALUES
  ('b0000000-0000-4000-8000-000000000002', 'Seed Sprzedawca', extensions.crypt('1234', extensions.gen_salt('bf')));

-- -----------------------------------------------------------------------------------------------------
-- 4. Konfiguracja POS i magazyn suchy (F-06, F-21, F-22).
-- -----------------------------------------------------------------------------------------------------
INSERT INTO public.dry_products (id, name, optimal_qty, is_active) VALUES
  ('c0000000-0000-4000-8000-000000000001', 'Wafle (karton)', 10, true),
  ('c0000000-0000-4000-8000-000000000002', 'Kubki 150 ml',   20, true),
  ('c0000000-0000-4000-8000-000000000003', 'Łyżeczki',       30, false);

INSERT INTO public.pos_classic_optimal_levels (pos_id, classic_type, optimal_qty) VALUES
  ('b0000000-0000-4000-8000-000000000002', 'cream', 4),
  ('b0000000-0000-4000-8000-000000000002', 'chocolate', 4),
  ('b0000000-0000-4000-8000-000000000002', 'strawberry', 2);

INSERT INTO public.pos_ice_optimal_levels (pos_id, category, optimal_qty) VALUES
  ('b0000000-0000-4000-8000-000000000002', 'Klasyczne', 6),
  ('b0000000-0000-4000-8000-000000000002', 'Owocowe', 4),
  ('b0000000-0000-4000-8000-000000000002', 'Premium', 2);

INSERT INTO public.pos_dry_optimal_levels (pos_id, dry_product_id, optimal_qty) VALUES
  ('b0000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000001', 10),
  ('b0000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000002', 20);

INSERT INTO public.dry_stock_reports (id, location_id, created_by, created_at) VALUES
  ('c1000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007', now() - interval '1 day');

INSERT INTO public.dry_stock_report_items (report_id, product_id, current_qty, optimal_qty, shortage_qty) VALUES
  ('c1000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', 4, 10, 6),
  ('c1000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000002', 25, 20, 0);

-- -----------------------------------------------------------------------------------------------------
-- 5. Partie produkcyjne (unikalne: smak + dzień produkcji) i ruch `production` do Mroźni.
--    B4 Pistacja: dziś, młodsza niż 18 h (DOJRZEWANIE). B5 Mango: 20 dni (ZALEGAJĄCE).
--    B6 Śmietanka: zablokowana. B7 Czekolada: resztki (leftover).
-- -----------------------------------------------------------------------------------------------------
INSERT INTO public.production_batches (id, batch_number, flavor_id, quantity, production_date, produced_by, created_at, status, blocked_by, blocked_at)
SELECT p.id, p.nr, f.id, p.ilosc, now() - p.wiek, 'a0000000-0000-4000-8000-000000000003', now() - p.wiek, p.status,
       CASE WHEN p.status = 'blocked' THEN 'a0000000-0000-4000-8000-000000000001'::uuid END,
       CASE WHEN p.status = 'blocked' THEN now() - interval '1 day' END
FROM (VALUES
  ('d0000000-0000-4000-8000-000000000001'::uuid, 'LOD-2026-9001', 'smietanka', 30, interval '10 days', 'active'),
  ('d0000000-0000-4000-8000-000000000002'::uuid, 'LOD-2026-9002', 'czekolada', 20, interval '3 days',  'active'),
  ('d0000000-0000-4000-8000-000000000003'::uuid, 'LOD-2026-9003', 'truskawka', 12, interval '2 days',  'active'),
  ('d0000000-0000-4000-8000-000000000004'::uuid, 'LOD-2026-9004', 'pistacja',   8, interval '0',       'active'),
  ('d0000000-0000-4000-8000-000000000005'::uuid, 'LOD-2026-9005', 'mango',      6, interval '20 days', 'active'),
  ('d0000000-0000-4000-8000-000000000006'::uuid, 'LOD-2026-9006', 'smietanka',  4, interval '5 days',  'blocked'),
  ('d0000000-0000-4000-8000-000000000007'::uuid, 'LOD-2026-9007', 'czekolada',  2, interval '4 days',  'active')
) AS p(id, nr, slug, ilosc, wiek, status)
JOIN public.flavors f ON f.slug = p.slug;

INSERT INTO public.inventory_moves (batch_id, from_location, to_location, quantity, type, batch_type, weight_net_total, created_by, notes, created_at)
SELECT b.id, NULL, '4e26573c-b007-4136-aea4-c2ba110dcda2', b.quantity, 'production',
       CASE WHEN b.batch_number = 'LOD-2026-9007' THEN 'leftover' ELSE 'full' END,
       CASE WHEN b.batch_number = 'LOD-2026-9007' THEN 3000 ELSE b.quantity * 4000 END,
       b.produced_by, NULL, b.created_at
FROM public.production_batches b
WHERE b.batch_number LIKE 'LOD-2026-90__';

-- -----------------------------------------------------------------------------------------------------
-- 6. Zamówienia B2B klienta (F-09, F-13, F-16, F-25, F-26) z pozycjami i rezerwacjami.
--    Aktywne rezerwacje tylko dla submitted/accepted (trigger trg_deactivate_reservations).
-- -----------------------------------------------------------------------------------------------------
INSERT INTO public.b2b_orders (id, client_id, status, delivery_date, notes, created_at, updated_at) VALUES
  ('e0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000008', 'submitted', (now() at time zone 'Europe/Warsaw')::date + 1,  'Seed: złożone', now() - interval '2 hours', now() - interval '2 hours'),
  ('e0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000008', 'submitted', (now() at time zone 'Europe/Warsaw')::date - 15, 'Seed: złożone ponad 14 dni temu', now() - interval '20 days', now() - interval '20 days'),
  ('e0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000008', 'accepted',  (now() at time zone 'Europe/Warsaw')::date + 1,  'Seed: przyjęte', now() - interval '1 day', now() - interval '1 day'),
  ('e0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000008', 'in_route',  (now() at time zone 'Europe/Warsaw')::date,      'Seed: w trasie (kierowca)', now() - interval '2 days', now()),
  ('e0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000008', 'delivered', (now() at time zone 'Europe/Warsaw')::date - 1,  'Seed: dostarczone', now() - interval '4 days', now() - interval '1 day'),
  ('e0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000008', 'cancelled', (now() at time zone 'Europe/Warsaw')::date + 2,  'Seed: anulowane', now() - interval '3 days', now() - interval '3 days'),
  ('e0000000-0000-4000-8000-000000000007', 'a0000000-0000-4000-8000-000000000008', 'in_route',  (now() at time zone 'Europe/Warsaw')::date,      'Seed: w trasie (logistyk)', now() - interval '1 day', now()),
  ('e0000000-0000-4000-8000-000000000008', 'a0000000-0000-4000-8000-000000000008', 'in_route',  (now() at time zone 'Europe/Warsaw')::date - 1,  'Seed: dostarczone, czeka na potwierdzenie odbioru', now() - interval '3 days', now() - interval '1 day');

INSERT INTO public.b2b_order_items (order_id, flavor_id, quantity, price)
SELECT z.order_id, f.id, z.ilosc, f.price
FROM (VALUES
  ('e0000000-0000-4000-8000-000000000001'::uuid, 'smietanka', 3),
  ('e0000000-0000-4000-8000-000000000002'::uuid, 'czekolada', 2),
  ('e0000000-0000-4000-8000-000000000003'::uuid, 'truskawka', 2),
  ('e0000000-0000-4000-8000-000000000004'::uuid, 'czekolada', 4),
  ('e0000000-0000-4000-8000-000000000005'::uuid, 'truskawka', 2),
  ('e0000000-0000-4000-8000-000000000006'::uuid, 'pistacja',  1),
  ('e0000000-0000-4000-8000-000000000007'::uuid, 'truskawka', 3),
  ('e0000000-0000-4000-8000-000000000008'::uuid, 'smietanka', 1)
) AS z(order_id, slug, ilosc)
JOIN public.flavors f ON f.slug = z.slug;

INSERT INTO public.b2b_reservations (order_id, flavor_id, quantity, is_active, created_at)
SELECT i.order_id, i.flavor_id, i.quantity, o.status IN ('submitted', 'accepted'), o.created_at
FROM public.b2b_order_items i
JOIN public.b2b_orders o ON o.id = i.order_id;

INSERT INTO public.b2b_allocations (client_id, flavor_id, max_quantity, period)
SELECT 'a0000000-0000-4000-8000-000000000008', f.id, a.limit_, a.okres
FROM (VALUES ('smietanka', 10, 'weekly'), ('pistacja', 4, 'monthly')) AS a(slug, limit_, okres)
JOIN public.flavors f ON f.slug = a.slug;

-- -----------------------------------------------------------------------------------------------------
-- 7. Zapotrzebowania punktów (F-11, F-13, F-16, F-21).
-- -----------------------------------------------------------------------------------------------------
INSERT INTO public.pos_requests (id, location_id, created_by, status, notes, created_at) VALUES
  ('f0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007', 'submitted', 'Automatyczne zapotrzebowanie z inwentaryzacji (seed)', now() - interval '1 hour'),
  ('f0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007', 'delivered', 'Seed: dostarczone', now() - interval '7 days'),
  ('f0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007', 'submitted', 'Seed: złożone ponad 14 dni temu', now() - interval '20 days'),
  ('f0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007', 'in_route',  'Seed: w trasie (kierowca)', now() - interval '1 day'),
  ('f0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007', 'in_route',  'Seed: dostarczone, czeka na potwierdzenie odbioru', now() - interval '3 days');

INSERT INTO public.pos_request_shortage_items (request_id, shortage_type, reference_key, quantity) VALUES
  ('f0000000-0000-4000-8000-000000000001', 'classic', 'cream', 2),
  ('f0000000-0000-4000-8000-000000000001', 'category', 'Owocowe', 4),
  ('f0000000-0000-4000-8000-000000000001', 'dry', 'c0000000-0000-4000-8000-000000000001', 6),
  ('f0000000-0000-4000-8000-000000000003', 'classic', 'chocolate', 2);

INSERT INTO public.pos_request_items (request_id, flavor_id, quantity)
SELECT r.request_id, f.id, r.ilosc
FROM (VALUES
  ('f0000000-0000-4000-8000-000000000002'::uuid, 'smietanka', 5),
  ('f0000000-0000-4000-8000-000000000004'::uuid, 'smietanka', 3),
  ('f0000000-0000-4000-8000-000000000005'::uuid, 'czekolada', 2)
) AS r(request_id, slug, ilosc)
JOIN public.flavors f ON f.slug = r.slug;

-- -----------------------------------------------------------------------------------------------------
-- 8. Inwentaryzacje punktów (F-11, F-20, F-21, F-22): Rynek 2 dni temu, Dworzec 10 dni temu,
--    Park bez inwentaryzacji.
-- -----------------------------------------------------------------------------------------------------
INSERT INTO public.pos_inventories (id, location_id, created_by, empty_containers_qty, created_at) VALUES
  ('f1000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007', 3, now() - interval '2 days'),
  ('f1000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000007', 'a0000000-0000-4000-8000-000000000001', 0, now() - interval '10 days');

INSERT INTO public.pos_inventory_items (inventory_id, flavor_id, section, quantity, display_top_grams, display_bottom_grams, freezer_units)
SELECT i.inventory_id, f.id, NULL, i.szafa, i.gora, i.dol, i.szafa
FROM (VALUES
  ('f1000000-0000-4000-8000-000000000001'::uuid, 'smietanka', 800, 600, 2),
  ('f1000000-0000-4000-8000-000000000001'::uuid, 'czekolada', 500, 0,   0),
  ('f1000000-0000-4000-8000-000000000002'::uuid, 'truskawka', 300, 300, 1)
) AS i(inventory_id, slug, gora, dol, szafa)
JOIN public.flavors f ON f.slug = i.slug;

INSERT INTO public.pos_inventory_dry_items (inventory_id, dry_product_id, quantity) VALUES
  ('f1000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', 4),
  ('f1000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000002', 25);

INSERT INTO public.pos_shortage_results (inventory_id, shortage_type, reference_key, optimal_qty, current_qty, shortage_qty) VALUES
  ('f1000000-0000-4000-8000-000000000001', 'classic', 'cream', 4, 2, 2),
  ('f1000000-0000-4000-8000-000000000001', 'category', 'Owocowe', 4, 0, 4),
  ('f1000000-0000-4000-8000-000000000001', 'dry', 'c0000000-0000-4000-8000-000000000001', 10, 4, 6);

-- -----------------------------------------------------------------------------------------------------
-- 9. Wydania na auta, trasy i dostawy (F-13, F-15–F-19, F-23).
--    Auto 1 (kierowca): DP1 (O4, B2B) i DP2 (R4, POS) na dziś; DP4 pending 10 dni temu;
--    DP5 (O5) i DP6 (R2) dostarczone i potwierdzone; DP7 (R5) i DP8 (O8) dostarczone bez
--    potwierdzenia odbiorcy. Auto 2 (logistyk): DP3 (O7) na dziś.
-- -----------------------------------------------------------------------------------------------------
INSERT INTO public.transfer_orders (id, recipient_type, recipient_id, recipient_name, created_by, order_id, created_at) VALUES
  ('91000000-0000-4000-8000-000000000001', 'b2b', 'b0000000-0000-4000-8000-000000000004', 'Kawiarnia Testowa',   'a0000000-0000-4000-8000-000000000005', 'e0000000-0000-4000-8000-000000000004', now() - interval '3 hours'),
  ('91000000-0000-4000-8000-000000000002', 'pos', 'b0000000-0000-4000-8000-000000000002', 'Punkt Testowy Rynek', 'a0000000-0000-4000-8000-000000000005', 'f0000000-0000-4000-8000-000000000004', now() - interval '3 hours'),
  ('91000000-0000-4000-8000-000000000003', 'b2b', 'b0000000-0000-4000-8000-000000000004', 'Kawiarnia Testowa',   'a0000000-0000-4000-8000-000000000005', 'e0000000-0000-4000-8000-000000000007', now() - interval '2 hours'),
  ('91000000-0000-4000-8000-000000000005', 'b2b', 'b0000000-0000-4000-8000-000000000004', 'Kawiarnia Testowa',   'a0000000-0000-4000-8000-000000000005', 'e0000000-0000-4000-8000-000000000005', now() - interval '2 days'),
  ('91000000-0000-4000-8000-000000000006', 'pos', 'b0000000-0000-4000-8000-000000000002', 'Punkt Testowy Rynek', 'a0000000-0000-4000-8000-000000000004', 'f0000000-0000-4000-8000-000000000002', now() - interval '6 days'),
  ('91000000-0000-4000-8000-000000000007', 'pos', 'b0000000-0000-4000-8000-000000000002', 'Punkt Testowy Rynek', 'a0000000-0000-4000-8000-000000000005', 'f0000000-0000-4000-8000-000000000005', now() - interval '2 days'),
  ('91000000-0000-4000-8000-000000000008', 'b2b', 'b0000000-0000-4000-8000-000000000004', 'Kawiarnia Testowa',   'a0000000-0000-4000-8000-000000000005', 'e0000000-0000-4000-8000-000000000008', now() - interval '2 days');

INSERT INTO public.transfer_order_items (transfer_order_id, batch_id, flavor_name, quantity)
SELECT t.transfer_order_id, b.id, f.name, t.ilosc
FROM (VALUES
  ('91000000-0000-4000-8000-000000000001'::uuid, 'LOD-2026-9002', 4),
  ('91000000-0000-4000-8000-000000000002'::uuid, 'LOD-2026-9001', 3),
  ('91000000-0000-4000-8000-000000000003'::uuid, 'LOD-2026-9003', 3),
  ('91000000-0000-4000-8000-000000000005'::uuid, 'LOD-2026-9003', 2),
  ('91000000-0000-4000-8000-000000000006'::uuid, 'LOD-2026-9001', 5),
  ('91000000-0000-4000-8000-000000000007'::uuid, 'LOD-2026-9002', 2),
  ('91000000-0000-4000-8000-000000000008'::uuid, 'LOD-2026-9001', 1)
) AS t(transfer_order_id, nr, ilosc)
JOIN public.production_batches b ON b.batch_number = t.nr
JOIN public.flavors f ON f.id = b.flavor_id;

INSERT INTO public.delivery_points (id, driver_id, location_id, transfer_order_id, name, address, status, delivery_date, delivered_at, recipient_confirmed, recipient_confirmed_at, created_at) VALUES
  ('92000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000004', '91000000-0000-4000-8000-000000000001', 'Kawiarnia Testowa',   'ul. Testowa 4, 00-001 Testowo', 'pending',   (now() at time zone 'Europe/Warsaw')::date,      NULL, false, NULL, now() - interval '3 hours'),
  ('92000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000002', '91000000-0000-4000-8000-000000000002', 'Punkt Testowy Rynek', 'ul. Testowa 2, 00-001 Testowo', 'pending',   (now() at time zone 'Europe/Warsaw')::date,      NULL, false, NULL, now() - interval '3 hours'),
  ('92000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000004', '91000000-0000-4000-8000-000000000003', 'Kawiarnia Testowa',   'ul. Testowa 4, 00-001 Testowo', 'pending',   (now() at time zone 'Europe/Warsaw')::date,      NULL, false, NULL, now() - interval '2 hours'),
  ('92000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000003', NULL,                                   'Punkt Testowy Park',  'ul. Testowa 3, 00-001 Testowo', 'pending',   (now() at time zone 'Europe/Warsaw')::date - 10, NULL, false, NULL, now() - interval '10 days'),
  ('92000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000004', '91000000-0000-4000-8000-000000000005', 'Kawiarnia Testowa',   'ul. Testowa 4, 00-001 Testowo', 'delivered', (now() at time zone 'Europe/Warsaw')::date - 1,  now() - interval '1 day', true, now() - interval '1 day', now() - interval '2 days'),
  ('92000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000002', '91000000-0000-4000-8000-000000000006', 'Punkt Testowy Rynek', 'ul. Testowa 2, 00-001 Testowo', 'delivered', (now() at time zone 'Europe/Warsaw')::date - 5,  now() - interval '5 days', true, now() - interval '5 days', now() - interval '6 days'),
  ('92000000-0000-4000-8000-000000000007', 'a0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000002', '91000000-0000-4000-8000-000000000007', 'Punkt Testowy Rynek', 'ul. Testowa 2, 00-001 Testowo', 'delivered', (now() at time zone 'Europe/Warsaw')::date - 1,  now() - interval '1 day', false, NULL, now() - interval '2 days'),
  ('92000000-0000-4000-8000-000000000008', 'a0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000004', '91000000-0000-4000-8000-000000000008', 'Kawiarnia Testowa',   'ul. Testowa 4, 00-001 Testowo', 'delivered', (now() at time zone 'Europe/Warsaw')::date - 1,  now() - interval '1 day', false, NULL, now() - interval '2 days');

INSERT INTO public.delivery_items (delivery_point_id, flavor_id, batch_id, quantity)
SELECT d.dp, b.flavor_id, b.id, d.ilosc
FROM (VALUES
  ('92000000-0000-4000-8000-000000000001'::uuid, 'LOD-2026-9002', 4),
  ('92000000-0000-4000-8000-000000000002'::uuid, 'LOD-2026-9001', 3),
  ('92000000-0000-4000-8000-000000000003'::uuid, 'LOD-2026-9003', 3),
  ('92000000-0000-4000-8000-000000000004'::uuid, 'LOD-2026-9005', 1),
  ('92000000-0000-4000-8000-000000000005'::uuid, 'LOD-2026-9003', 2),
  ('92000000-0000-4000-8000-000000000006'::uuid, 'LOD-2026-9001', 5),
  ('92000000-0000-4000-8000-000000000007'::uuid, 'LOD-2026-9002', 2),
  ('92000000-0000-4000-8000-000000000008'::uuid, 'LOD-2026-9001', 1)
) AS d(dp, nr, ilosc)
JOIN public.production_batches b ON b.batch_number = d.nr;

-- Ruchy magazynowe po produkcji, w kolejności czasu (trigger block_negative_stock pilnuje stanu).
-- M = Mroźnia Centralna, A1 = Auto Testowe 1, A2 = Auto Testowe 2.
INSERT INTO public.inventory_moves (batch_id, from_location, to_location, quantity, type, batch_type, created_by, notes, created_at)
SELECT b.id, r.z::uuid, r.do_::uuid, r.ilosc, r.typ::public.inventory_move_type, 'full', r.kto::uuid, r.uwagi, now() - r.wiek
FROM (VALUES
  -- B1 Śmietanka: M → A1 → Rynek (R2, DP6)
  ('LOD-2026-9001', '4e26573c-b007-4136-aea4-c2ba110dcda2', 'b0000000-0000-4000-8000-000000000005', 5, 'transfer', 'a0000000-0000-4000-8000-000000000004', 'Seed: wydanie na auto (R2)', interval '6 days'),
  ('LOD-2026-9001', 'b0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000002', 5, 'delivery', 'a0000000-0000-4000-8000-000000000006', 'Seed: dostawa (DP6)', interval '5 days'),
  -- B1 Śmietanka: M → A1 → Kawiarnia (O8, DP8, bez potwierdzenia odbiorcy)
  ('LOD-2026-9001', '4e26573c-b007-4136-aea4-c2ba110dcda2', 'b0000000-0000-4000-8000-000000000005', 1, 'transfer', 'a0000000-0000-4000-8000-000000000005', 'Seed: wydanie na auto (O8)', interval '2 days'),
  ('LOD-2026-9001', 'b0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000004', 1, 'delivery', 'a0000000-0000-4000-8000-000000000006', 'Seed: dostawa (DP8)', interval '1 day'),
  -- B1 Śmietanka: M → A1 na dziś (R4, DP2)
  ('LOD-2026-9001', '4e26573c-b007-4136-aea4-c2ba110dcda2', 'b0000000-0000-4000-8000-000000000005', 3, 'transfer', 'a0000000-0000-4000-8000-000000000005', 'Seed: wydanie na auto (R4)', interval '3 hours'),
  -- B2 Czekolada: M → A1 → Rynek (R5, DP7, bez potwierdzenia odbiorcy)
  ('LOD-2026-9002', '4e26573c-b007-4136-aea4-c2ba110dcda2', 'b0000000-0000-4000-8000-000000000005', 2, 'transfer', 'a0000000-0000-4000-8000-000000000005', 'Seed: wydanie na auto (R5)', interval '2 days'),
  ('LOD-2026-9002', 'b0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000002', 2, 'delivery', 'a0000000-0000-4000-8000-000000000006', 'Seed: dostawa (DP7)', interval '1 day'),
  -- B2 Czekolada: korekta mroźni i M → A1 na dziś (O4, DP1)
  ('LOD-2026-9002', '4e26573c-b007-4136-aea4-c2ba110dcda2', NULL, 1, 'correction', 'a0000000-0000-4000-8000-000000000001', 'Korekta testowa (seed)', interval '30 hours'),
  ('LOD-2026-9002', '4e26573c-b007-4136-aea4-c2ba110dcda2', 'b0000000-0000-4000-8000-000000000005', 4, 'transfer', 'a0000000-0000-4000-8000-000000000005', 'Seed: wydanie na auto (O4)', interval '3 hours'),
  -- B3 Truskawka: M → A1 → Kawiarnia (O5, DP5)
  ('LOD-2026-9003', '4e26573c-b007-4136-aea4-c2ba110dcda2', 'b0000000-0000-4000-8000-000000000005', 2, 'transfer', 'a0000000-0000-4000-8000-000000000005', 'Seed: wydanie na auto (O5)', interval '40 hours'),
  ('LOD-2026-9003', 'b0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000004', 2, 'delivery', 'a0000000-0000-4000-8000-000000000006', 'Seed: dostawa (DP5)', interval '1 day'),
  -- B3 Truskawka: M → A2 na dziś (O7, DP3: 3 szt.) i 2 szt. do zwrotu/straty (F-19)
  ('LOD-2026-9003', '4e26573c-b007-4136-aea4-c2ba110dcda2', 'b0000000-0000-4000-8000-000000000006', 5, 'transfer', 'a0000000-0000-4000-8000-000000000005', 'Seed: wydanie na auto (O7)', interval '2 hours'),
  -- B5 Mango: strata w mroźni
  ('LOD-2026-9005', '4e26573c-b007-4136-aea4-c2ba110dcda2', NULL, 1, 'loss', 'a0000000-0000-4000-8000-000000000004', 'Seed: uszkodzone opakowanie', interval '3 days')
) AS r(nr, z, do_, ilosc, typ, kto, uwagi, wiek)
JOIN public.production_batches b ON b.batch_number = r.nr
ORDER BY r.wiek DESC;

-- -----------------------------------------------------------------------------------------------------
-- 10. Alerty (F-02, F-12): nierozwiązany błąd blokady partii i rozwiązana informacja.
-- -----------------------------------------------------------------------------------------------------
INSERT INTO public.alerts (type, message, location, is_resolved, created_at) VALUES
  ('error', 'Partia LOD-2026-9006 (Śmietanka) zablokowana: test seeda', 'Mroźnia Centralna', false, now() - interval '1 day'),
  ('info',  'Seed: archiwalna informacja systemowa', 'System', true, now() - interval '9 days');

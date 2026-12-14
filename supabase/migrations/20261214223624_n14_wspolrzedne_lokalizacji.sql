-- N14 (issue #190, T53; W-79/K6, ADR-035 pkt 1): współrzędne lokalizacji.
--
-- Expand: dwie opcjonalne kolumny pos_locations.lat i lng (double precision NULL, te same nazwy co w
-- delivery_points) bez wartości domyślnej, z ograniczeniami zakresu i pary. Istniejące wiersze mają
-- NULL i spełniają ograniczenia, więc ADD CONSTRAINT nie zmienia danych. Bez nowych polityk, funkcji i
-- grantów: kolumny dziedziczą polityki pos_locations (odczyt dla zalogowanych z rolą, zapis
-- administrator i Prezes przez is_admin_or_ceo). Poprzednia wersja aplikacji (Lovable) nie czyta nowych
-- kolumn i działa bez zmian. Cofnięcie (contract) dopiero w kolejnym wydaniu, po decyzji.

alter table public.pos_locations
  add column if not exists lat double precision,
  add column if not exists lng double precision;

comment on column public.pos_locations.lat is
  'Szerokość geograficzna miejsca punktu (stopnie dziesiętne, od -90 do 90); NULL razem z lng (N14, ADR-035).';
comment on column public.pos_locations.lng is
  'Długość geograficzna miejsca punktu (stopnie dziesiętne, od -180 do 180); NULL razem z lat (N14, ADR-035).';

alter table public.pos_locations
  add constraint pos_locations_lat_zakres check (lat between -90 and 90),
  add constraint pos_locations_lng_zakres check (lng between -180 and 180),
  add constraint pos_locations_wspolrzedne_para check ((lat is null) = (lng is null));

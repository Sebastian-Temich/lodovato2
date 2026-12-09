-- N12 (issue #118, T34; ADR-031 pkt 1–4, 7–10; karta W-69): matryca uprawnień do widoków aplikacji.
--
--   - public.uprawnienia_widokow: tylko 73 dozwolone pary (widok, rola) z ADR-031 pkt 1, wszystkie
--     dozwolony = true (dzisiejsze uprawnienia, R5, K1); para niedozwolona nie istnieje (R4);
--   - public.uprawnienia_widokow_historia: dziennik zmian, tylko do dopisywania (R6, K6);
--   - zapis wyłącznie funkcją public.zapisz_uprawnienia_widokow (tylko administrator, blokada wersji),
--     wersja dla ekranu z public.wersja_uprawnien_widokow (ADR-031 pkt 3).
--
-- Granica (ADR-031 pkt 7, decyzja 6 właściciela): RLS danych, polityki, granty i RPC paneli bez zmian.
-- Matryca ukrywa widoki w aplikacji, nie odbiera danych przez API (dowód: test integracyjny W-69/K10).
--
-- Zgodność wstecz (expand): dwie nowe tabele i dwie nowe funkcje; istniejące obiekty bez zmian. Stara
-- aplikacja ich nie czyta; nowa na bazie bez tej migracji wraca do uprawnień z rejestru (ADR-031 pkt 6).
--
-- Cofnięcie (nowa migracja, bez edycji tej; ADR-031 pkt 10; historia przepada, do potwierdzenia przez
-- właściciela przy cofnięciu):
--   drop function if exists public.zapisz_uprawnienia_widokow(jsonb, bigint);
--   drop function if exists public.wersja_uprawnien_widokow();
--   drop table if exists public.uprawnienia_widokow_historia;
--   drop table if exists public.uprawnienia_widokow;
--   oraz w supabase/tests/katalog.sql i rls_macierz.sql wpisy sprzed N12 uprawnień (33 tabele).
-- Migracja tylko lokalnie i w CI; nie jest stosowana w bazie w chmurze (ADR-031 pkt 11).

-- ---------------------------------------------------------------------------------------------
-- 1. Matryca (ADR-031 pkt 2).
-- ---------------------------------------------------------------------------------------------
create table public.uprawnienia_widokow (
  widok text not null,
  rola public.app_role not null,
  dozwolony boolean not null default true,
  zmieniono timestamptz not null default now(),
  primary key (widok, rola),
  constraint uprawnienia_widokow_bez_admina check (rola <> 'admin'),
  constraint uprawnienia_widokow_klucz check (widok ~ '^[a-z0-9_]+\.[a-z0-9_]+$')
);

comment on table public.uprawnienia_widokow is
  'N12, ADR-031: widoki aplikacji dla ról (tylko dozwolone pary). Zapis wyłącznie przez public.zapisz_uprawnienia_widokow.';

-- 73 dozwolone pary z ADR-031 pkt 1 w kolejności menu v2 (rejestr src/lib/widoki.ts; zgodność sprawdza
-- tests/jednostkowe/widoki-rejestr.test.ts). admin.uprawnienia jest poza matrycą (tylko administrator).
insert into public.uprawnienia_widokow (widok, rola) values
  -- admin (/admin): ceo
  ('admin.pulpit', 'ceo'),
  ('admin.zamowienia_b2b', 'ceo'),
  ('admin.zamowienia_pos', 'ceo'),
  ('admin.trasy', 'ceo'),
  ('admin.mroznia', 'ceo'),
  ('admin.stan_pos', 'ceo'),
  ('admin.stan_globalny', 'ceo'),
  ('admin.magazyn_suchy', 'ceo'),
  ('admin.produkty', 'ceo'),
  ('admin.lokalizacje', 'ceo'),
  ('admin.alokacje', 'ceo'),
  ('admin.dziennik', 'ceo'),
  ('admin.korekty', 'ceo'),
  ('admin.bezpieczenstwo', 'ceo'),
  ('admin.porzadkowanie', 'ceo'),
  ('admin.uzytkownicy', 'ceo'),
  ('admin.konfiguracja_pos', 'ceo'),
  -- produkcja (/production): production_manager, ceo
  ('produkcja.zasilenie', 'production_manager'),
  ('produkcja.zasilenie', 'ceo'),
  ('produkcja.mroznia', 'production_manager'),
  ('produkcja.mroznia', 'ceo'),
  ('produkcja.smaki', 'production_manager'),
  ('produkcja.smaki', 'ceo'),
  ('produkcja.historia', 'production_manager'),
  ('produkcja.historia', 'ceo'),
  -- magazyn (/warehouse): warehouse, ceo
  ('magazyn.stan', 'warehouse'),
  ('magazyn.stan', 'ceo'),
  ('magazyn.wydanie', 'warehouse'),
  ('magazyn.wydanie', 'ceo'),
  ('magazyn.zwroty', 'warehouse'),
  ('magazyn.zwroty', 'ceo'),
  ('magazyn.straty', 'warehouse'),
  ('magazyn.straty', 'ceo'),
  -- logistyka (/logistics): logistics, driver, ceo
  ('logistyka.pulpit', 'logistics'),
  ('logistyka.pulpit', 'driver'),
  ('logistyka.pulpit', 'ceo'),
  ('logistyka.kompletacja', 'logistics'),
  ('logistyka.kompletacja', 'driver'),
  ('logistyka.kompletacja', 'ceo'),
  ('logistyka.auto', 'logistics'),
  ('logistyka.auto', 'driver'),
  ('logistyka.auto', 'ceo'),
  ('logistyka.trasy', 'logistics'),
  ('logistyka.trasy', 'driver'),
  ('logistyka.trasy', 'ceo'),
  ('logistyka.zwroty', 'logistics'),
  ('logistyka.zwroty', 'driver'),
  ('logistyka.zwroty', 'ceo'),
  ('logistyka.mroznia', 'logistics'),
  ('logistyka.mroznia', 'driver'),
  ('logistyka.mroznia', 'ceo'),
  -- pos (/pos): pos_leader, ceo
  ('pos.start', 'pos_leader'),
  ('pos.start', 'ceo'),
  ('pos.stan', 'pos_leader'),
  ('pos.stan', 'ceo'),
  ('pos.inwentaryzacja', 'pos_leader'),
  ('pos.inwentaryzacja', 'ceo'),
  ('pos.dostawy', 'pos_leader'),
  ('pos.dostawy', 'ceo'),
  ('pos.braki', 'pos_leader'),
  ('pos.braki', 'ceo'),
  ('pos.magazyn_suchy', 'pos_leader'),
  ('pos.magazyn_suchy', 'ceo'),
  ('pos.historia', 'pos_leader'),
  ('pos.historia', 'ceo'),
  -- b2b (/b2b): b2b_client, ceo
  ('b2b.start', 'b2b_client'),
  ('b2b.start', 'ceo'),
  ('b2b.katalog', 'b2b_client'),
  ('b2b.katalog', 'ceo'),
  ('b2b.zamowienia', 'b2b_client'),
  ('b2b.zamowienia', 'ceo'),
  ('b2b.dostawy', 'b2b_client'),
  ('b2b.dostawy', 'ceo');

-- ---------------------------------------------------------------------------------------------
-- 2. Historia zmian (ADR-031 pkt 2, 4): wpisy powstają wyłącznie w public.zapisz_uprawnienia_widokow.
-- ---------------------------------------------------------------------------------------------
create table public.uprawnienia_widokow_historia (
  id bigint generated always as identity primary key,
  kiedy timestamptz not null default now(),
  kto uuid references auth.users(id) on delete set null,
  widok text not null,
  rola public.app_role not null,
  stara boolean not null,
  nowa boolean not null
);

comment on table public.uprawnienia_widokow_historia is
  'N12, ADR-031: historia zmian matrycy uprawnień do widoków, tylko do dopisywania (funkcja zapisu).';

-- Indeks klucza obcego (usunięcie konta ustawia kto = null bez pełnego skanu historii).
create index uprawnienia_widokow_historia_kto_idx on public.uprawnienia_widokow_historia (kto);

-- ---------------------------------------------------------------------------------------------
-- 3. RLS i granty (ADR-031 pkt 2, 4): tylko SELECT; anon bez dostępu; zapis tylko funkcją.
-- ---------------------------------------------------------------------------------------------
alter table public.uprawnienia_widokow enable row level security;
alter table public.uprawnienia_widokow_historia enable row level security;

-- Administrator widzi całą matrycę, pozostałe role tylko wiersze własnej roli (nawigacja; Prezes widzi
-- tylko kolumnę ceo). Konto bez roli nie widzi nic.
create policy "Admins and own role read view permissions (N12)"
  on public.uprawnienia_widokow
  for select
  to authenticated
  using (
    public.has_role((select auth.uid()), 'admin'::public.app_role)
    or public.has_role((select auth.uid()), rola)
  );

create policy "Admins read view permission history (N12)"
  on public.uprawnienia_widokow_historia
  for select
  to authenticated
  using (public.has_role((select auth.uid()), 'admin'::public.app_role));

revoke insert, update, delete, truncate on public.uprawnienia_widokow from public, anon, authenticated;
revoke insert, update, delete, truncate on public.uprawnienia_widokow_historia from public, anon, authenticated;
revoke all on public.uprawnienia_widokow from anon;
revoke all on public.uprawnienia_widokow_historia from anon;
revoke references, trigger on public.uprawnienia_widokow from public, authenticated;
revoke references, trigger on public.uprawnienia_widokow_historia from public, authenticated;
revoke all on sequence public.uprawnienia_widokow_historia_id_seq from public, anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- 4. Wersja matrycy dla ekranu (ADR-031 pkt 3): coalesce(max(id), 0) historii, tylko administrator.
-- ---------------------------------------------------------------------------------------------
create or replace function public.wersja_uprawnien_widokow()
returns bigint
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  _uid uuid := (select auth.uid());
begin
  if _uid is null or not public.has_role(_uid, 'admin'::public.app_role) then
    raise exception 'NOT_AUTHORIZED' using errcode = '42501';
  end if;
  return (select coalesce(max(h.id), 0) from public.uprawnienia_widokow_historia h);
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 5. Zapis matrycy (ADR-031 pkt 3; W-69 R1, R6, K5–K8).
--    _zmiany: tablica obiektów {widok: text, rola: text, dozwolony: boolean}; _wersja: wersja, na której
--    administrator zaczął edycję (wynik wersja_uprawnien_widokow albo poprzedniego zapisu).
--    Wynik: {wersja: bigint, zmienione: integer}. Błędy: NOT_AUTHORIZED (42501), NIEDOZWOLONE (22023),
--    KONFLIKT_WERSJI (P0001); przy błędzie nic się nie zapisuje.
-- ---------------------------------------------------------------------------------------------
create or replace function public.zapisz_uprawnienia_widokow(_zmiany jsonb, _wersja bigint)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  _uid uuid := (select auth.uid());
  _bledne integer;
  _pozycje integer;
  _pary integer;
  _zmienione integer;
  _biezaca bigint;
begin
  -- R1, K5: tylko administrator (także Prezes dostaje odmowę).
  if _uid is null or not public.has_role(_uid, 'admin'::public.app_role) then
    raise exception 'NOT_AUTHORIZED' using errcode = '42501';
  end if;

  if _zmiany is null or pg_catalog.jsonb_typeof(_zmiany) <> 'array' then
    raise exception 'NIEDOZWOLONE' using errcode = '22023';
  end if;

  -- Zapisy szeregowane: odczyt wersji i zmiana w jednej sekcji krytycznej (do końca transakcji).
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('uprawnienia_widokow', 0));

  -- K8: każda pozycja to istniejąca para matrycy z wartością logiczną; para spoza R4, rola admin, nieznany
  -- widok albo zły format → NIEDOZWOLONE. Ta sama para dwa razy w jednym zapisie też (niejednoznaczna).
  select count(*) filter (
           where pg_catalog.jsonb_typeof(e) is distinct from 'object'
              or pg_catalog.jsonb_typeof(e -> 'widok') is distinct from 'string'
              or pg_catalog.jsonb_typeof(e -> 'rola') is distinct from 'string'
              or pg_catalog.jsonb_typeof(e -> 'dozwolony') is distinct from 'boolean'
              or not exists (
                select 1 from public.uprawnienia_widokow u
                where u.widok = e ->> 'widok' and u.rola::text = e ->> 'rola')),
         count(*),
         count(distinct (e ->> 'widok') || '|' || (e ->> 'rola'))
    into _bledne, _pozycje, _pary
  from pg_catalog.jsonb_array_elements(_zmiany) e;

  if _bledne > 0 or _pary <> _pozycje then
    raise exception 'NIEDOZWOLONE' using errcode = '22023';
  end if;

  -- Pozycje równe bieżącej wartości są pomijane (podwójne kliknięcie, ponowienie).
  select count(*) into _zmienione
  from pg_catalog.jsonb_array_elements(_zmiany) e
  join public.uprawnienia_widokow u on u.widok = e ->> 'widok' and u.rola::text = e ->> 'rola'
  where u.dozwolony <> (e ->> 'dozwolony')::boolean;

  _biezaca := (select coalesce(max(h.id), 0) from public.uprawnienia_widokow_historia h);

  if _zmienione = 0 then
    return pg_catalog.jsonb_build_object('wersja', _biezaca, 'zmienione', 0);
  end if;

  -- K7: optymistyczna blokada; nieaktualna wersja → nic się nie zapisuje.
  if _wersja is distinct from _biezaca then
    raise exception 'KONFLIKT_WERSJI';
  end if;

  -- R6, K6: zmiana i jeden wpis historii na każde zmienione pole, w jednej transakcji.
  with zmiany as (
    select e ->> 'widok' as widok, e ->> 'rola' as rola, (e ->> 'dozwolony')::boolean as nowa
    from pg_catalog.jsonb_array_elements(_zmiany) e
  ),
  zapisane as (
    update public.uprawnienia_widokow u
    set dozwolony = z.nowa, zmieniono = now()
    from zmiany z
    where u.widok = z.widok and u.rola::text = z.rola and u.dozwolony <> z.nowa
    returning u.widok, u.rola, z.nowa
  )
  insert into public.uprawnienia_widokow_historia (kto, widok, rola, stara, nowa)
  select _uid, s.widok, s.rola, not s.nowa, s.nowa
  from zapisane s
  order by s.widok, s.rola;

  return pg_catalog.jsonb_build_object(
    'wersja', (select coalesce(max(h.id), 0) from public.uprawnienia_widokow_historia h),
    'zmienione', _zmienione);
end;
$$;

revoke all on function public.wersja_uprawnien_widokow() from public, anon;
revoke all on function public.zapisz_uprawnienia_widokow(jsonb, bigint) from public, anon;
grant execute on function public.wersja_uprawnien_widokow() to authenticated;
grant execute on function public.zapisz_uprawnienia_widokow(jsonb, bigint) to authenticated;

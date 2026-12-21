-- N18 (issue #260, T75): hasło tymczasowe z blokadą w bazie, konta tylko ze zgodą administratora.
-- ADR-043 pkt 1–3, 7, 8; karty W-93 (R1, R2, R5, R10, K2, K6) i W-92 (R1, R2, K2).
--
--   1. private.stan_hasla: stan hasła każdego konta; wiersz zakłada wyzwalacz AFTER INSERT na auth.users
--      (konto z Supabase Auth jest tymczasowe, konto wstawione jako postgres nie);
--   2. private.sesja_zablokowana(): wołający z hasłem tymczasowym albo tokenem sprzed sesje_wazne_od;
--      pomocniki ról zwracają wtedy false, a polityki AS RESTRICTIVE odmawiają na każdej tabeli public;
--   3. private.zgody_zalozenia i wyzwalacz BEFORE INSERT na auth.users: Supabase Auth zakłada konto tylko na
--      adres z ważną, jednorazową zgodą (signUp odrzucony bez sekcji [auth] w config.toml, ADR-002 pkt 3);
--   4. RPC w public: dwa odczyty stanu dla authenticated i pięć funkcji tylko dla service_role;
--   5. istniejące konta dostają hasło tymczasowe (raz).
--
-- Nowa tabela public z RLS wymaga własnej polityki „Blokada sesji (N18)” (pilnuje katalog.sql).
--
-- Zgodność wstecz (expand): nowe tabele, funkcje, wyzwalacze i polityki; pomocniki ról z tą samą sygnaturą,
-- search_path i grantami, inny wynik tylko dla zablokowanej sesji. Od migracji do publikacji aplikacji z
-- ekranem „Ustaw własne hasło” istniejące konta nie zobaczą danych: migracja i publikacja idą razem
-- (ADR-043 pkt 7).
--
-- Migracja tylko lokalnie i w CI: agenci nie stosują jej w chmurze i nie publikują w Lovable.
--
-- Cofnięcie (nowa migracja, bez edycji tej): drop policy „Blokada sesji (N18)” z każdej tabeli public;
-- treść has_role i is_admin_or_ceo z 20260206140828, has_any_role z 20261205122310; drop trigger
-- straz_zakladania_kont i zaloz_stan_hasla na auth.users; drop function RPC i funkcji private N18;
-- drop table private.zgody_zalozenia, private.stan_hasla.

-- ---------------------------------------------------------------------------------------------
-- 1. Stan hasła (ADR-043 pkt 1).
-- ---------------------------------------------------------------------------------------------
create table private.stan_hasla (
  user_id uuid primary key references auth.users (id) on delete cascade,
  haslo_tymczasowe boolean not null default true,
  sesje_wazne_od timestamptz not null default now(),
  zmieniono_o timestamptz
);
comment on table private.stan_hasla is
  'N18, ADR-043 pkt 1: hasło tymczasowe i chwila, od której tokeny konta są ważne. Zapis tylko funkcjami N18.';
revoke all on table private.stan_hasla from public, anon, authenticated, service_role;

create function private.zaloz_stan_hasla()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- session_user nie zmienia się w SECURITY DEFINER: Supabase Auth łączy się jako supabase_auth_admin.
  insert into private.stan_hasla (user_id, haslo_tymczasowe)
  values (NEW.id, session_user = 'supabase_auth_admin')
  on conflict (user_id) do nothing;
  return NEW;
end;
$$;
comment on function private.zaloz_stan_hasla() is
  'N18, ADR-043 pkt 1: wiersz stanu hasła nowego konta (z Supabase Auth: tymczasowe).';
revoke all on function private.zaloz_stan_hasla() from public, anon, authenticated, service_role;

create trigger zaloz_stan_hasla
  after insert on auth.users
  for each row execute function private.zaloz_stan_hasla();

-- ---------------------------------------------------------------------------------------------
-- 2. Blokada wołającego (ADR-043 pkt 2).
-- ---------------------------------------------------------------------------------------------
-- Token bez iat (tylko pgTAP) pomija porównanie; token wydany w tej samej sekundzie co zmiana jest ważny.
create function private.iat_aktualny(_sesje_wazne_od timestamptz)
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(
    (auth.jwt() ->> 'iat')::numeric >= floor(extract(epoch from _sesje_wazne_od)),
    true
  );
$$;
comment on function private.iat_aktualny(timestamptz) is
  'N18, ADR-043 pkt 2: czy token wołającego nie jest sprzed podanej chwili (do pełnej sekundy).';
revoke all on function private.iat_aktualny(timestamptz) from public, anon, authenticated, service_role;

create function private.sesja_zablokowana()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when (select auth.uid()) is null then false
    else coalesce(
      (select s.haslo_tymczasowe or not private.iat_aktualny(s.sesje_wazne_od)
         from private.stan_hasla s
        where s.user_id = (select auth.uid())),
      true -- brak wiersza to błąd danych: odmowa
    )
  end;
$$;
comment on function private.sesja_zablokowana() is
  'N18, ADR-043 pkt 2: wołający ma hasło tymczasowe, stary token albo nie ma wiersza stanu hasła.';
revoke all on function private.sesja_zablokowana() from public, anon, authenticated, service_role;
grant execute on function private.sesja_zablokowana() to authenticated;

-- Pomocniki ról: false dla zablokowanego wołającego, pytanie o inne konto bez zmian. Funkcje
-- is_pos_leader_for_location i ma_uprawnienia_logistyki wymagają has_role(_user_id, …), więc dziedziczą
-- blokadę bez zmiany treści.
create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = _user_id
      and role = _role
  )
  and not (_user_id is not distinct from auth.uid() and private.sesja_zablokowana())
$$;

create or replace function public.is_admin_or_ceo(_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = _user_id
      and role in ('admin', 'ceo')
  )
  and not (_user_id is not distinct from auth.uid() and private.sesja_zablokowana())
$$;

create or replace function private.has_any_role()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.user_roles where user_id = (select auth.uid()))
    and not private.sesja_zablokowana();
$$;

-- Polityka restrykcyjna na każdej tabeli public z RLS, także bez pomocników ról (np. własny profil).
do $$
declare
  _tabela name;
begin
  for _tabela in select tablename from pg_catalog.pg_tables where schemaname = 'public' and rowsecurity order by tablename loop
    execute format(
      'create policy "Blokada sesji (N18)" on public.%I as restrictive for all to authenticated '
      'using (not (select private.sesja_zablokowana())) with check (not (select private.sesja_zablokowana()))',
      _tabela);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 3. Zakładanie kont tylko ze zgodą (ADR-043 pkt 3).
-- ---------------------------------------------------------------------------------------------
create table private.zgody_zalozenia (
  email text primary key,
  wazna_do timestamptz not null
);
comment on table private.zgody_zalozenia is
  'N18, ADR-043 pkt 3: jednorazowe zgody administratora na założenie konta (adres małymi literami, 5 minut).';
revoke all on table private.zgody_zalozenia from public, anon, authenticated, service_role;

create function private.straz_zakladania_kont()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if session_user <> 'supabase_auth_admin' then
    return NEW; -- seed, migracje i pgTAP
  end if;
  delete from private.zgody_zalozenia
  where email = lower(btrim(NEW.email)) and wazna_do > now();
  if not found then
    raise exception 'Konto zakłada tylko administrator.' using errcode = '42501';
  end if;
  return NEW;
end;
$$;
comment on function private.straz_zakladania_kont() is
  'N18, ADR-043 pkt 3: Supabase Auth zakłada konto tylko na adres z ważną zgodą, którą zużywa.';
revoke all on function private.straz_zakladania_kont() from public, anon, authenticated, service_role;

create trigger straz_zakladania_kont
  before insert on auth.users
  for each row execute function private.straz_zakladania_kont();

-- ---------------------------------------------------------------------------------------------
-- 4. Zapis stanu: logika w private, RPC w public tylko dla service_role (ADR-043 pkt 1).
-- ---------------------------------------------------------------------------------------------
create function private.haslo_oznacz_tymczasowe(_user_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into private.stan_hasla (user_id, haslo_tymczasowe, sesje_wazne_od)
  values (_user_id, true, now())
  on conflict (user_id) do update
    set haslo_tymczasowe = excluded.haslo_tymczasowe, sesje_wazne_od = excluded.sesje_wazne_od;
$$;

create function private.haslo_zakoncz_zmiane(_user_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into private.stan_hasla (user_id, haslo_tymczasowe, sesje_wazne_od, zmieniono_o)
  values (_user_id, false, now(), now())
  on conflict (user_id) do update
    set haslo_tymczasowe = excluded.haslo_tymczasowe,
        sesje_wazne_od = excluded.sesje_wazne_od,
        zmieniono_o = excluded.zmieniono_o;
$$;

-- Tokeny odświeżania znikają kaskadowo z sesją.
create function private.konto_usun_sesje(_user_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from auth.sessions where user_id = _user_id;
$$;

create function private.konto_zgoda_zalozenia(_email text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  _adres text := lower(btrim(_email));
begin
  if coalesce(_adres, '') = '' then
    raise exception 'Zgoda wymaga adresu e-mail.' using errcode = '22023';
  end if;
  delete from private.zgody_zalozenia where wazna_do <= now();
  insert into private.zgody_zalozenia (email, wazna_do)
  values (_adres, now() + interval '5 minutes')
  on conflict (email) do update set wazna_do = excluded.wazna_do;
end;
$$;

create function private.konto_cofnij_zgode(_email text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from private.zgody_zalozenia where email = lower(btrim(_email));
$$;

create function public.haslo_oznacz_tymczasowe(_user_id uuid)
returns void language sql security definer set search_path = ''
as $$ select private.haslo_oznacz_tymczasowe(_user_id); $$;

create function public.haslo_zakoncz_zmiane(_user_id uuid)
returns void language sql security definer set search_path = ''
as $$ select private.haslo_zakoncz_zmiane(_user_id); $$;

create function public.konto_usun_sesje(_user_id uuid)
returns void language sql security definer set search_path = ''
as $$ select private.konto_usun_sesje(_user_id); $$;

create function public.konto_zgoda_zalozenia(_email text)
returns void language sql security definer set search_path = ''
as $$ select private.konto_zgoda_zalozenia(_email); $$;

create function public.konto_cofnij_zgode(_email text)
returns void language sql security definer set search_path = ''
as $$ select private.konto_cofnij_zgode(_email); $$;

revoke all on function
  private.haslo_oznacz_tymczasowe(uuid), private.haslo_zakoncz_zmiane(uuid), private.konto_usun_sesje(uuid),
  private.konto_zgoda_zalozenia(text), private.konto_cofnij_zgode(text)
  from public, anon, authenticated, service_role;
revoke all on function
  public.haslo_oznacz_tymczasowe(uuid), public.haslo_zakoncz_zmiane(uuid), public.konto_usun_sesje(uuid),
  public.konto_zgoda_zalozenia(text), public.konto_cofnij_zgode(text)
  from public, anon, authenticated, service_role;
grant execute on function
  public.haslo_oznacz_tymczasowe(uuid), public.haslo_zakoncz_zmiane(uuid), public.konto_usun_sesje(uuid),
  public.konto_zgoda_zalozenia(text), public.konto_cofnij_zgode(text)
  to service_role;

-- Odczyt stanu wołającego (ADR-043 pkt 2), dostępny także przy blokadzie. Bez wiersza stanu: odmowa w obu
-- polach, jak w sesja_zablokowana().
create function public.stan_mojego_hasla()
returns table (haslo_tymczasowe boolean, token_aktualny boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(s.haslo_tymczasowe, true),
         s.user_id is not null and private.iat_aktualny(s.sesje_wazne_od)
  from (select auth.uid() as uid) ja
  left join private.stan_hasla s on s.user_id = ja.uid;
$$;
comment on function public.stan_mojego_hasla() is
  'N18, ADR-043 pkt 2: czy wołający ma hasło tymczasowe i czy jego token jest aktualny.';

-- SECURITY INVOKER: authenticated ma EXECUTE na private.sesja_zablokowana().
create function public.czy_sesja_zablokowana()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select private.sesja_zablokowana();
$$;
comment on function public.czy_sesja_zablokowana() is
  'N18, ADR-043 pkt 2: blokada sesji wołającego dla edge functions (token użytkownika).';

revoke all on function public.stan_mojego_hasla(), public.czy_sesja_zablokowana()
  from public, anon, authenticated, service_role;
grant execute on function public.stan_mojego_hasla(), public.czy_sesja_zablokowana() to authenticated;

-- ---------------------------------------------------------------------------------------------
-- 5. Istniejące konta (ADR-043 pkt 7, W-93 R5, K6): hasło tymczasowe, wcześniejsze tokeny nieważne.
-- ---------------------------------------------------------------------------------------------
create function private.oznacz_istniejace_konta()
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  _ile integer;
begin
  insert into private.stan_hasla (user_id, haslo_tymczasowe)
  select u.id, true from auth.users u
  on conflict (user_id) do nothing;
  get diagnostics _ile = row_count;
  return _ile;
end;
$$;
comment on function private.oznacz_istniejace_konta() is
  'N18, ADR-043 pkt 7: konta bez wiersza stanu dostają hasło tymczasowe; wołana raz w migracji.';
revoke all on function private.oznacz_istniejace_konta() from public, anon, authenticated, service_role;

select private.oznacz_istniejace_konta();

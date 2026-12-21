-- N17 (issue #242, T69): jedna rola administratora. ADR-041 pkt 1–4; karta W-89 (R1–R5, K1, K7).
--
--   1. zamiana kont (private.n17_zamien_prezesa_na_administratora, wołana raz): wiersz ceo konta, które
--      ma już admin, znika; pozostałe wiersze ceo dostają admin (jedna migracja = jedna transakcja; konta,
--      profile i dane logowania bez zmian, W-89 R2);
--   2. straż private.straz_roli_bez_prezesa (BEFORE INSERT OR UPDATE OF role na public.user_roles):
--      rola ceo z API (authenticated, anon, service_role) kończy się błędem P0001 „Rola prezes nie
--      istnieje. Wybierz Administrator.” (W-89 R5). Funkcja SECURITY INVOKER: current_user to rola
--      wołającego (w SECURITY DEFINER byłby to właściciel funkcji, uwaga z review PR #240). Migracje,
--      seed i testy pgTAP jako postgres przechodzą (ADR-041 pkt 2).
--
-- Zgodność wstecz (expand/contract, ADR-041 pkt 3, 4): wartość ceo w public.app_role, pomocnik
-- public.is_admin_or_ceo i pary ceo w public.uprawnienia_widokow zostają bez zmian; po pkt 1 nikt nie ma
-- roli ceo, więc pary matrycy nie wpływają na dostęp. Tabele, kolumny, polityki i sygnatury bez zmian.
-- Stara aplikacja działa: rola admin istniała przed N17. Kontrakcja (usunięcie wartości enuma, zmiana
-- nazwy pomocnika, usunięcie par ceo) to osobna decyzja w kolejnym wydaniu.
--
-- Migracja tylko lokalnie i w CI: agenci nie stosują jej w chmurze i nie publikują w Lovable.
--
-- Cofnięcie (ADR-041, „Konsekwencje”; nowa migracja, bez edycji tej):
--   drop trigger if exists straz_roli_bez_prezesa on public.user_roles;
--   drop function if exists private.straz_roli_bez_prezesa();
--   drop function if exists private.n17_zamien_prezesa_na_administratora();
--   przywrócenie roli ceo wskazanym kontom ręcznie przez właściciela.

-- ---------------------------------------------------------------------------------------------
-- 1. Zamiana kont (ADR-041 pkt 1, W-89/K1): najpierw konta z admin i ceo tracą wiersz ceo (unikalność
-- (user_id, role)), potem pozostałe ceo → admin. Treść w funkcji private bez grantów dla ról API (tylko
-- właściciel bazy), żeby test pgTAP sprawdził zamianę na swoich danych; migracja woła ją raz. Wynik:
-- liczba zmienionych wierszy ceo (usuniętych i zamienionych).
-- ---------------------------------------------------------------------------------------------
create or replace function private.n17_zamien_prezesa_na_administratora()
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  _usuniete integer;
  _zamienione integer;
begin
  delete from public.user_roles c
  where c.role = 'ceo'::public.app_role
    and exists (select 1 from public.user_roles a
                where a.user_id = c.user_id and a.role = 'admin'::public.app_role);
  get diagnostics _usuniete = row_count;

  update public.user_roles set role = 'admin'::public.app_role where role = 'ceo'::public.app_role;
  get diagnostics _zamienione = row_count;

  return _usuniete + _zamienione;
end;
$$;

comment on function private.n17_zamien_prezesa_na_administratora() is
  'N17, ADR-041 pkt 1: konta z rolą ceo dostają admin (konto z admin i ceo traci tylko wiersz ceo).';

revoke all on function private.n17_zamien_prezesa_na_administratora() from public, anon, authenticated, service_role;

select private.n17_zamien_prezesa_na_administratora();

-- ---------------------------------------------------------------------------------------------
-- 2. Straż roli (ADR-041 pkt 2, W-89 R5). Trigger tworzony po zamianie kont.
-- ---------------------------------------------------------------------------------------------
create or replace function private.straz_roli_bez_prezesa()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if current_user not in ('authenticated', 'anon', 'service_role') then
    return NEW;
  end if;
  -- Nadanie roli: INSERT albo UPDATE zmieniający rolę; UPDATE bez zmiany roli nie jest nadaniem.
  if NEW.role = 'ceo'::public.app_role
     and (TG_OP = 'INSERT' or OLD.role is distinct from NEW.role) then
    raise exception 'Rola prezes nie istnieje. Wybierz Administrator.' using errcode = 'P0001';
  end if;
  return NEW;
end;
$$;

comment on function private.straz_roli_bez_prezesa() is
  'N17, ADR-041 pkt 2: rola ceo nie do nadania z API (authenticated, anon, service_role).';

revoke all on function private.straz_roli_bez_prezesa() from public, anon;
grant execute on function private.straz_roli_bez_prezesa() to authenticated, service_role;

drop trigger if exists straz_roli_bez_prezesa on public.user_roles;
create trigger straz_roli_bez_prezesa
  before insert or update of role on public.user_roles
  for each row execute function private.straz_roli_bez_prezesa();

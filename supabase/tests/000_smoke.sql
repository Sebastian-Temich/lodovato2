-- Smoke bazy M1 (issue #7): reset od zera przeszedł, migracja logistics jest w enumie app_role,
-- a schemat public ma tabele z migracji. Testy RLS i RPC dodaje M2 (T3).
begin;
select plan(5);

select has_type('public', 'app_role', 'typ public.app_role istnieje');

select ok(
  'logistics' = any (enum_range(null::public.app_role)::text[]),
  'app_role zawiera wartość logistics (migracja 20260305230826_app_role_logistics)'
);

select has_table('public', 'user_roles', 'tabela public.user_roles istnieje');

select ok(
  exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'pos_requests' and qual ilike '%ma_uprawnienia_logistyki%'
  ),
  -- N16 (issue #223, ADR-040 pkt 2): warunek roli logistics zastąpiła funkcja ma_uprawnienia_logistyki.
  'polityka public.pos_requests panelu logistyki (20260305230827, warunek z N16) wczytana po resecie od zera'
);

select is(
  (select count(*)::int from auth.users
   where id in (
     'f3735844-d3b0-4c1d-b767-249222f8aca4', '740c7ad9-b0ef-41de-96c1-73a85f00010e',
     'd06a68bf-acff-403e-974f-00bee28f03b8', 'b3ad9cec-658d-4d1c-b771-dcda6a5582a4',
     '326e11c4-773c-4587-afea-c3c67324f578', '03a98a29-49b5-4165-9dd5-056543a21f61',
     'b29ed6aa-9dcf-4872-b454-a854953f2d7a', 'b053009e-5a37-44dd-aa29-ee970e99ae71'
   ) and encrypted_password is null),
  8,
  'konta techniczne z 20260423124558_auth_users_reset_od_zera istnieją i nie mają hasła'
);

select * from finish();
rollback;

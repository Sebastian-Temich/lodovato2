-- Reset od zera (lokalnie, CI), issue #7, ADR-004: migracja 20260423124559 wstawia profiles i
-- user_roles dla 8 kont, które w chmurze są w auth.users, a na pustej bazie ich nie ma
-- (FK profiles_user_id_fkey). Ta migracja zakłada puste konta techniczne o tych identyfikatorach:
-- bez hasła (nie da się na nie zalogować), adresy w domenie zarezerwowanej @example.test.
-- Działa wyłącznie na nowej bazie (auth.users pusta). W bazie z kontami, np. w chmurze, to no-op.
INSERT INTO auth.users (id, aud, role, email, raw_user_meta_data)
SELECT k.id::uuid, 'authenticated', 'authenticated',
       'konto-techniczne-' || left(k.id, 8) || '@example.test',
       '{"name":"Konto techniczne (reset od zera)"}'::jsonb
FROM (VALUES
  ('f3735844-d3b0-4c1d-b767-249222f8aca4'),
  ('740c7ad9-b0ef-41de-96c1-73a85f00010e'),
  ('d06a68bf-acff-403e-974f-00bee28f03b8'),
  ('b3ad9cec-658d-4d1c-b771-dcda6a5582a4'),
  ('326e11c4-773c-4587-afea-c3c67324f578'),
  ('03a98a29-49b5-4165-9dd5-056543a21f61'),
  ('b29ed6aa-9dcf-4872-b454-a854953f2d7a'),
  ('b053009e-5a37-44dd-aa29-ee970e99ae71')
) AS k(id)
WHERE NOT EXISTS (SELECT 1 FROM auth.users)
ON CONFLICT (id) DO NOTHING;

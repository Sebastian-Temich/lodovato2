INSERT INTO public.profiles (user_id, email, name) VALUES
  ('f3735844-d3b0-4c1d-b767-249222f8aca4','admin@lodowato.pl','admin'),
  ('740c7ad9-b0ef-41de-96c1-73a85f00010e','super_admin@lodowato.pl','Super Admin'),
  ('d06a68bf-acff-403e-974f-00bee28f03b8','tomek@lodowato.pl','T T'),
  ('b3ad9cec-658d-4d1c-b771-dcda6a5582a4','magazyn@lodowato.pl','M M'),
  ('326e11c4-773c-4587-afea-c3c67324f578','kierowca@lodowato.pl','Kierowca Testowy'),
  ('03a98a29-49b5-4165-9dd5-056543a21f61','pos@lodowato.pl','Punkt POS Testowy'),
  ('b29ed6aa-9dcf-4872-b454-a854953f2d7a','klient@lodowato.pl','Klient B2B Testowy'),
  ('b053009e-5a37-44dd-aa29-ee970e99ae71','temich.sebastian@gmail.com','Klient B2B Testowy')
ON CONFLICT (user_id) DO UPDATE SET email = EXCLUDED.email, name = EXCLUDED.name;

INSERT INTO public.user_roles (user_id, role) VALUES
  ('f3735844-d3b0-4c1d-b767-249222f8aca4','ceo'),
  ('740c7ad9-b0ef-41de-96c1-73a85f00010e','admin'),
  ('d06a68bf-acff-403e-974f-00bee28f03b8','production_manager'),
  ('b3ad9cec-658d-4d1c-b771-dcda6a5582a4','warehouse'),
  ('326e11c4-773c-4587-afea-c3c67324f578','driver'),
  ('03a98a29-49b5-4165-9dd5-056543a21f61','pos_leader'),
  ('b29ed6aa-9dcf-4872-b454-a854953f2d7a','b2b_client'),
  ('b053009e-5a37-44dd-aa29-ee970e99ae71','b2b_client')
ON CONFLICT (user_id, role) DO NOTHING;
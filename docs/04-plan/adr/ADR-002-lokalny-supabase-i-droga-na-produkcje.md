# ADR-002: Wyłącznie lokalny Supabase w rozwoju i testach; droga na produkcję przez nowy projekt Supabase Cloud

Status: proponowana
Data: 2026-12-04

## Kontekst

- Decyzje właściciela z 2026-12-03 i 2026-12-04 (`docs/decyzje.md`): cały rozwój, uruchomienie i
  testy na lokalnym Supabase (Docker) z bazą odtworzoną z migracji w repo; obecnej bazy w Supabase
  Cloud (projekt z `.env` i `supabase/config.toml`) nie porównujemy i nie zmieniamy; produkcja
  docelowo powstanie jako **nowy** projekt Supabase Cloud, do którego przeniesiemy bazę z wersji
  lokalnej; publikuje w Lovable wyłącznie właściciel; później hosting aplikacji na Vercel.
- Kontrakt stacku: lokalna baza wyłącznie przez `shctl db` (porty z bloku projektu 55521–55529 w
  `/Users/Shared/sh/porty.md`), drugie sprawdzenie w CI w jobie `baza`.
- Repo w obecnym stanie nie odtwarza się od zera (brak wartości `logistics` w enumie `app_role`,
  ADR-004), nie ma seeda, a `supabase/config.toml` zawiera tylko `project_id`.
- Synchronizacja Lovable z GitHubem zostaje włączona, więc zmiany w `supabase/` trafiają też do
  projektu Lovable.

## Decyzja

1. **Jedyne środowisko M1 to LOCAL**: aplikacja Vite z `.env.local` wskazującym lokalne API Supabase
   (port 55521) i lokalna baza z `shctl db start|reset` (migracje z repo + `supabase/seed.sql` z
   danymi syntetycznymi). Agenci i CI nigdy nie łączą się z bazą w chmurze.
2. **CI odtwarza to samo środowisko** na runnerze GitHuba (ubuntu-24.04, decyzja z 2026-12-04):
   Supabase CLI w Dockerze runnera, `supabase db reset` od zera, testy bazy (pgTAP), testy
   integracyjne uprawnień (supabase-js na lokalnym API), edge functions przez `supabase functions
   serve` oraz e2e Playwright na `vite preview`. Klucze lokalne biorą się z `supabase status` w jobie,
   nie z GitHub Secrets.
3. **`supabase/config.toml`**: `T1` dopisuje sekcje portów z bloku projektu (API 55521, DB 55522,
   Studio 55523, Mail 55524, Inspector 55525, Analytics 55527, Shadow 55528, Pooler 55529) i ustawienia
   wyłącznie lokalne. `project_id` zostaje bez zmian (unikalny w rejestrze, a Lovable może go
   używać). M1 nie dopisuje `[functions.*]` ani ustawień `[auth]`, które zmieniłyby zachowanie w
   chmurze, jeśli Lovable je zastosuje.
4. **`.env`**: śledzony plik z publicznym kluczem `anon` chmury zostaje (Lovable może go wymagać);
   lokalnie Vite czyta `.env.local`, który ma pierwszeństwo. `T1` dodaje `.env.example` z samymi
   nazwami zmiennych.
5. **Brak STAGING i PREVIEW w M1.** Nie ma projektu stagingowego, `STAGING_DB_URL` ani podglądów PR.
   Job `qa-staging` pomija testy (`staging_url` pusty); QA kamieni działa na jobach `e2e` i `baza` PR.
6. **Droga na produkcję (poza M1, osobne zlecenie po decyzji właściciela):**
   1. właściciel zakłada nowy projekt Supabase Cloud w UE na swoim koncie;
   2. migracje z repo (po naprawach z zadań po M1) stosuje do niego właściciel; staging (osobny
      projekt z `STAGING_DB_URL` w GitHub Secrets) zakładamy w tym samym zleceniu; agenci nie mają
      dostępu do prod;
   3. przeniesienie prawdziwych danych firmy (zamówienia, stany, konta) ze starej bazy do nowej to
      osobne zadanie z planem, kopią i testem na kopii (otwarta sprawa z `decyzje.md`);
   4. publikacja w Lovable (Publish) wyłącznie przez właściciela, potem przeniesienie hostingu na
      Vercel osobnym zleceniem.
   Każdy z tych kroków wymaga nowej decyzji właściciela (zob. „Zakres autoryzacji” planu).

## Rozważane opcje

- **A. Wyłącznie lokalnie, produkcja w nowym projekcie (wybrana).** Zgodna z decyzją właściciela,
  bez ryzyka dla działającej bazy, bez danych osobowych w testach. Koszt: rozbieżność repo i chmury
  zostaje nierozpoznana do zlecenia produkcyjnego.
- **B. Rozwój na kopii bazy z chmury.** Wymaga dostępu do chmury i danych osobowych; odrzucona przez
  właściciela 2026-12-03.
- **C. Staging w chmurze już w M1.** Płatny projekt i sekret bez potrzeby, bo M1 niczego nie wydaje;
  odłożona do zlecenia produkcyjnego.

## Konsekwencje

- Wynik testów M1 opisuje stan kodu z repo, nie stan bazy w chmurze. Raport z testów musi to
  zaznaczyć przy każdym ustaleniu dotyczącym bazy.
- Luki E-001 w chmurze nie są usuwane przez M1 (ryzyko przyjęte przez właściciela 2026-12-04).
- Zgoda właściciela na porty lokalne agentów (pytanie 3 analizy) pozwala uruchamiać aplikację lokalnie;
  testy E2E i tak uruchamia wyłącznie CI (kontrakt stacku).
- Edge functions lokalnie wymagają `supabase functions serve`, którego `shctl db` nie udostępnia:
  w M1 testy funkcji serwerowych działają w CI (propozycja dla systemu w opisie PR planu).
- Cofnięcie: polecenie właściciela; usunięcie sekcji portów i seeda nie wpływa na chmurę.

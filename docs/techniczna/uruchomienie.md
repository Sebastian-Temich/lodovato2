# Uruchomienie lokalne

[Spis treści](README.md)

Aplikacja działa lokalnie na Supabase w Dockerze, z bazą odtworzoną z migracji i danymi syntetycznymi.
Do pracy lokalnej nigdy nie używa się bazy w chmurze
([ADR-002](../04-plan/adr/ADR-002-lokalny-supabase-i-droga-na-produkcje.md)).

Komendy w tym rozdziale są takie same jak w [ci.yml](../../.github/workflows/ci.yml) i w
[AGENTS.md](../../AGENTS.md), część „Stack (kontrakt)”. Przy rozbieżności obowiązują tamte pliki.

## Wymagania

| Narzędzie | Wersja |
|---|---|
| Node.js | LTS (CI: `lts/*`) |
| pnpm | Z pola `packageManager` w `package.json` |
| Docker | Działający |
| Supabase CLI | Ta sama co w CI: zmienna `SUPABASE_CLI_VERSION` w `ci.yml` |

`shctl` to narzędzie serwera, na którym powstaje projekt. Na innym komputerze używaj komend Supabase CLI
z drugiej kolumny poniżej: robią to samo i są to komendy z CI.

## Od czystego klonu

**1. Zależności**

```sh
pnpm install --frozen-lockfile
```

**2. Baza**

| Krok | Z `shctl` (AGENTS.md) | Supabase CLI (`ci.yml`) |
|---|---|---|
| Start | `shctl db start --projekt lodovato` | `supabase start -x studio,imgproxy,logflare,vector` |
| Migracje i dane od zera | `shctl db reset --projekt lodovato` | `supabase db reset` |
| Adres i klucze lokalne | `shctl db status --projekt lodovato` | `supabase status -o env` |

W CI są to kroki jobów `baza` (start, reset) oraz `integracja` i `e2e` (start, status).

**3. Plik `.env.local`**

Skopiuj `.env.example` jako `.env.local` i uzupełnij trzy zmienne. Plik jest ignorowany przez git.

| Zmienna | Skąd wartość |
|---|---|
| `VITE_SUPABASE_URL` | Adres API ze statusu (`API_URL`) |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Lokalny klucz anon ze statusu (`ANON_KEY`) |
| `VITE_SUPABASE_PROJECT_ID` | `lokalny` |

Te same trzy zmienne ustawia krok „Build z kluczami lokalnymi” w jobie `e2e`. Klucza `service_role` nie
wolno wpisać do żadnej zmiennej z prefiksem `VITE_`, bo trafiłby do przeglądarki.

**4. Aplikacja**

```sh
pnpm dev --port 55526 --strictPort
```

Aplikacja jest pod `http://127.0.0.1:55526`. CI zamiast serwera deweloperskiego buduje aplikację
(`pnpm build`), a Playwright podaje ją przez `pnpm preview` na tym samym porcie
(`playwright.config.ts`).

**5. Konta testowe**

Konta dla każdej roli i wspólne hasło testowe opisuje nagłówek `supabase/seed.sql`. Są syntetyczne i
działają tylko lokalnie.

**6. Edge functions** (tylko dla „Użytkowników” i edycji zamówienia B2B)

```sh
supabase functions serve
```

To komenda z joba `integracja`.

## Porty

| Usługa | Port |
|---|---|
| API Supabase | 55521 |
| Postgres | 55522 |
| Studio | 55523 |
| Skrzynka testowa (Mailpit) | 55524 |
| Inspektor edge functions | 55525 |
| Aplikacja | 55526 |
| Analytics | 55527 |
| Baza pomocnicza (shadow) | 55528 |
| Pooler | 55529 |

Porty Supabase ustawia `supabase/config.toml`. Studio nie działa, gdy baza wystartowała komendą z CI
(`-x studio`).

## Sprawdzenie zmian

| Co | Komenda | Job w `ci.yml` |
|---|---|---|
| Lint z progiem | `pnpm lint:prog` | `lint` |
| Typy | `pnpm typecheck` | `typecheck` |
| Testy jednostkowe | `pnpm test` | `test` |
| Build | `pnpm build` | `build` |
| Testy bazy | `shctl db test --projekt lodovato` albo `supabase test db` | `baza` |
| Testy integracyjne | `pnpm test:integracja` | `integracja` |
| Testy e2e | `pnpm test:e2e` | `e2e` |

Testy integracyjne potrzebują działającej bazy, edge functions i zmiennych z `.env.example`. Na
serwerze projektu integracyjne i e2e uruchamia tylko CI ([Testy i CI](testy-i-ci.md)).

## Zatrzymanie

```sh
shctl db stop --projekt lodovato
```

W CI: `supabase stop --no-backup`. Ta wersja kasuje lokalne dane.

## Typowe problemy

| Objaw | Przyczyna i rozwiązanie |
|---|---|
| Pusta strona, błąd `supabaseUrl is required` | Brak `.env.local` albo zmiennych; po zmianie pliku uruchom `pnpm dev` ponownie |
| Logowanie kont testowych nie działa | Baza bez danych: wykonaj reset |
| Port zajęty | Działa inna kopia aplikacji; `--strictPort` celowo nie wybiera innego portu |
| „Użytkownicy” pokazują błąd | Nie działają edge functions (krok 6) |
| Po zmianie gałęzi baza nie pasuje do kodu | Wykonaj reset, bo gałęzie mogą mieć inne migracje |

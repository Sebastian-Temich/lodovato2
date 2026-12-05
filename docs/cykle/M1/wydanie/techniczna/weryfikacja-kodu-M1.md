# Weryfikacja kodu M1: lint, typy, zależności, znane błędy i wątki z rozmów

Zadanie: #9 (T8, Z-07; ADR-003 pkt 4, ADR-004 pkt 5). Stan kodu: `main` z 2026-12-04 (commit
`0a2f8d6`), kod `src/` bez zmian. Przegląd jest statyczny: komendy jakości, odczyt kodu i migracji,
testy charakteryzujące w `tests/jednostkowe/`. Niczego nie naprawiamy (zasada M1, ADR-003).

Błędy z tej weryfikacji mają numery `B-601`–`B-615`. Pełna lista z wagą i propozycją naprawy jest w
sekcji „Lista błędów B-6NN”, a raport z testów M1 (T9) przenosi ją do wspólnej listy `B-NN`.

## Podsumowanie

| Obszar | Wynik | Waga |
|---|---|---|
| `pnpm lint` | 204 błędy, 11 ostrzeżeń w 64 plikach, równo z progiem `lint:prog` (204) | ⚪ |
| `pnpm typecheck` | 0 błędów (tsconfig bez `strict`, `noImplicitAny: false`) | — |
| `pnpm audit` | 88 wpisów: 4 krytyczne, 42 wysokie, 37 umiarkowanych, 5 niskich | 🟡 |
| `types.ts` a typy z lokalnej bazy | ten sam schemat (33 tabele, 4 widoki, 14 funkcji, 3 enumy); różnice tylko z wersji generatora | ⚪ |
| `docs/Poprawki.md` | 11 pozycji błędów: 7 aktualnych (B-605–B-609), 4 nieaktualne; sekcja 4 to nie błędy | 🔴 (B-605) |
| Operacje wieloetapowe bez transakcji | 5 obszarów (B-611–B-615) | 🟡 |
| Logika czysta z analizy | numer partii (B-601), „dziś” w UTC (B-602), data dostawy B2B (B-603): każdy z testem `test.fails` | 🟡 |
| Inne ustalenia z przeglądu | numer korekty `ADJ-` w inwentaryzacji zbiorczej (B-604), waga w korekcie partii (B-610) | 🟡 |
| Wątki z rozmów | 24 „zrobione” (19 z testem lub kryterium F-NN/Kn, w tym 3 częściowo; 5 bez testu), 5 „sprzecznych” do decyzji | — |

## Lint (`pnpm lint`, `pnpm lint:prog`)

Komenda: `pnpm lint:prog` (eslint 9.32.0, konfiguracja `eslint.config.js`). Wynik: 215 problemów,
204 błędy i 11 ostrzeżeń, w 64 plikach. `lint:prog`: „204 błędów, równo z progiem 204”. Liczba
błędów jest taka sama jak w analizie (`raport.md`, „Testy i CI”) i w zadaniu #7.

| Reguła | Rodzaj | Liczba |
|---|---|---|
| `@typescript-eslint/no-explicit-any` | błąd | 197 |
| `prefer-const` | błąd | 4 |
| `@typescript-eslint/no-empty-object-type` | błąd | 2 |
| `@typescript-eslint/no-require-imports` | błąd | 1 |
| `react-refresh/only-export-components` | ostrzeżenie | 9 |
| `react-hooks/exhaustive-deps` | ostrzeżenie | 2 |

Najwięcej `any`: `src/hooks/useAdminPOSOverview.ts` (17), `src/components/admin/POSConfigPanel.tsx`
(15), `src/hooks/useLogistics.ts` (13), `src/hooks/useIncomingDeliveries.ts` (12),
`src/hooks/useInventory.ts` (10). `any` przy `(supabase as any)` omija typy z `types.ts`, więc
zapytania do tabel spoza typów (np. `inventory_moves.batch_type`) nie są sprawdzane przez `tsc`.

Pozostałe błędy:

- `prefer-const`: `src/hooks/useAdminB2BOrders.ts:56`, `src/hooks/useAdminLedger.ts:58`,
  `src/hooks/useAdminPOSOrders.ts:50` (`flavorMap`), `src/hooks/useStorageLocationStock.ts:68`
  (`movesQuery`).
- `no-empty-object-type`: `src/components/ui/command.tsx:24`, `src/components/ui/textarea.tsx:5`
  (komponenty shadcn).
- `no-require-imports`: `tailwind.config.ts:110`.
- `exhaustive-deps`: `src/components/admin/AddLocationModal.tsx:57`,
  `src/components/b2b/ProductCatalog.tsx:48`.

Nowe pliki testów tego zadania nie dodają błędów lint (próg 204 bez zmian).

## Typy (`pnpm typecheck`)

Komenda: `pnpm typecheck` (`tsc -p tsconfig.app.json --noEmit`, TypeScript 5.8.3). Wynik: 0 błędów.
Zakres: tylko `src/`. Konfiguracja jest łagodna (`strict: false`, `noImplicitAny: false`,
`strictNullChecks` wyłączone), więc zielony wynik nie wyklucza błędów `null`/`undefined` w
runtime; razem z 197 `any` typy dają słabą ochronę.

## Zależności (`pnpm audit`)

Komenda: `pnpm audit --json` (pnpm 12.16.1, baza GitHub Advisory z 2026-12-04). Wynik: 88 wpisów
(para pakiet × wersja × advisory): 4 krytyczne, 42 wysokie, 37 umiarkowanych, 5 niskich. Liczba różni
się od analizy (16 z `npm audit --omit=dev`), bo `pnpm audit` liczy też zależności dev, a baza
advisory jest nowsza. Bez aktualizacji w tym zadaniu (zasada M1); aktualizacje to zadanie po M1.

Kolumna „Proponowana wersja” to pierwsza wersja z poprawką według advisory. „Ścieżka”: `prod`, gdy
pakiet jest osiągalny z `dependencies`, `dev`, gdy tylko z `devDependencies`; „bezpośr.” to pakiet z
`package.json`. Do paczki przeglądarki trafiają z tej listy tylko `react-router`/`@remix-run/router`
(przez `react-router-dom`), `zod` i `lodash` (przez `recharts`). Pozostałe działają przy budowaniu
albo w narzędziach deweloperskich (Vite, Vitest, eslint, Tailwind/PostCSS), a `ws` w przeglądarce
nie jest używany (realtime-js używa natywnego `WebSocket`).

| Pakiet | Wersja | Waga | Advisory | Opis | Proponowana wersja | Ścieżka |
|---|---|---|---|---|---|---|
| cross-spawn | 7.0.6 | krytyczna | GHSA-ghv9-86vm-4v8m | Command injection na Windows przy uruchamianiu plików wsadowych | >=7.1.0 | prod (Tailwind, build), pośr. |
| tinypool | 1.1.1 | krytyczna | GHSA-5gmw-xhrv-c9v3 | Prototype pollution w opcjach workera prowadzi do RCE | >=2.1.1 | dev, pośr. |
| tinypool | 1.1.1 | krytyczna | GHSA-85c8-ppgw-ccpr | Prototype pollution w opcjach run() prowadzi do RCE | >=2.1.2 | dev, pośr. |
| vitest | 3.2.4 | krytyczna | GHSA-5xrq-8626-4rwp | Przy działającym Vitest UI odczyt i wykonanie dowolnego pliku | >=3.2.6 | dev, bezpośr. |
| @remix-run/router | 1.23.0 | wysoka | GHSA-2w69-qvjg-hvjx | XSS przez open redirect | >=1.23.2 | prod, pośr. |
| brace-expansion | 1.1.12 | wysoka | GHSA-3jxr-9vmj-r5cp | DoS: wykładnicze rozwijanie kolejnych grup {} | >=1.1.16 | dev, pośr. |
| brace-expansion | 1.1.12 | wysoka | GHSA-6j4f-fj2g-mc7p | DoS: rekurencja w parseCommaParts | >=1.1.19 | dev, pośr. |
| brace-expansion | 1.1.12 | wysoka | GHSA-mh99-v99m-4gvg | DoS: nieograniczona długość rozwinięcia | >=1.1.17 | dev, pośr. |
| brace-expansion | 1.1.12 | wysoka | GHSA-qhr7-859c-m2p7 | DoS: rekurencja przy zagnieżdżonych grupach | >=1.1.20 | dev, pośr. |
| brace-expansion | 1.1.12 | wysoka | GHSA-rgw5-rvv9-x895 | DoS: nieograniczone tablice pośrednie | >=1.1.18 | dev, pośr. |
| brace-expansion | 2.0.2 | wysoka | GHSA-3jxr-9vmj-r5cp | DoS: wykładnicze rozwijanie kolejnych grup {} | >=2.1.2 | prod (build), pośr. |
| brace-expansion | 2.0.2 | wysoka | GHSA-6j4f-fj2g-mc7p | DoS: rekurencja w parseCommaParts | >=2.1.5 | prod (build), pośr. |
| brace-expansion | 2.0.2 | wysoka | GHSA-mh99-v99m-4gvg | DoS: nieograniczona długość rozwinięcia | >=2.1.3 | prod (build), pośr. |
| brace-expansion | 2.0.2 | wysoka | GHSA-qhr7-859c-m2p7 | DoS: rekurencja przy zagnieżdżonych grupach | >=2.1.6 | prod (build), pośr. |
| brace-expansion | 2.0.2 | wysoka | GHSA-rgw5-rvv9-x895 | DoS: nieograniczone tablice pośrednie | >=2.1.4 | prod (build), pośr. |
| browserslist | 4.28.1 | wysoka | GHSA-73wf-gq98-2v4g | Awaria / zapis prototypu przez spreparowany browserslist-stats.json | >=4.28.7 | dev, pośr. |
| browserslist | 4.28.1 | wysoka | GHSA-c83g-rgw3-j3cx | Nieograniczony wzrost pamięci (brak wygaszania cache) | >=4.28.7 | dev, pośr. |
| cross-spawn | 7.0.6 | wysoka | GHSA-m6qr-m48x-3xhh | Argument injection na Windows przez ukośniki przed cudzysłowem | >=7.1.0 | prod (build), pośr. |
| flatted | 3.3.1 | wysoka | GHSA-25h7-pfq9-p65f | DoS: nieograniczona rekurencja w parse() | >=3.4.0 | dev, pośr. |
| flatted | 3.3.1 | wysoka | GHSA-rf6f-7fwh-wjgh | Prototype pollution przez parse() | >=3.4.2 | dev, pośr. |
| form-data | 4.0.5 | wysoka | GHSA-hmw2-7cc7-3qxx | CRLF injection w nazwach pól i plików | >=4.0.6 | dev, pośr. |
| glob | 10.4.5 | wysoka | GHSA-5j98-mcp5-4vw2 | CLI: command injection przez -c/--cmd | >=12.0.0 | prod (build), pośr. |
| js-yaml | 4.1.0 | wysoka | GHSA-2883-xcg3-v3hh | maxTotalMergeKeys nie ogranicza CPU | >=4.3.2 | dev, pośr. |
| js-yaml | 4.1.0 | wysoka | GHSA-52cp-r559-cp3m | Łańcuchy merge-key: kwadratowe zużycie CPU | >=4.3.0 | dev, pośr. |
| js-yaml | 4.1.0 | wysoka | GHSA-5p4m-2wfm-xmqj | Kwadratowe zużycie CPU w !!omap | >=4.3.1 | dev, pośr. |
| lodash | 4.17.21 | wysoka | GHSA-r5fr-rjxr-66jc | Code injection przez klucze imports w `_.template` | >=4.18.1 | prod (recharts, przeglądarka), pośr. |
| minimatch | 3.1.2 | wysoka | GHSA-23c5-xmqv-rm74 | ReDoS: zagnieżdżone extglob *() | >=3.1.4 | dev, pośr. |
| minimatch | 3.1.2 | wysoka | GHSA-3ppc-4f35-3m26 | ReDoS: powtarzane wildcardy | >=3.1.3 | dev, pośr. |
| minimatch | 3.1.2 | wysoka | GHSA-7r86-cg39-jmmj | ReDoS: matchOne() przy wielu GLOBSTAR | >=3.1.3 | dev, pośr. |
| minimatch | 9.0.5 | wysoka | GHSA-23c5-xmqv-rm74 | ReDoS: zagnieżdżone extglob *() | >=9.0.7 | prod (build), pośr. |
| minimatch | 9.0.5 | wysoka | GHSA-3ppc-4f35-3m26 | ReDoS: powtarzane wildcardy | >=9.0.6 | prod (build), pośr. |
| minimatch | 9.0.5 | wysoka | GHSA-7r86-cg39-jmmj | ReDoS: matchOne() przy wielu GLOBSTAR | >=9.0.7 | prod (build), pośr. |
| nanoid | 3.3.11 | wysoka | GHSA-28wg-ghj8-5hjv | Nieskończona pętla przy ujemnym rozmiarze | >=3.3.16 | prod (build), pośr. |
| nanoid | 3.3.11 | wysoka | GHSA-2v37-7h3g-55p8 | Nieskończona pętla przy rozmiarze zero | >=3.3.18 | prod (build), pośr. |
| nanoid | 3.3.11 | wysoka | GHSA-xwg4-73v4-xw9w | Przepełnienie liczby całkowitej | >=3.3.12 | prod (build), pośr. |
| picomatch | 2.3.1 | wysoka | GHSA-c2c7-rcm5-vvqj | ReDoS przez kwantyfikatory extglob | >=2.3.2 | prod (build), pośr. |
| picomatch | 4.0.3 | wysoka | GHSA-c2c7-rcm5-vvqj | ReDoS przez kwantyfikatory extglob | >=4.0.4 | dev, pośr. |
| postcss | 8.5.6 | wysoka | GHSA-6g55-p6wh-862q | Odczyt dowolnego pliku przez sourceMappingURL w komentarzu CSS | >=8.5.12 | prod (build), bezpośr. |
| postcss | 8.5.6 | wysoka | GHSA-r28c-9q8g-f849 | Path traversal przy automatycznym wczytywaniu source map | >=8.5.18 | prod (build), bezpośr. |
| react-router | 6.30.1 | wysoka | GHSA-x8j4-g9rr-8j87 | ReDoS w matchPath/matchRoutes (końcowy ukośnik) | >=7.18.3 | prod (przeglądarka), pośr. |
| rollup | 4.57.1 | wysoka | GHSA-mw96-cpmx-2vgc | Zapis dowolnego pliku przez path traversal | >=4.59.0 | dev, pośr. |
| source-map-js | 1.2.1 | wysoka | GHSA-68fv-2mgg-jv7q | DoS pętli zdarzeń przez offsety sekcji source map | >=1.2.2 | prod (build), pośr. |
| vite | 5.4.19 | wysoka | GHSA-587h-7wmj-h5pm | launch-editor: obejście fs.existsSync() na Windows | >=6.4.4 | dev, bezpośr. |
| ws | 8.19.0 | wysoka | GHSA-37g9-w4hg-h9qr | DoS: wyczerpanie pamięci automatycznymi pong | >=8.23.0 | prod (supabase-js, Node), pośr. |
| ws | 8.19.0 | wysoka | GHSA-96hv-2xvq-fx4p | DoS: wyczerpanie pamięci małymi fragmentami | >=8.21.0 | prod (supabase-js, Node), pośr. |
| zod | 3.25.76 | wysoka | GHSA-mrhx-c7xc-m3w5 | Wyczerpanie pamięci przy walidacji dużych kolekcji | >=4.6.6 (zmiana major) | prod (przeglądarka), bezpośr. |
| @humanfs/node | 0.16.6 | umiarkowana | GHSA-p498-v437-472g | Kopiowanie rekurencyjne idzie za dowiązaniami spoza drzewa | >=0.16.8 | dev, pośr. |
| @remix-run/router | 1.23.0 | umiarkowana | GHSA-2j2x-hqr9-3h42 | Open redirect przez ścieżkę zaczynającą się od // | >=1.23.3 | prod (przeglądarka), pośr. |
| @vitest/mocker | 3.2.4 | umiarkowana | GHSA-82fw-gwwq-j7x9 | Path traversal / odczyt pliku przez redirect mock | >=4.1.11 | dev, pośr. |
| @vitest/mocker | 3.2.4 | umiarkowana | GHSA-qxg6-89mg-rqv8 | Code injection przez rejestrację mocka bez uwierzytelnienia | >=4.1.12 | dev, pośr. |
| ajv | 6.12.6 | umiarkowana | GHSA-2g4f-4pwh-qvx6 | ReDoS przy opcji `$data` | >=6.14.0 | dev, pośr. |
| baseline-browser-mapping | 2.9.19 | umiarkowana | GHSA-w5vr-8v7q-w6rv | Zakończenie procesu przy błędnym wejściu | >=2.11.0 | dev, pośr. |
| brace-expansion | 1.1.12 | umiarkowana | GHSA-f886-m6hf-6m8v | Sekwencja z krokiem zero: zawieszenie i wyczerpanie pamięci | >=1.1.13 | dev, pośr. |
| brace-expansion | 1.1.12 | umiarkowana | GHSA-q2hr-2g5m-vwhr | Kwadratowe rozwijanie `{a},b}` | >=1.1.21 | dev, pośr. |
| brace-expansion | 2.0.2 | umiarkowana | GHSA-f886-m6hf-6m8v | Sekwencja z krokiem zero: zawieszenie i wyczerpanie pamięci | >=2.0.3 | prod (build), pośr. |
| brace-expansion | 2.0.2 | umiarkowana | GHSA-q2hr-2g5m-vwhr | Kwadratowe rozwijanie `{a},b}` | >=2.1.7 | prod (build), pośr. |
| esbuild | 0.21.5 | umiarkowana | GHSA-67mh-4wv8-2f99 | Dowolna strona może wysyłać żądania do serwera deweloperskiego | >=0.25.0 | dev, pośr. |
| glob | 10.4.5 | umiarkowana | GHSA-3g3m-2fjr-6pw4 | Obejście anulowania AbortSignal | >=13.0.7 | prod (build), pośr. |
| js-yaml | 4.1.0 | umiarkowana | GHSA-h67p-54hq-rp68 | Kwadratowy DoS w merge key | >=4.2.0 | dev, pośr. |
| js-yaml | 4.1.0 | umiarkowana | GHSA-mh29-5h37-fv8m | Prototype pollution w merge (<<) | >=4.1.1 | dev, pośr. |
| lodash | 4.17.21 | umiarkowana | GHSA-xxjr-mmjv-4gpg | Prototype pollution w `_.unset`, `_.omit`, `_.pullAt` | >=4.17.23 | prod (recharts, przeglądarka), pośr. |
| minimatch | 9.0.5 | umiarkowana | GHSA-c859-jr93-m5j4 | escape() nie odpowiada dosłownemu wejściu | >=11.0.8 | prod (build), pośr. |
| minimatch | 9.0.5 | umiarkowana | GHSA-g3hv-75wg-m249 | DoS przez wzmocnienie globparts | >=11.0.1 | prod (build), pośr. |
| picomatch | 2.3.1 | umiarkowana | GHSA-3v7f-55p6-f55p | Method injection w klasach znaków POSIX | >=2.3.2 | prod (build), pośr. |
| picomatch | 4.0.3 | umiarkowana | GHSA-3v7f-55p6-f55p | Method injection w klasach znaków POSIX | >=4.0.4 | dev, pośr. |
| postcss | 8.5.6 | umiarkowana | GHSA-fxqj-rqcc-2cmp | Niepełna poprawka GHSA-6g55-p6wh-862q (sourceMappingURL bez `from`) | >=8.5.23 | prod (build), bezpośr. |
| postcss | 8.5.6 | umiarkowana | GHSA-qx2v-qp2m-jg93 | XSS przez nieescapowane `</style>` w wyniku stringify | >=8.5.10 | prod (build), bezpośr. |
| postcss-selector-parser | 6.0.10, 6.1.2 | umiarkowana | GHSA-rj75-hqrm-r3gf | Kwadratowa złożoność parsowania selektorów | >=6.1.5 | prod (build), pośr. |
| react-router | 6.30.1 | umiarkowana | GHSA-2j2x-hqr9-3h42 | Open redirect przez ścieżkę zaczynającą się od // | >=6.30.4 | prod (przeglądarka), pośr. |
| react-router | 6.30.1 | umiarkowana | GHSA-337j-9hxr-rhxg | Constructor injection w deserializeErrors() (SSR, nieużywane w SPA) | >=7.18.0 | prod (przeglądarka), pośr. |
| react-router | 6.30.1 | umiarkowana | GHSA-7m2v-44vx-v55w | Open redirect przez tabulator w ścieżce redirect() | >=7.18.3 | prod (przeglądarka), pośr. |
| react-router | 6.30.1 | umiarkowana | GHSA-9jcx-v3wj-wh4m | Nieoczekiwane przekierowanie zewnętrzne z niezaufanej ścieżki | >=6.30.2 | prod (przeglądarka), pośr. |
| react-router | 6.30.1 | umiarkowana | GHSA-wrjc-x8rr-h8h6 | Open redirect przez ukośnik wsteczny w `<Link>` i useNavigate | >=7.18.0 | prod (przeglądarka), pośr. |
| vite | 5.4.19 | umiarkowana | GHSA-4w7w-66w2-5vf9 | Path traversal w obsłudze `.map` zoptymalizowanych zależności | >=6.4.2 | dev, bezpośr. |
| vite | 5.4.19 | umiarkowana | GHSA-698v-4r3x-3vcv | launch-editor: brak escapowania % na Windows | >=6.4.4 | dev, bezpośr. |
| vite | 5.4.19 | umiarkowana | GHSA-93m4-6634-74q7 | Obejście server.fs.deny ukośnikiem wstecznym na Windows | >=5.4.21 | dev, bezpośr. |
| vite | 5.4.19 | umiarkowana | GHSA-fx2h-pf6j-xcff | Obejście server.fs.deny alternatywnymi ścieżkami na Windows | >=6.4.3 | dev, bezpośr. |
| vite | 5.4.19 | umiarkowana | GHSA-r825-w8mm-5pxw | launch-editor: błędna interpretacja flagi CLI edytora | >=6.4.4 | dev, bezpośr. |
| vite | 5.4.19 | umiarkowana | GHSA-rq7h-c2jc-7f22 | Pliki spoza server.fs.allow przy zbieżnych ścieżkach systemowych | >=6.4.4 | dev, bezpośr. |
| vite | 5.4.19 | umiarkowana | GHSA-v6wh-96g9-6wx3 | launch-editor: ujawnienie skrótu NTLMv2 przez ścieżkę UNC | >=6.4.3 | dev, bezpośr. |
| vitest | 3.2.4 | umiarkowana | GHSA-82fw-gwwq-j7x9 | Path traversal / odczyt pliku przez redirect mock | >=4.1.11 | dev, bezpośr. |
| ws | 8.19.0 | umiarkowana | GHSA-58qx-3vcg-4xpx | Ujawnienie niezainicjowanej pamięci | >=8.20.1 | prod (supabase-js, Node), pośr. |
| yaml | 2.6.0 | umiarkowana | GHSA-48c2-rrv3-qjmp | Stack overflow przez głęboko zagnieżdżone kolekcje | >=2.8.3 | prod (build), pośr. |
| @tootallnate/once | 2.0.0 | niska | GHSA-vpq2-c234-7xj6 | Błędny zakres przepływu sterowania | >=2.0.1 | dev, pośr. |
| postcss-selector-parser | 6.1.2 | niska | GHSA-w9m9-85wc-3x92 | DoS przez nieograniczoną rekurencję AST | >=6.1.3 | prod (build), pośr. |
| vite | 5.4.19 | niska | GHSA-9jrq-w75r-8gcw | Wykonanie skryptu cross-origin przez własny middleware | >=6.4.4 | dev, bezpośr. |
| vite | 5.4.19 | niska | GHSA-g4jq-h2w9-997c | Middleware serwuje pliki o nazwie zaczynającej się jak katalog public | >=5.4.20 | dev, bezpośr. |
| vite | 5.4.19 | niska | GHSA-jqfw-vq24-v9c3 | Ustawienia server.fs nie obejmują plików HTML | >=5.4.20 | dev, bezpośr. |

Wnioski dla zadania aktualizacji po M1 (propozycja, bez aktualizacji teraz):

- W przeglądarce: `react-router-dom` do najnowszej 6.30.x usuwa część open redirect
  (GHSA-2w69, GHSA-9jcx, GHSA-2j2x); pozostałe wpisy `react-router` mają poprawkę dopiero w 7.18.x
  (zmiana major). `zod` ma poprawkę tylko w 4.x (zmiana major, poza zakresem M1). `lodash` przez
  aktualizację `recharts`/nadpisanie wersji do >=4.18.1.
- Build i dev: `vite` 6.4.4+ i `vitest` 3.2.6+ (albo 4.1.12+) zamykają krytyczne `vitest`,
  `tinypool`, `esbuild` i wpisy `vite`/`launch-editor`; reszta (pośrednie) przez `pnpm update` w
  zakresach semver albo `overrides`.

## Typy Supabase: `types.ts` a lokalna baza

Źródło: artefakt `typy-lokalne` z joba `baza` (run 47315906237, commit `6c2d0b1`, gałąź zadania #7;
pobrany `gh run download 47315906237 -n typy-lokalne`). Katalog `supabase/` w tym commicie i na
`main` (`0a2f8d6`) jest identyczny (`git diff --stat 6c2d0b1 origin/main -- supabase` pusty), więc
typy odpowiadają migracjom z `main`. Porównanie struktury `Database["public"]` (TypeScript compiler
API, po normalizacji cudzysłowów, odstępów i separatorów):

| Sekcja | `src/integrations/supabase/types.ts` | Lokalna baza | Różnice |
|---|---|---|---|
| Tables | 33 | 33 | brak (Row, Insert, Update, opcjonalność pól, Relationships) |
| Views | 4 | 4 | brak |
| Functions | 14 | 14 | `get_b2b_availability`: `Args: never` w repo, `Args: Record<PropertyKey, never>` lokalnie |
| Enums | 3 | 3 | brak; `app_role` ma `logistics` w obu |
| CompositeTypes | 0 | 0 | brak |

Różnice wynikają z wersji generatora (Supabase CLI w CI nowsze niż generator Lovable):

- `__InternalSupabase: { PostgrestVersion: "14.5" }` jest tylko w `types.ts` (wpływa na typowanie
  `createClient`);
- `ComputedFields: never` w każdej tabeli i widoku (37 wpisów) jest tylko w typach lokalnych;
- `Args` funkcji bez argumentów (wyżej) i zapis (pliki 1882 i 1115 linii różnią się formatowaniem).

Wniosek: schemat w repo i `types.ts` są zgodne. Stwierdzenie z analizy „`types.ts` nie zna tabel
`b2b_*` i części RPC” (`raport.md`, „Schemat w chmurze”) jest nieaktualne. Podmiana `types.ts` na
typy z lokalnej bazy (po M1, poza zakresem) nie zmieni modelu danych, tylko nagłówek
`__InternalSupabase` i `ComputedFields`; trzeba ją sprawdzić `pnpm typecheck`.

## Znane błędy z `docs/Poprawki.md`

Audyt poprzedniego wykonawcy (bez daty). Status: **aktualny** (błąd nadal jest w kodzie z `main`)
albo **nieaktualny** (kod już go nie ma). Aktualne dostają numer `B-6NN`.

| Punkt `Poprawki.md` | Status | Gdzie (plik:linia) | B / uwagi |
|---|---|---|---|
| 1. `admin-users`: `bootstrap_users` bez weryfikacji JWT, `updateUserById` nadpisuje hasło istniejącego konta | aktualny | `supabase/functions/admin-users/index.ts:23-98` (warunek `:24`, `updateUserById` `:43-45`, przepięcie `user_roles`/`profiles` `:56-57`, `:83-84`); sprawdzenie nagłówka dopiero od `:100-104` | B-605 🔴; to samo co E-001; testy skutków w #11 (ADR-003 pkt 6) |
| 2. Podatności pakietów: `micromatch`/`picomatch`/`anymatch` (ReDoS) | aktualny | `pnpm-lock.yaml`: `picomatch@2.3.1` (`:2780`), używany przez `micromatch@4.0.8` (`:2664`) i `anymatch@3.1.3` (`:1953`) | B-606 🟡; `micromatch` i `anymatch` same nie mają wpisu, podatny jest `picomatch` (GHSA-c2c7-rcm5-vvqj, GHSA-3v7f-55p6-f55p) |
| 2. Podatności pakietów: `rollup` (path traversal) | aktualny | `pnpm-lock.yaml:3011` (`rollup@4.57.1`) | B-606 🟡 (GHSA-mw96-cpmx-2vgc) |
| 2. Podatności pakietów: `yaml` (stack overflow) | aktualny | `pnpm-lock.yaml:3379` (`yaml@2.6.0`) | B-606 🟡 (GHSA-48c2-rrv3-qjmp) |
| 3. Lint: nadużycie `any` (`useLogistics`, `useB2B`, `usePosInventory`) | aktualny | `src/hooks/useLogistics.ts` (13, np. `:40`), `src/hooks/useB2B.ts` (6, np. `:116`), `src/hooks/usePOSInventory.ts` (5, np. `:133`); razem 197 w 50 plikach | B-607 ⚪; liczba błędów lint wzrosła z 121 (audyt) do 204 |
| 3. Lint: `let` zamiast `const` (`flavorMap`) | aktualny | `src/hooks/useAdminB2BOrders.ts:56`, `src/hooks/useAdminLedger.ts:58`, `src/hooks/useAdminPOSOrders.ts:50`; też `src/hooks/useStorageLocationStock.ts:68` | B-608 ⚪ |
| 5.1 Trigger blokujący ujemny stan (race condition) | aktualny | trigger istnieje: `supabase/migrations/20260414220306_prevent_negative_stock.sql:3-30` (`AFTER INSERT OR UPDATE`, suma ruchów bez blokady); dwie równoległe transakcje nie widzą swoich niezatwierdzonych ruchów, więc obie przechodzą | B-609 🟡; do tego `SECURITY INVOKER` bez `search_path`: dla roli bez SELECT na `inventory_moves` suma jest 0 (raport, „RPC i triggery”; testy w #10) |
| 5.2 `POSOrderResolver.tsx`: blokada `LEFTOVER` dla zamówień POS | nieaktualny | `src/components/logistics/POSOrderResolver.tsx:73-90` bierze wszystkie partie mroźni, bez filtra `batch_type`; filtr `leftover` jest tylko przy B2B (`LogisticsPickingQueue.tsx:108`, `:121`), zgodnie z W-T04 | — |
| 5.3 `useUpdateBatchQuantity`: korekta bez typu partii | nieaktualny | `src/hooks/useBatches.ts:163-179`: korekta kopiuje `batch_type` z ruchu `production` | — ; nowa obserwacja w tym miejscu: B-610 |
| 5.4 Admin: edycja ilości zamówienia B2B | nieaktualny | `src/hooks/useAdminB2BOrders.ts:119-136` (`useUpdateB2BOrderItems`) i edge function `update-b2b-order` | — ; funkcja bez transakcji (B-615) i bez sprawdzenia dostępności (W-T50) |
| 5.5 `LogisticsPickingQueue`: ostrzeżenie przed obcięciem ilości | nieaktualny | `src/components/logistics/LogisticsPickingQueue.tsx:105-115`: toast „Brak wystarczającego stanu dla … Brakuje … (Dostępne: …)” przed załadunkiem, bez zapisu | — ; plik to `.tsx`, nie `.ts` |

Sekcja 4 („Dobre praktyki”) nie opisuje błędów. Jej stwierdzenie „RLS prawidłowo zaimplementowany”
jest sprzeczne z przeglądem RLS w `raport.md` (polityki `auth true`, zapis klienta B2B w
`inventory_moves` i `b2b_*`), które sprawdzają testy bazy (#10). Drugie stwierdzenie (frontend nie
używa `process.env`) jest aktualne: w `src/` nie ma `process.env`, zmienne idą przez
`import.meta.env`.

## Operacje wieloetapowe bez transakcji

Każda operacja to kilka osobnych zapytań z przeglądarki (albo z edge function) bez transakcji i bez
kompensacji. Błąd sieci, odmowa RLS albo zamknięcie karty w połowie zostawia częściowy zapis.

| B | Operacja | Plik:linie | Kroki | Skutek częściowego zapisu |
|---|---|---|---|---|
| B-611 🟡 | Partia i ruch (produkcja) | `src/hooks/useBatches.ts:81-109` (`useAddBatch`); korekta ilości `:155-184` (`useUpdateBatchQuantity`) | insert `production_batches` → insert `inventory_moves` (`production`) → odczyt kontrolny; korekta: update `production_batches.quantity` → insert `correction` | partia bez ruchu (nie ma jej w stanie mroźni, a numer partii jest zajęty); zmieniona ilość partii bez ruchu korekty |
| B-612 🟡 | Transfer (wydanie z magazynu) | `src/hooks/useInventory.ts:84-157` (`useTransferOut`) | insert `transfer_orders` → odczyt partii → insert `transfer_order_items` → insert `inventory_moves` (`transfer`) → insert `delivery_points` → insert `delivery_items` | zlecenie bez pozycji; towar przeniesiony na auto bez punktu trasy kierowcy |
| B-613 🟡 | Trasa (załadunek i przypisanie kierowcy) | `src/hooks/useLogistics.ts:223-244` (`useDispatchToVehicle`: RPC w pętli, potem status); `:610-727` (`useAssignToDriver`); `src/components/logistics/POSOrderResolver.tsx:142-174` (pozycje zapotrzebowania, potem załadunek i status) | ruchy auto → auto w pętli (`:625`), insert `transfer_orders` (`:641`), insert `delivery_points` (`:655`), w pętli `delivery_items` i `transfer_order_items` (`:676`, `:682`, `:705`, `:711`), update statusu (`:724`, `:726`); w `POSOrderResolver`: insert `pos_request_items` (`:143`), sprawdzenie stanu (`:163-167`), załadunek (`:171`), status (`:174`) | część pozycji na aucie bez punktu trasy; wyniki insertów z `useLogistics.ts:625`, `:676`, `:682`, `:705`, `:711`, `:724`, `:726` i `POSOrderResolver.tsx:174` nie są sprawdzane (błąd przechodzi po cichu); przy braku stanu `POSOrderResolver` kończy się po zapisaniu pozycji z `:143` |
| B-614 🟡 | Dostawa (potwierdzenie przez kierowcę/logistyka) | `src/hooks/useDeliveries.ts:143-205` (`useConfirmDelivery`); `src/hooks/useLogistics.ts:377-440` (`useConfirmLogisticsDelivery`) | update `delivery_points` (status, podpis, `recipient_confirmed`) → insert ruchów `delivery` → odczyt `transfer_orders` → update `b2b_orders`/`pos_requests` | punkt „dostarczony” bez ruchów (towar zostaje na aucie); status zamówienia bez zmiany, błąd update w `useDeliveries.ts:195-203` ignorowany |
| B-615 🟡 | `update-b2b-order` (edycja zamówienia B2B przez admina) | `supabase/functions/update-b2b-order/index.ts:69-95` | delete `b2b_order_items` (`:70`) → delete `b2b_reservations` (`:72`) → insert pozycji (`:76`) → insert rezerwacji (`:87`) | zamówienie bez pozycji albo bez rezerwacji; błędy obu delete nie są sprawdzane; komentarz `:58` mówi o transakcji, której nie ma; martwy kod z interpolacją SQL (`:60-66`, wartości z żądania wklejane w tekst, nieużywany) |

Propozycja naprawy dla wszystkich: przenieść operację do jednej funkcji RPC w Postgresie (jedna
transakcja, sprawdzenie roli w funkcji) i wołać ją z hooka, przy zmianie danej funkcji (raport,
„Dług techniczny”).

## Logika czysta z analizy: testy charakteryzujące

Testy w `tests/jednostkowe/` (uruchamia `pnpm test`), z atrapą klienta Supabase
(`tests/jednostkowe/pomocnicze/atrapa-supabase.ts`), bez sieci i bez bazy. Test opisuje zachowanie
oczekiwane; gdy kod się z nim nie zgadza, ma `test.fails` i `B-6NN` w nazwie (ADR-003 pkt 1). Każdy
`test.fails` sprawdzono przed oznaczeniem: jako zwykły `test` pada na właściwej asercji (wyniki w
raporcie `docs/07-realizacja/T-9.md`).

| Test (plik › nazwa) | Wynik | B |
|---|---|---|
| `numer-partii.test.ts` › „zapisana partia ma numer w formacie LOD-RRRR-NNNN z bieżącym rokiem” | zielony | — |
| `numer-partii.test.ts` › „B-601: dwie partie z tego samego roku dostają różne numery …” | oczekiwana porażka | B-601 |
| `numer-partii.test.ts` › „numer ma format LOD-RRRR-NNNN” (`generateBatchNumber`) | zielony | — |
| `numer-partii.test.ts` › „B-601: dwa kolejne numery są różne …” (`generateBatchNumber`) | oczekiwana porażka | B-601 |
| `dzis-utc.test.ts` › „w południe czasu PL partia z rana tego dnia jest w zakresie „dziś”” | zielony | — |
| `dzis-utc.test.ts` › „B-602: po północy czasu PL partia z poprzedniego dnia (14:00) nie jest w zakresie „dziś”” | oczekiwana porażka | B-602 |
| `dzis-utc.test.ts` › „B-602: rano czasu PL partia z 00:30 tego dnia jest w zakresie „dziś”” | oczekiwana porażka | B-602 |
| `dzis-utc.test.ts` › „w południe czasu PL filtr delivery_date to data tego dnia” (kierowca, logistyk) | zielony | — |
| `dzis-utc.test.ts` › „B-602: po północy czasu PL filtr delivery_date to już nowa data (2026-07-02)” (kierowca, logistyk) | oczekiwana porażka | B-602 |
| `data-dostawy-b2b.test.ts` › „środowisko: test działa w strefie Europe/Warsaw, a data lokalna to 2026-07-03 (proponowana naprawa ją zachowuje)” | zielony (plik ustawia `process.env.TZ = "Europe/Warsaw"`, niezależnie od strefy CI) | — |
| `data-dostawy-b2b.test.ts` › „RPC submit_b2b_order dostaje pozycje koszyka jako flavor_id i quantity” | zielony | — |
| `data-dostawy-b2b.test.ts` › „B-603: RPC dostaje datę dostawy wybraną w kalendarzu w Polsce (2026-07-03), a nie dzień wcześniej” | oczekiwana porażka | B-603 |

## Lista błędów B-6NN

| B | Waga | Opis | Gdzie | Test | Propozycja naprawy |
|---|---|---|---|---|---|
| B-601 | 🟡 | Numer partii `LOD-rok-4 losowe cyfry`; kolumna `batch_number` jest `UNIQUE` (`supabase/migrations/20260206140828_f78ce581-6e84-4204-b891-f3696074ea57.sql:54`), więc powtórzone losowanie kończy zapis partii błędem. Prawdopodobieństwo kolizji n-tej partii w roku to (n-1)/9000, a po 9000 partiach w roku zapis jest niemożliwy. Numer nie zawiera daty produkcji ani przydatności (W-T07) | `src/hooks/useBatches.ts:76-79`; kopia w `src/types/production.ts:59-64` (używana tylko w `ProductionContext`) | `tests/jednostkowe/numer-partii.test.ts` (2 × `test.fails`) | numer nadawany w bazie (sekwencja albo `RRRRMMDD-smak-nr`, pytanie 9 z `watki-z-rozmow.md`), w RPC tworzącym partię razem z ruchem (B-611) |
| B-602 | 🟡 | „Dziś” liczone w UTC (`new Date().toISOString().split('T')[0]`): od północy do 1:00/2:00 czasu PL lista dzisiejszych partii i dostaw pokazuje poprzedni dzień, a nowe punkty trasy dostają datę wczorajszą | odczyt: `src/hooks/useBatches.ts:10-15`, `src/hooks/useDeliveries.ts:13-19`, `src/hooks/useLogistics.ts:312-318`; zapis `delivery_date`: `src/hooks/useInventory.ts:139`, `src/hooks/useLogistics.ts:662`, `src/components/warehouse/DemandView.tsx:159` (martwy kod) | `tests/jednostkowe/dzis-utc.test.ts` (4 × `test.fails`) | jedna funkcja „dziś w Europe/Warsaw” (np. `date-fns-tz` albo `Intl.DateTimeFormat` z `timeZone`) i zakres dnia jako chwile z offsetem |
| B-603 | 🟡 | Data dostawy B2B przesunięta o dzień: kalendarz zwraca północ czasu lokalnego, a hook wysyła `toISOString()` (UTC), więc w Polsce zapisuje się dzień wcześniej (także zamówienie „na dziś” dostaje wczorajszą datę; RPC nie sprawdza daty) | `src/hooks/useB2B.ts:279` (`useSubmitB2BOrder`); kalendarz `src/components/b2b/CartDrawer.tsx:153-161` | `tests/jednostkowe/data-dostawy-b2b.test.ts` (`test.fails`) | `format(deliveryDate, 'yyyy-MM-dd')` (date-fns, czas lokalny) zamiast `toISOString()`; walidacja daty w `submit_b2b_order` |
| B-604 | 🟡 | Korekta mroźni dla smaku bez aktywnej partii tworzy partię `ADJ-RRRRMMDDHH24MISS` z `now()`; w `adjust_freezer_inventory_bulk` wszystkie pozycje idą w jednej transakcji, więc `now()` jest stałe i druga taka pozycja łamie `UNIQUE(batch_number)`, a cała inwentaryzacja mroźni się wycofuje | `supabase/migrations/20260423114825_e78f902b-2cb0-416d-881e-9dc8c7f50b23.sql:210-213` (`adjust_freezer_stock`); pętla `supabase/migrations/20260421114658_27206f32-6659-407b-ac67-0c5c8accb34f.sql:212-229` (`adjust_freezer_inventory_bulk`) | bez testu (ustalenie z odczytu kodu; propozycja: pgTAP w zadaniu naprawy) | numer z sekwencji albo `gen_random_uuid()` w numerze korekty |
| B-605 | 🔴 | `admin-users` `bootstrap_users` bez autoryzacji ustawia hasło dowolnemu kontu i przepina role (Poprawki.md pkt 1, E-001) | `supabase/functions/admin-users/index.ts:23-98` | testy edge functions w #11 | usunąć akcję `bootstrap_users` (pierwsze zadanie po M1) |
| B-606 | 🟡 | Podatności zależności (88 wpisów `pnpm audit`, w tym `picomatch`, `rollup`, `yaml` z Poprawki.md pkt 2) | `package.json`, `pnpm-lock.yaml` | job CI `audit` (raport) | zadanie aktualizacji po M1 (sekcja „Zależności”); `zod` 4 osobno |
| B-607 | ⚪ | 197 × `no-explicit-any`, zapytania przez `(supabase as any)` omijają typy | 50 plików, lista w sekcji „Lint” | `pnpm lint:prog` (próg 204) | typowanie przy zmianach plików, obniżanie progu |
| B-608 | ⚪ | 4 × `prefer-const` | `useAdminB2BOrders.ts:56`, `useAdminLedger.ts:58`, `useAdminPOSOrders.ts:50`, `useStorageLocationStock.ts:68` | `pnpm lint:prog` | `eslint --fix` przy zmianie plików |
| B-609 | 🟡 | Trigger ujemnego stanu bez blokady: równoległe wydania tej samej partii mogą razem zejść poniżej zera; dla ról bez SELECT na `inventory_moves` trigger widzi sumę 0 | `supabase/migrations/20260414220306_prevent_negative_stock.sql:3-30` | pgTAP w #10 (część RLS); wyścig bez testu | blokada wiersza partii (`SELECT … FOR UPDATE` na `production_batches`) albo `pg_advisory_xact_lock(batch_id)`; `SECURITY DEFINER` z `search_path` |
| B-610 | 🟡 | Korekta ilości partii zapisuje wagę całej partii zamiast różnicy (dla 3 pełnych 12000 g korekta o 1 szt. ma -12000 g), a przy braku wagi zapisuje `-0` zamiast `NULL` | `src/hooks/useBatches.ts:180` | bez testu (ustalenie z odczytu; F-14/K3 w #13 sprawdza ilość, nie wagę) | waga proporcjonalna do różnicy albo `NULL` dla pełnych; w RPC z B-611 |
| B-611 | 🟡 | Partia i ruch bez transakcji | sekcja „Operacje wieloetapowe” | bez testu | RPC w transakcji |
| B-612 | 🟡 | Transfer bez transakcji | jw. | bez testu | RPC w transakcji |
| B-613 | 🟡 | Załadunek i przypisanie trasy bez transakcji, wyniki insertów niesprawdzane | jw. | bez testu | RPC w transakcji |
| B-614 | 🟡 | Potwierdzenie dostawy bez transakcji | jw. | bez testu | RPC w transakcji (razem z poprawką F-23) |
| B-615 | 🟡 | `update-b2b-order` DELETE + INSERT bez transakcji, martwy kod z interpolacją SQL | jw. | testy edge functions w #11 (autoryzacja) | RPC w transakcji, usunięcie martwego kodu |

## Wątki z rozmów (`watki-z-rozmow.md`)

### Wątki „zrobione”: wskazany test

`F-NN/Kn` to n-ty punkt listy „Zachowanie do zachowania” karty `docs/00-analiza/funkcje/F-NN.md`
(`docs/06-zadania/zadania.yaml`). Testy e2e tych kryteriów piszą zadania #12 (F-02–F-13), #13
(F-14–F-19) i #14 (F-20–F-26); stan wyników podaje raport z testów M1 (T9).

| Wątek | Test |
|---|---|
| W-T01 Smak wpisywany przez produkcję | F-04/K4 (formularz „Smaki” w produkcji, walidacja kategorii) |
| W-T03 Zasilenie: pełne kuwety i resztki z wagą | F-14/K1 (PEŁNA 3 szt., 12000 g), F-14/K2 (RESZTKA bez wagi) |
| W-T04 Resztki osobno i nie dla B2B | bez testu (F-07/K1 liczy kolumnę PEŁNE, ale żadne kryterium nie sprawdza, że resztki nie trafiają do `get_b2b_availability`) |
| W-T06 Dojrzewanie jako ostrzeżenie | F-14/K4 (oznaczenie „DOJRZEWANIE”), F-15/K2 (okno ostrzeżenia i wydanie), F-16/K3 (alert przy załadunku B2B) |
| W-T12 Stan mroźni z przepływów | F-07/K3 (ruch mroźnia → auto w macierzy), F-15/K1 (wydanie zmienia stany) |
| W-T14 Pula widoczna dla B2B | F-07/K1 (kolumna „Dostępne”), F-07/K2 („B2B Widoczne” = 0 w katalogu) |
| W-T17 Podgląd mroźni dla produkcji i logistyki | bez testu (żadne kryterium F-14/F-16 nie obejmuje zakładki „Mroźnia”) |
| W-T18 Rola magazyn uśpiona | bez testu (ustalenie organizacyjne: roli się nie nadaje; F-15 testuje panel magazynu) |
| W-T19 Zwroty i straty z powodem | F-15/K3 (strata z powodem), F-18/K3 (zwrot z auta), F-19/K1 (zwrot do mroźni), F-19/K2 (strata bez powodu) |
| W-T20 Blokada partii | F-12/K1, F-12/K2, F-12/K3 |
| W-T24 Pulpit: wartość magazynu, alerty | F-02/K1–K4 (kafelki i alerty); wartość magazynu w zł bez testu |
| W-T28 Auto jako lokalizacja | F-07/K3 (kolumna auta w macierzy), F-19/K1 (stan auta po zwrocie) |
| W-T29 Statusy zamówienia u klienta | F-16/K1 (`accepted`), F-16/K4 (`in_route`), F-26/K1 (`cancelled`), F-26/K3 (filtr historii po statusach) |
| W-T34 Puste kuwety do odbioru | bez testu |
| W-T36 Inwentaryzacja w trzech kolumnach | F-21/K1 (zapis inwentaryzacji), F-21/K4 (pusta inwentaryzacja); podział na trzy kolumny bez osobnego testu |
| W-T37 Pojemność punktu i podsumowanie kuwet | F-06/K1 (pojemność i zajętość w panelu punktu) |
| W-T39 Stany optymalne i automatyczne braki | F-21/K1 (zapotrzebowanie z braków), F-22/K2 (brak magazynu suchego względem optimum) |
| W-T40 Braki po kategoriach | F-21/K1 (braki względem optimum); liczenie po kategoriach bez osobnego testu |
| W-T52 Zamówienie B2B na ten sam dzień | `data-dostawy-b2b.test.ts` › „B-603: RPC dostaje datę dostawy wybraną w kalendarzu …” (oczekiwana porażka: wybrana data, także dzisiejsza, zapisuje się dzień wcześniej) |
| W-T53 Cena widoczna dla B2B | bez testu (F-25/K1–K4 nie sprawdzają ceny w katalogu) |
| W-T56 Osobne konta adminów i role | F-03/K1–K4 |
| W-T58 Typy lokalizacji | F-05/K1 (blokada usunięcia), F-05/K2 (punkt B2B wymaga klienta) |
| W-T59 Dziennik zdarzeń | F-08/K3 (wpis korekty w dzienniku) |
| W-T61 Korekty w magazynie | F-08/K1, F-08/K2, F-08/K3 |

Wątki bez testu (W-T04, W-T17, W-T18, W-T34, W-T53 oraz części W-T24, W-T36, W-T40) to propozycje
kryteriów dla raportu z testów (T9) i kolejnych zleceń; nie zmieniamy tu kryteriów zadań #12–#14.

### Wątki „sprzeczne z kodem”: do decyzji właściciela

| Wątek | Ustalenie z rozmowy | Stan w kodzie | Pytanie (`watki-z-rozmow.md`, sekcja 5) i propozycja |
|---|---|---|---|
| W-T10 Pole „opakowanie zwrotne” | pole mylące, do usunięcia (kuweta zawsze zwrotna) | przełącznik nadal w `AddFlavorModal` (F-04) | brak pytania w sekcji 5; propozycja: usunąć pole z formularza, kolumnę zostawić do kolejnego wydania (expand/contract) |
| W-T26 Jedna rola: logistyk = kierowca | rolę „kierowca” usunąć | rola `driver` w typach, migracjach i formularzu użytkownika (F-03, F-16) | pytanie 1: tak, konta kierowców przepiąć na `logistics` |
| W-T31 Dwuetapowe potwierdzenie odbioru | kierowca, potem odbiorca, dopiero wtedy stan | kierowca od razu ustawia `recipient_confirmed` (F-23; `useDeliveries.ts:145-151`, `useLogistics.ts:379-385`) | pytanie 4: podpis u kierowcy wymagany, odbiorca zgłasza rozbieżność w 24 h, dostawa częściowa jako osobny status |
| W-T46 Lider punktu tylko informacyjnie | lider bez dodatkowych uprawnień | `leader_id` decyduje, który punkt widzi osoba; bez lidera „Brak przypisanej lokalizacji” (F-05, F-20) | pytanie 5: konto na osobę, wiele osób na punkt |
| W-T55 Znacznik świeżości u klienta B2B (niepewne) | klient prawdopodobnie nie powinien widzieć znacznika | katalog B2B pokazuje oznaczenie dojrzewania i okno ostrzeżenia (F-25) | pytanie 3: próg 10 h ustawiany przez admina, klient B2B nie widzi znacznika |

Te pozycje trafiają do raportu z testów M1 (T9) jako lista decyzji właściciela przed naprawami.

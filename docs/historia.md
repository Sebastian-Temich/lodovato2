# Historia projektu

Punkt przekazania wpisuje orkiestrator po kamieniu milowym, dziennik etapów `shctl stage`, a listę
zadań `scripts/sync-status.sh`.

## Punkt przekazania

2026-12-26, produkcja: aplikacja opublikowana przez właściciela w Lovable (`lodovato2.lovable.app`) na nowym
projekcie Supabase właściciela (Frankfurt, plan Free). Lovable Cloud zostaje podpięte i nieużywane (nie da
się go przełączyć na własny Supabase); buildy Lovable biorą adres i klucz publiczny z
`src/integrations/supabase/bazaProdukcyjna.ts` (#274, PR #275 i #276). Właściciel wykonał: 90 migracji
(`supabase db push` z Session poolera), usunięcie 8 kont technicznych, Auth (bez rejestracji, 8 znaków,
litery i cyfry, bezpieczna zmiana hasła), 3 edge functions, pierwszy administrator przez
`konto_zgoda_zalozenia`, konta testowe i łańcuch sprawdzone lokalnie, potem podgląd i Publish. Aplikacja
przekazana klientowi do testów.

- Stan: brak otwartych zadań i eskalacji; stara baza Lovable Cloud nietknięta (cofnięcie: pusty klucz i
  ponowna publikacja).
- Przed oddaniem pracownikom (lista w `docs/techniczna/wdrozenie-i-przekazanie.md`): plan Pro i kopie
  zapasowe, usunięcie kont i rekordów „TEST”, co najmniej dwa konta administratora, przypisania i pinezki,
  matryca uprawnień, doradcy bezpieczeństwa Supabase; decyzja o Lovable Cloud (wstrzymanie) po okresie
  spokojnej pracy.
- Następny krok: uwagi klienta z testów jako zlecenia S albo M.

2026-12-22, N18 „Hasła i konta” (cykl `M19-n18-hasla-i-konta`, kamień M28, ADR-043): T75–T79 (#260–#264;
PR #265–#269), QA M28 PASS (PR #270), wydanie PR #271 (review PASS w iteracji 1), odbiór właściciela
(„Odbieram”); cykl etapów zamknięty. Wcześniej N17 (M27) odebrane 2026-12-21.

- Stan: brak otwartych zadań i eskalacji; nic nie wdrożono ani nie opublikowano w Lovable, stara baza w
  chmurze bez zmian; migracje N16–N18 tylko lokalnie i w CI.
- Następny krok: produkcja razem z właścicielem, zaczynając od stagingu; wdraża i publikuje wyłącznie
  właściciel (pytanie 2026-12-22 o dostęp do Lovable i Supabase: odpowiedź „nie”, propozycja instrukcji krok
  po kroku). Kolejność i ustawienia Auth: `docs/wydanie/techniczna/wydanie-N18.md`, „Migracje i kolejność
  przy produkcji”.

2026-12-18, N16 „Dostawę potwierdza odbiorca, kierowca z uprawnieniami logistyka” (cykl
`M17-n16-dostawy-logistyka`, kamienie M25–M26): T63–T68 i T66.1 (#220–#225, #230; PR #226, #227, #231,
#232, #234–#236), QA M25 PASS (PR #233), QA M26 PASS (PR #237), oba kamienie odebrane („odbieram”).
Właściciel wybrał tablicę 3 + 2 kolumny (wariant A). Wydanie PR #238 (review PASS w iteracji 1,
„odbieram”); cykl etapów zamknięty.

- Stan: brak otwartych zadań i eskalacji; produkcja dalej w Lovable, stara baza w chmurze bez zmian
  (bez publikacji w Lovable bez decyzji właściciela); migracje N16 tylko lokalnie i w CI.
- Następny krok: produkcja razem z właścicielem, w tym staging
  (`docs/wydanie/techniczna/wydanie-N16.md`, „Uruchomienie i wdrożenie”, „Cofnięcie”).
- Odłożone do akceptacji klienta: kilku pracowników POS poza liderem; dodawanie widoków do ról.
- Worker T66.1 nie ruszył przez wylogowany Claude Code w panelu (`/login` u właściciela).

2026-12-17, N15 „Instrukcja w menu i dokumentacja” (cykl `M16-n15-dokumentacja`, kamienie M23–M24)
odebrane: T58–T62 (#205–#209, PR #210–#214), QA M23+M24 PASS (PR #215, E2E 357/357), wydanie PR #216
(review PASS w iteracji 2, „odbieram”). Opis repo zaktualizowany.

- Stan: brak otwartych zadań i eskalacji; cykl etapów zamknięty; produkcja dalej w Lovable, stara baza
  w chmurze bez zmian (bez publikacji w Lovable bez decyzji właściciela).
- Następny krok wg właściciela: jego test lokalny, potem produkcja razem z właścicielem, w tym staging.
- Przy starcie następnego cyklu: odnośniki wiersza N15 w `docs/techniczna/README.md` na
  `../cykle/M16-n15-dokumentacja/wydanie/…` (inaczej test pokrycia instrukcji czerwony).
- Odłożone do akceptacji klienta: kilku pracowników POS poza liderem; dodawanie widoków do ról.

Poprzedni punkt: 2026-12-15, N14 „Mapa lokalizacji” (cykl `M15-n14-mapa`, kamienie M21–M22) odebrane: T53–T57 (#190–#194,
PR #195–#199), QA M21+M22 PASS (PR #200, E2E 317/317), wydanie PR #201 (review PASS, „odbieram”).
Wcześniej odebrane S #185 (PR #186).

- Stan: brak otwartych zadań i eskalacji; cykl etapów zamknięty; produkcja dalej w Lovable, stara baza
  w chmurze bez zmian (bez publikacji w Lovable bez decyzji właściciela).
- Następny krok wg właściciela: dokumentacja (techniczna i użytkownika), potem produkcja razem z
  właścicielem, w tym staging.
- Odłożone do akceptacji klienta: kilku pracowników POS poza liderem; dodawanie widoków do ról.
- Po wdrożeniu: ręczne uzupełnienie pinezek istniejących punktów (`docs/wydanie/produktowa/N14.md`).

Poprzedni punkt: 2026-12-09, N13 (cykl `M14-porzadki-e2e`, kamienie M18–M20) zrealizowane: T42–T52 (#143–#153) zmergowane
(PR #154–#164), 08-qa pominięte decyzją (kod `main` = głowica PR #163, run 48401691989 zielony),
wydanie w PR #166 z review PASS czeka na odbiór właściciela.

- Stan: brak otwartych zadań i eskalacji; produkcja dalej w Lovable, stara baza w chmurze bez zmian.
- Następny krok: „odbieram” → `shctl decision add --rola wlasciciel`, merge #166, Checkpoint,
  `shctl stage done wydanie`, `shctl repo opis` (komenda z pytania o odbiór), `shctl sprzataj`.
- Do decyzji po N13: Ł1, Ł2 i D1–D14 (`docs/wydanie/produktowa/N13.md`).

Poprzedni punkt: 2026-12-08, po odbiorze N11 (PR #111). Wszystkie zlecenia napraw N1–N11 z „Kolejności napraw” raportu M1
(`docs/cykle/M1/wydanie/techniczna/raport-testow-M1.md`) są odebrane; ostatni cykl:
`M12-n11-zaleznosci-i-lint` (kamień M14, zadania #103–#106, ADR-029).

- Stan: `main` zielony (pełny przebieg 48047831801 przed N11, CI zielone na każdym PR N11); brak otwartych
  zadań, eskalacji i PR. Produkcja dalej w Lovable, stara chmurowa baza bez zmian, migracje tylko lokalnie i w CI.
- Następny krok właściciela: ręczne sprawdzenie aplikacji lokalnie (`README.md`, „Uruchomienie”).
- Kandydaci na kolejne zlecenia (decyzja właściciela): zmiany wersji głównej zależności z „drogi C”
  (`docs/wydanie/techniczna/wydanie-N11.md`; najpierw `zod`, `react-router`), macierz uprawnień
  konfigurowalna przez admina, nowa produkcyjna baza / Vercel, pozycje `docs/backlog-drobne.md`
  (m.in. indeksy N10, pozostałe 149 × `no-explicit-any`, niestabilny lokator F-15/K3).
- Uwaga dla CI: push na `main` uruchamia tylko job `zakres`; pełny przebieg wymaga `gh workflow run ci.yml
  --ref main`, którego sesja orkiestratora nie może uruchomić (uruchamia właściciel w Terminalu).

## Dziennik etapów

### Cykl M1

- 2026-12-04 `00-analiza`: review
- 2026-12-04 `04-plan`: in-progress
- 2026-12-04 `04-plan`: review
- 2026-12-04 `04-plan`: iteracja 2 (FAIL review PR #3)
- 2026-12-04 `04-plan`: done
- 2026-12-04 `06-zadania`: in-progress
- 2026-12-04 `06-zadania`: review
- 2026-12-04 `06-zadania`: done
- 2026-12-05 `wydanie`: in-progress
- 2026-12-05 `wydanie`: review
- 2026-12-05 `wydanie`: done

### Cykl M2-n1-funkcje-bez-autoryzacji

- 2026-12-05 cykl `M2-n1-funkcje-bez-autoryzacji`: start (zlecenie_od 2026-12-05T08:00:37Z), cykl M1 w docs/cykle/M1/
- 2026-12-05 `00-intake`: in-progress
- 2026-12-05 `00-intake`: review
- 2026-12-05 `00-intake`: iteracja 2 (FAIL review PR #28)
- 2026-12-05 `00-intake`: done
- 2026-12-05 `04-plan`: in-progress
- 2026-12-05 `04-plan`: review
- 2026-12-05 `04-plan`: done
- 2026-12-05 `06-zadania`: in-progress
- 2026-12-05 `06-zadania`: review
- 2026-12-05 `06-zadania`: done
- 2026-12-05 `wydanie`: in-progress
- 2026-12-05 `wydanie`: review
- 2026-12-05 `wydanie`: done

### Cykl M3-n2-dane-dla-kont-bez-roli

- 2026-12-05 cykl `M3-n2-dane-dla-kont-bez-roli`: start (zlecenie_od 2026-12-05T11:52:30Z), cykl M2-n1-funkcje-bez-autoryzacji w docs/cykle/M2-n1-funkcje-bez-autoryzacji/
- 2026-12-05 `00-intake`: in-progress
- 2026-12-05 `00-intake`: review
- 2026-12-05 `00-intake`: done
- 2026-12-05 `04-plan`: in-progress
- 2026-12-05 `04-plan`: review
- 2026-12-05 `04-plan`: iteracja 2 (FAIL review PR #35)
- 2026-12-05 `04-plan`: done
- 2026-12-05 `06-zadania`: in-progress
- 2026-12-05 `06-zadania`: review
- 2026-12-05 `06-zadania`: done
- 2026-12-05 `wydanie`: in-progress
- 2026-12-05 `wydanie`: review
- 2026-12-05 `wydanie`: done

### Cykl M4-n3-polityki-zapisu

- 2026-12-05 cykl `M4-n3-polityki-zapisu`: start (zlecenie_od 2026-12-05T16:30:44Z), cykl M3-n2-dane-dla-kont-bez-roli w docs/cykle/M3-n2-dane-dla-kont-bez-roli/
- 2026-12-05 `00-intake`: in-progress
- 2026-12-05 `00-intake`: review
- 2026-12-05 `00-intake`: iteracja 2 (FAIL review PR #40)
- 2026-12-05 `00-intake`: done
- 2026-12-05 `04-plan`: in-progress
- 2026-12-05 `04-plan`: review
- 2026-12-05 `04-plan`: done
- 2026-12-05 `06-zadania`: in-progress
- 2026-12-05 `06-zadania`: review
- 2026-12-05 `06-zadania`: done
- 2026-12-05 `wydanie`: in-progress
- 2026-12-05 `wydanie`: review
- 2026-12-05 `wydanie`: done

### Cykl M5-n4-rpc-i-granty

- 2026-12-05 cykl `M5-n4-rpc-i-granty`: start (zlecenie_od 2026-12-05T19:01:18Z), cykl M4-n3-polityki-zapisu w docs/cykle/M4-n3-polityki-zapisu/
- 2026-12-05 `00-intake`: in-progress
- 2026-12-05 `00-intake`: review
- 2026-12-05 `00-intake`: iteracja 2 (FAIL review PR #46)
- 2026-12-05 `00-intake`: done
- 2026-12-05 `04-plan`: in-progress
- 2026-12-05 `04-plan`: review
- 2026-12-05 `04-plan`: done
- 2026-12-05 `06-zadania`: in-progress
- 2026-12-05 `06-zadania`: review
- 2026-12-05 `06-zadania`: done
- 2026-12-05 `wydanie`: in-progress
- 2026-12-05 `wydanie`: review
- 2026-12-05 `wydanie`: done

### Cykl M6-n5-logistyka-b2b

- 2026-12-05 cykl `M6-n5-logistyka-b2b`: start (zlecenie_od 2026-12-05T20:44:15Z), cykl M5-n4-rpc-i-granty w docs/cykle/M5-n4-rpc-i-granty/
- 2026-12-05 `00-intake`: in-progress
- 2026-12-05 `00-intake`: review
- 2026-12-06 `00-intake`: done
- 2026-12-06 `04-plan`: in-progress
- 2026-12-06 `04-plan`: review
- 2026-12-06 `04-plan`: done
- 2026-12-06 `06-zadania`: in-progress
- 2026-12-06 `06-zadania`: review
- 2026-12-06 `06-zadania`: done
- 2026-12-06 `wydanie`: in-progress
- 2026-12-06 `wydanie`: review
- 2026-12-06 `wydanie`: done

### Cykl M7-n6-dostawy

- 2026-12-06 cykl `M7-n6-dostawy`: start (zlecenie_od 2026-12-06T00:39:08Z), cykl M6-n5-logistyka-b2b w docs/cykle/M6-n5-logistyka-b2b/
- 2026-12-06 `00-intake`: in-progress
- 2026-12-06 `00-intake`: review
- 2026-12-06 `00-intake`: iteracja 2 (FAIL review PR #58)
- 2026-12-06 `00-intake`: done
- 2026-12-06 `04-plan`: in-progress
- 2026-12-06 `04-plan`: review
- 2026-12-06 `04-plan`: iteracja 2 (FAIL review PR #59)
- 2026-12-06 `04-plan`: done
- 2026-12-06 `06-zadania`: in-progress
- 2026-12-06 `06-zadania`: review
- 2026-12-06 `06-zadania`: iteracja 2 (FAIL review PR #60)
- 2026-12-06 `06-zadania`: done
- 2026-12-06 `wydanie`: in-progress
- 2026-12-06 `wydanie`: review
- 2026-12-06 `wydanie`: done

### Cykl M8-n7-operacje-wieloetapowe

- 2026-12-06 cykl `M8-n7-operacje-wieloetapowe`: start (zlecenie_od 2026-12-06T11:24:33Z), cykl M7-n6-dostawy w docs/cykle/M7-n6-dostawy/
- 2026-12-06 `00-intake`: in-progress
- 2026-12-06 `00-intake`: review
- 2026-12-06 `00-intake`: done
- 2026-12-06 `04-plan`: in-progress
- 2026-12-06 `04-plan`: review
- 2026-12-06 `04-plan`: iteracja 2 (FAIL review PR #65)
- 2026-12-06 `04-plan`: done
- 2026-12-06 `06-zadania`: in-progress
- 2026-12-06 `06-zadania`: review
- 2026-12-06 `06-zadania`: done
- 2026-12-06 `wydanie`: in-progress
- 2026-12-06 `wydanie`: review
- 2026-12-06 `wydanie`: done

### Cykl M9-n8-data-lokalna

- 2026-12-06 cykl `M9-n8-data-lokalna`: start (zlecenie_od 2026-12-06T15:54:23Z), cykl M8-n7-operacje-wieloetapowe w docs/cykle/M8-n7-operacje-wieloetapowe/
- 2026-12-06 `00-intake`: in-progress
- 2026-12-06 `00-intake`: review
- 2026-12-06 `00-intake`: done
- 2026-12-06 `04-plan`: in-progress
- 2026-12-06 `04-plan`: review
- 2026-12-06 `04-plan`: done
- 2026-12-06 `06-zadania`: in-progress
- 2026-12-06 `06-zadania`: review
- 2026-12-06 `06-zadania`: done
- 2026-12-06 `wydanie`: in-progress
- 2026-12-06 `wydanie`: review
- 2026-12-06 `wydanie`: done

### Cykl M10-n9-inwentaryzacja-punktu

- 2026-12-06 cykl `M10-n9-inwentaryzacja-punktu`: start (zlecenie_od 2026-12-06T21:06:18Z), cykl M9-n8-data-lokalna w docs/cykle/M9-n8-data-lokalna/
- 2026-12-06 `00-intake`: in-progress
- 2026-12-06 `00-intake`: review
- 2026-12-06 `00-intake`: iteracja 2 (FAIL review PR #82)
- 2026-12-06 `00-intake`: done
- 2026-12-06 `04-plan`: in-progress
- 2026-12-06 `04-plan`: review
- 2026-12-06 `04-plan`: done
- 2026-12-06 `06-zadania`: in-progress
- 2026-12-06 `06-zadania`: review
- 2026-12-06 `06-zadania`: done
- 2026-12-06 `wydanie`: in-progress
- 2026-12-06 `wydanie`: review
- 2026-12-07 `wydanie`: done

### Cykl M11-n10-interfejs-admin-magazyn-b2b

- 2026-12-07 cykl `M11-n10-interfejs-admin-magazyn-b2b`: start (zlecenie_od 2026-12-07T07:14:53Z), cykl M10-n9-inwentaryzacja-punktu w docs/cykle/M10-n9-inwentaryzacja-punktu/
- 2026-12-07 `00-intake`: in-progress
- 2026-12-07 `00-intake`: review
- 2026-12-07 `00-intake`: iteracja 2 (FAIL review PR #88)
- 2026-12-07 `00-intake`: done
- 2026-12-07 `04-plan`: in-progress
- 2026-12-07 `04-plan`: review
- 2026-12-07 `04-plan`: done
- 2026-12-07 `06-zadania`: in-progress
- 2026-12-07 `06-zadania`: review
- 2026-12-07 `06-zadania`: done
- 2026-12-07 `wydanie`: in-progress
- 2026-12-07 `wydanie`: review
- 2026-12-07 `wydanie`: done

### Cykl M12-n11-zaleznosci-i-lint

- 2026-12-07 cykl `M12-n11-zaleznosci-i-lint`: start (zlecenie_od 2026-12-07T17:01:11Z), cykl M11-n10-interfejs-admin-magazyn-b2b w docs/cykle/M11-n10-interfejs-admin-magazyn-b2b/
- 2026-12-07 `00-intake`: in-progress
- 2026-12-07 `00-intake`: review
- 2026-12-07 `00-intake`: done
- 2026-12-07 `04-plan`: in-progress
- 2026-12-07 `04-plan`: review
- 2026-12-08 `06-zadania`: in-progress
- 2026-12-08 `04-plan`: done
- 2026-12-08 `06-zadania`: review
- 2026-12-08 `06-zadania`: done
- 2026-12-08 `wydanie`: in-progress
- 2026-12-08 `wydanie`: review
- 2026-12-08 `wydanie`: done

### Cykl M13-n12-id-design-uprawnienia

- 2026-12-08 cykl `M13-n12-id-design-uprawnienia`: start (zlecenie_od 2026-12-08T20:48:54Z), cykl M12-n11-zaleznosci-i-lint w docs/cykle/M12-n11-zaleznosci-i-lint/
- 2026-12-08 `00-intake`: in-progress
- 2026-12-08 `00-intake`: review
- 2026-12-08 `00-intake`: iteracja 2 (FAIL review PR #112)
- 2026-12-08 `04-plan`: in-progress
- 2026-12-08 `00-intake`: done
- 2026-12-08 `04-plan`: review
- 2026-12-08 `04-plan`: iteracja 2 (FAIL review PR #113)
- 2026-12-08 `04-plan`: done
- 2026-12-08 `06-zadania`: in-progress
- 2026-12-08 `06-zadania`: review
- 2026-12-08 `06-zadania`: iteracja 2 (FAIL review PR #114)
- 2026-12-08 `06-zadania`: done
- 2026-12-09 `wydanie`: in-progress
- 2026-12-09 `wydanie`: review
- 2026-12-09 `wydanie`: done

### Cykl M14-porzadki-e2e

- 2026-12-09 cykl `M14-porzadki-e2e`: start (zlecenie_od 2026-12-09T11:24:31Z), cykl M13-n12-id-design-uprawnienia w docs/cykle/M13-n12-id-design-uprawnienia/
- 2026-12-09 `00-intake`: in-progress
- 2026-12-09 `00-intake`: review
- 2026-12-09 `00-intake`: iteracja 2 (FAIL review PR #140)
- 2026-12-09 `00-intake`: done
- 2026-12-09 `04-plan`: in-progress
- 2026-12-09 `04-plan`: review
- 2026-12-09 `04-plan`: done
- 2026-12-09 `06-zadania`: in-progress
- 2026-12-09 `06-zadania`: review
- 2026-12-09 `06-zadania`: iteracja 2 (FAIL review PR #142)
- 2026-12-09 `06-zadania`: done
- 2026-12-09 `wydanie`: in-progress
- 2026-12-09 `wydanie`: review
- 2026-12-09 `wydanie`: done

### Cykl M15-n14-mapa

- 2026-12-14 cykl `M15-n14-mapa`: start (zlecenie_od 2026-12-14T21:17:22Z), cykl M14-porzadki-e2e w docs/cykle/M14-porzadki-e2e/
- 2026-12-14 `00-intake`: in-progress
- 2026-12-14 `00-intake`: review
- 2026-12-14 `00-intake`: done
- 2026-12-14 `04-plan`: in-progress
- 2026-12-14 `04-plan`: review
- 2026-12-14 `04-plan`: done
- 2026-12-14 `06-zadania`: in-progress
- 2026-12-14 `06-zadania`: review
- 2026-12-14 `06-zadania`: done
- 2026-12-15 `08-qa`: in-progress
- 2026-12-15 `08-qa`: review
- 2026-12-15 `08-qa`: done
- 2026-12-15 `wydanie`: in-progress
- 2026-12-15 `wydanie`: review
- 2026-12-15 `wydanie`: done

### Cykl M16-n15-dokumentacja

- 2026-12-16 cykl `M16-n15-dokumentacja`: start (zlecenie_od 2026-12-16T21:42:43Z), cykl M15-n14-mapa w docs/cykle/M15-n14-mapa/
- 2026-12-16 `00-intake`: in-progress
- 2026-12-16 `00-intake`: review
- 2026-12-16 `00-intake`: iteracja 2 (FAIL review PR #202)
- 2026-12-17 `00-intake`: review
- 2026-12-17 `00-intake`: done
- 2026-12-17 `04-plan`: in-progress
- 2026-12-17 `04-plan`: review
- 2026-12-17 `04-plan`: iteracja 2 (FAIL review PR #203)
- 2026-12-17 `04-plan`: done
- 2026-12-17 `06-zadania`: in-progress
- 2026-12-17 `06-zadania`: review
- 2026-12-17 `06-zadania`: iteracja 2 (FAIL review PR #204)
- 2026-12-17 `06-zadania`: done
- 2026-12-17 `08-qa`: in-progress
- 2026-12-17 `08-qa`: review
- 2026-12-17 `08-qa`: done
- 2026-12-17 `wydanie`: in-progress
- 2026-12-17 `wydanie`: review
- 2026-12-17 `wydanie`: iteracja 2 (FAIL review PR #216)
- 2026-12-17 `wydanie`: done

### Cykl M17-n16-dostawy-logistyka

- 2026-12-18 cykl `M17-n16-dostawy-logistyka`: start (zlecenie_od 2026-12-17T23:04:58Z), cykl M16-n15-dokumentacja w docs/cykle/M16-n15-dokumentacja/
- 2026-12-18 `00-intake`: in-progress
- 2026-12-18 `00-intake`: review
- 2026-12-18 `00-intake`: iteracja 2 (FAIL review PR #217)
- 2026-12-18 `00-intake`: done
- 2026-12-18 `04-plan`: in-progress
- 2026-12-18 `04-plan`: review
- 2026-12-18 `04-plan`: iteracja 2 (FAIL review PR #218)
- 2026-12-18 `04-plan`: done
- 2026-12-18 `06-zadania`: in-progress
- 2026-12-18 `06-zadania`: review
- 2026-12-18 `06-zadania`: done
- 2026-12-18 `08-qa`: in-progress
- 2026-12-18 `08-qa`: review
- 2026-12-18 `08-qa`: done
- 2026-12-18 `wydanie`: in-progress
- 2026-12-18 `wydanie`: review
- 2026-12-18 `wydanie`: done

### Cykl M18-n17-poprawki-przed-produkcja

- 2026-12-20 cykl `M18-n17-poprawki-przed-produkcja`: start (zlecenie_od 2026-12-20T21:09:48Z), cykl M17-n16-dostawy-logistyka w docs/cykle/M17-n16-dostawy-logistyka/
- 2026-12-20 `00-intake`: in-progress
- 2026-12-20 `00-intake`: review
- 2026-12-20 `00-intake`: done
- 2026-12-20 `04-plan`: in-progress
- 2026-12-20 `04-plan`: review
- 2026-12-21 `04-plan`: done
- 2026-12-21 `06-zadania`: in-progress
- 2026-12-21 `06-zadania`: review
- 2026-12-21 `06-zadania`: done
- 2026-12-21 `08-qa`: in-progress
- 2026-12-21 `08-qa`: review
- 2026-12-21 `08-qa`: done
- 2026-12-21 `wydanie`: in-progress
- 2026-12-21 `wydanie`: review
- 2026-12-21 `wydanie`: iteracja 2 (FAIL review PR #254)
- 2026-12-21 `wydanie`: done

### Cykl M19-n18-hasla-i-konta

- 2026-12-21 cykl `M19-n18-hasla-i-konta`: start (zlecenie_od 2026-12-21T21:48:37Z), cykl M18-n17-poprawki-przed-produkcja w docs/cykle/M18-n17-poprawki-przed-produkcja/
- 2026-12-21 `00-intake`: in-progress
- 2026-12-21 `00-intake`: review
- 2026-12-21 `00-intake`: iteracja 2 (FAIL review PR #257)
- 2026-12-21 `00-intake`: done
- 2026-12-21 `04-plan`: in-progress
- 2026-12-21 `04-plan`: review
- 2026-12-21 `04-plan`: iteracja 2 (FAIL review PR #258)
- 2026-12-21 `04-plan`: done
- 2026-12-21 `06-zadania`: in-progress
- 2026-12-21 `06-zadania`: review
- 2026-12-21 `06-zadania`: iteracja 2 (FAIL review PR #259)
- 2026-12-21 `06-zadania`: done
- 2026-12-22 `08-qa`: in-progress
- 2026-12-22 `08-qa`: review
- 2026-12-22 `08-qa`: done
- 2026-12-22 `wydanie`: in-progress
- 2026-12-22 `wydanie`: review
- 2026-12-22 `wydanie`: done

<!-- historia:start -->
<!-- Blok generuje scripts/sync-status.sh. Nie edytuj go ręcznie. -->

## Wszystkie zadania zrobione (95)

| Zadanie | Cykl | Kamień | PR | Zamknięte |
|---|---|---|---|---|
| #277 Instrukcja: do czego służą klasyki w Konfig. POS | M19-n18-hasla-i-konta · S | - | #278 | 2026-12-26 |
| #274 Adres bazy produkcyjnej w kodzie dla buildów Lovable | M19-n18-hasla-i-konta · S | - | #276 | 2026-12-26 |
| #272 Licznik dostaw w drodze na „Dostawy” klienta B2B | M19-n18-hasla-i-konta · S | - | #273 | 2026-12-23 |
| #264 Instrukcje, zrzuty i dokumentacja wydania N18 | M19-n18-hasla-i-konta | M28 Hasła i konta | #269 | 2026-12-22 |
| #263 „Zmień hasło” obok „Wyloguj” w każdym panelu | M19-n18-hasla-i-konta | M28 Hasła i konta | #268 | 2026-12-22 |
| #262 Logowanie bez rejestracji, „Ustaw własne hasło” i „Zapomniałeś hasła?” bez e-maila | M19-n18-hasla-i-konta | M28 Hasła i konta | #267 | 2026-12-22 |
| #261 Konta i reset hasła przez administratora: Wygeneruj, zasada hasła, blokada edge functions | M19-n18-hasla-i-konta | M28 Hasła i konta | #266 | 2026-12-22 |
| #260 Hasło tymczasowe i blokada w bazie, rejestracja wyłączona | M19-n18-hasla-i-konta | M28 Hasła i konta | #265 | 2026-12-22 |
| #255 Menu punktu sprzedaży bez „Więcej”: wszystkie pozycje w pasku i w szynie | M18-n17-poprawki-przed-produkcja | M27 Jedna rola, tablica i menu B2B | #256 | 2026-12-21 |
| #245 Instrukcje, zrzuty i dokumentacja wydania N17 | M18-n17-poprawki-przed-produkcja | M27 Jedna rola, tablica i menu B2B | #252 | 2026-12-21 |
| #250 Tablica logistyki na całą szerokość ekranu | M18-n17-poprawki-przed-produkcja | M27 Jedna rola, tablica i menu B2B | #251 | 2026-12-21 |
| #243 Tablica logistyki w jednym rzędzie: pięć kolumn min 280 px z przewijaniem w bok | M18-n17-poprawki-przed-produkcja | M27 Jedna rola, tablica i menu B2B | #246 | 2026-12-21 |
| #242 Jedna rola administratora: migracja ceo → admin, blokada roli prezes, ekrany i instrukcja | M18-n17-poprawki-przed-produkcja | M27 Jedna rola, tablica i menu B2B | #248 | 2026-12-21 |
| #244 Menu klienta B2B bez „Więcej”: sześć pozycji w pasku i w menu | M18-n17-poprawki-przed-produkcja | M27 Jedna rola, tablica i menu B2B | #247 | 2026-12-21 |
| #225 Instrukcje ról, zrzuty i dokumentacja wydania N16 | M17-n16-dostawy-logistyka | M26 Wspólny panel logistyki i kolumna Dostarczone | #236 | 2026-12-18 |
| #224 Kolumna „Dostarczone” i znacznik czekania na potwierdzenie na tablicy logistyki | M17-n16-dostawy-logistyka | M26 Wspólny panel logistyki i kolumna Dostarczone | #235 | 2026-12-18 |
| #230 „Trasy” wszystkich kierowców i kierowca z pełnym panelem logistyki na ekranie | M17-n16-dostawy-logistyka | M26 Wspólny panel logistyki i kolumna Dostarczone | #234 | 2026-12-18 |
| #222 Ekrany dostawy: „Załaduj” z wyborem kierowcy, „Dostawy” odbiorcy z potwierdzeniem, przystanek bez podpisu | M17-n16-dostawy-logistyka | M25 Dostawa B2B i przyciski | #232 | 2026-12-18 |
| #223 Kierowca z uprawnieniami logistyka: migracja polityk, straży i funkcji oraz matryca | M17-n16-dostawy-logistyka | M26 Wspólny panel logistyki i kolumna Dostarczone | #231 | 2026-12-18 |
| #220 Migracja dostawy przez odbiorcę: „Załaduj” z kierowcą, potwierdzenie odbiorcy, straże, naprawa zamówień | M17-n16-dostawy-logistyka | M25 Dostawa B2B i przyciski | #227 | 2026-12-18 |
| #221 Przyciski bez uciętego tekstu i nazwy produktów suchych na tablicy logistyki | M17-n16-dostawy-logistyka | M25 Dostawa B2B i przyciski | #226 | 2026-12-18 |
| #209 Dokumentacja wydania N15 | M16-n15-dokumentacja | M24 Dokumentacja użytkowa, techniczna i wydanie | #214 | 2026-12-17 |
| #208 Dokumentacja użytkowa ról ze zrzutami i test pokrycia | M16-n15-dokumentacja | M24 Dokumentacja użytkowa, techniczna i wydanie | #213 | 2026-12-17 |
| #206 Automat zrzutów ekranu w CI (projekt Playwright zrzuty, workflow) i pierwsze zrzuty | M16-n15-dokumentacja | M23 Instrukcja w aplikacji i zrzuty | #211 | 2026-12-17 |
| #207 Dokumentacja techniczna stanu aplikacji po N1–N15 | M16-n15-dokumentacja | M24 Dokumentacja użytkowa, techniczna i wydanie | #212 | 2026-12-17 |
| #205 „Instrukcja” w menu każdej roli: rejestr poza matrycą, nawigacja, strona z rendererem i przełącznikiem | M16-n15-dokumentacja | M23 Instrukcja w aplikacji i zrzuty | #210 | 2026-12-17 |
| #194 Dokumentacja wydania N14 | M15-n14-mapa | M22 Mapa punktów i wydanie | #199 | 2026-12-15 |
| #193 Widok „Mapa punktów” w panelu administracji z wierszem matrycy widoków | M15-n14-mapa | M22 Mapa punktów i wydanie | #198 | 2026-12-15 |
| #192 Mapa trasy kierowcy, „Nawiguj”, mapa auta i mapka zlecenia w logistyce | M15-n14-mapa | M21 Miejsce punktu i nawigacja | #197 | 2026-12-15 |
| #191 Wybór miejsca punktu na mapie w oknach lokalizacji i wspólny moduł mapy | M15-n14-mapa | M21 Miejsce punktu i nawigacja | #196 | 2026-12-15 |
| #190 Migracja współrzędnych lokalizacji (pos_locations.lat/lng) z pgTAP | M15-n14-mapa | M21 Miejsce punktu i nawigacja | #195 | 2026-12-14 |
| #185 Poprawki po teście lokalnym (pojemność, lider, Konfig. POS na żywo) | M14-porzadki-e2e · S | - | #186 | 2026-12-14 |
| #181 Potwierdzenia przed nieodwracalnymi akcjami, ekran awarii i statusy dostaw po polsku | M14-porzadki-e2e · S | - | #183 | 2026-12-10 |
| #179 Błędne dane na ekranach: waga partii, rola LOGISTYKA, lider lokalizacji, nadawca dostawy, zadanie Braki, numer partii | M14-porzadki-e2e · S | - | #184 | 2026-12-10 |
| #180 Teksty po polsku: strona 404, kalendarz daty dostawy, odmiana liczby zamówień | M14-porzadki-e2e · S | - | #182 | 2026-12-10 |
| #175 Szkic instrukcji użytkownika dla każdej roli | M14-porzadki-e2e · S | - | #178 | 2026-12-10 |
| #173 Zrzuty ekranu z każdego kroku testu łańcucha jako artefakt CI | M14-porzadki-e2e · S | - | #176 | 2026-12-10 |
| #174 Porządki po N13 bez zmian dla użytkownika (README, martwy kod Kompletacji, niestabilny test, plan) | M14-porzadki-e2e · S | - | #177 | 2026-12-10 |
| #171 Ł3: skompletowane zapotrzebowanie punktu widoczne w kolumnie „Do załadunku” z przydziałem kierowcy | M14-porzadki-e2e · S | - | #172 | 2026-12-10 |
| #168 Ł2: sprawdzenie wydawania zapotrzebowań punktów w Kompletacji | M14-porzadki-e2e · S | - | #170 | 2026-12-09 |
| #167 Ł1: stan punktu na liście lokalizacji administratora uwzględnia ruchy po inwentaryzacji | M14-porzadki-e2e · S | - | #169 | 2026-12-09 |
| #153 Dokumentacja wydania N13 | M14-porzadki-e2e | M20 Test łańcucha, porządki i wydanie | #164 | 2026-12-09 |
| #152 Porządki techniczne kodu i testów (typy testów, próg lint, dostępność, martwy kod, e2e) | M14-porzadki-e2e | M20 Test łańcucha, porządki i wydanie | #163 | 2026-12-09 |
| #151 Test całego łańcucha z 7 panelami i naprawa wykrytych błędów | M14-porzadki-e2e | M20 Test łańcucha, porządki i wydanie | #162 | 2026-12-09 |
| #149 Odświeżanie na żywo we wszystkich panelach | M14-porzadki-e2e | M19 Zmiany na żywo | #161 | 2026-12-09 |
| #146 Drobne błędy produkcji, punktu, menu i wyszukiwania smaku (B5, B6, B7, B9, B10) | M14-porzadki-e2e | M18 Błędy i uprawnienia | #158 | 2026-12-09 |
| #150 Porządki bazy i repo (contract funkcji inwentaryzacji, polityki profiles, indeksy, konfiguracja) | M14-porzadki-e2e | M20 Test łańcucha, porządki i wydanie | #160 | 2026-12-09 |
| #147 Archiwizacja tras na ekranie przez RPC z kontrolą błędu | M14-porzadki-e2e | M18 Błędy i uprawnienia | #159 | 2026-12-09 |
| #148 Migracja publikacji realtime dla tabel łańcucha z pgTAP | M14-porzadki-e2e | M19 Zmiany na żywo | #157 | 2026-12-09 |
| #145 Pojemność punktu i drobne błędy panelu administratora i klienta B2B (B1–B4, B8, B11, B12) | M14-porzadki-e2e | M18 Błędy i uprawnienia | #155 | 2026-12-09 |
| #144 Kolumna „W trasie” w Kompletacji logistyki | M14-porzadki-e2e | M18 Błędy i uprawnienia | #154 | 2026-12-09 |
| #143 Migracja uprawnień N13 (archiwizacja przez RPC, kierownik punktu, magazyn) z pgTAP | M14-porzadki-e2e | M18 Błędy i uprawnienia | #156 | 2026-12-09 |
| #126 Dokumentacja wydania N12 i sprawdzenie granic całego zlecenia | M13-n12-id-design-uprawnienia | M17 Panele ról | #138 | 2026-12-09 |
| #124 Panel Klienta B2B w designie v2 (układ dotykowy) | M13-n12-id-design-uprawnienia | M17 Panele ról | #136 | 2026-12-09 |
| #125 Ekran Uprawnienia i egzekwowanie matrycy w menu, trasach i po logowaniu | M13-n12-id-design-uprawnienia | M16 Administrator i uprawnienia | #137 | 2026-12-09 |
| #123 Panel Logistyki i Kierowcy w designie v2 | M13-n12-id-design-uprawnienia | M17 Panele ról | #135 | 2026-12-09 |
| #122 Panel Administratora i Prezesa w designie v2 (menu w grupach, Pulpit „Wymaga uwagi”) | M13-n12-id-design-uprawnienia | M16 Administrator i uprawnienia | #134 | 2026-12-09 |
| #121 Punkt sprzedaży w designie v2 (układ dotykowy) | M13-n12-id-design-uprawnienia | M17 Panele ról | #132 | 2026-12-09 |
| #120 Panel Produkcji w designie v2 | M13-n12-id-design-uprawnienia | M17 Panele ról | #133 | 2026-12-09 |
| #117 Numer zamówienia B2B na ekranach klienta, administratora, logistyki i kierowcy | M13-n12-id-design-uprawnienia | M15 Dane i fundament | #129 | 2026-12-09 |
| #118 Migracja matrycy uprawnień do widoków (tabele, historia, funkcje zapisu i wersji) | M13-n12-id-design-uprawnienia | M16 Administrator i uprawnienia | #131 | 2026-12-09 |
| #119 Panel Magazynu w designie v2 | M13-n12-id-design-uprawnienia | M17 Panele ról | #130 | 2026-12-09 |
| #116 Fundament v2: czcionka, tokeny, rejestr widoków, hook roli, układy i nawigacja e2e | M13-n12-id-design-uprawnienia | M15 Dane i fundament | #128 | 2026-12-09 |
| #115 Migracja numeru zamówienia B2B (kolumna, trigger, numery wsteczne) | M13-n12-id-design-uprawnienia | M15 Dane i fundament | #127 | 2026-12-09 |
| #106 Dokumentacja wydania N11 | M12-n11-zaleznosci-i-lint | M14 Zależności i lint | #110 | 2026-12-08 |
| #105 Stałe i typowane zapytania do bazy, próg lint (B-607, B-608) | M12-n11-zaleznosci-i-lint | M14 Zależności i lint | #109 | 2026-12-08 |
| #103 Zależności w zakresach semver i lista podatności major (B-606) | M12-n11-zaleznosci-i-lint | M14 Zależności i lint | #108 | 2026-12-08 |
| #104 Konkretne komunikaty odmowy zamówienia hurtowego (W-59) | M12-n11-zaleznosci-i-lint | M14 Zależności i lint | #107 | 2026-12-08 |
| #94 Karta F-13 (B-340, wariant A) i dokumentacja wydania N10 | M11-n10-interfejs-admin-magazyn-b2b | M13 Interfejs panelu admina, magazynu i B2B | #98 | 2026-12-07 |
| #93 Panel admina: powody odmowy, „Dostępne” w Mroźni, braki suche i kafelek, lista po edycji zamówienia | M11-n10-interfejs-admin-magazyn-b2b | M13 Interfejs panelu admina, magazynu i B2B | #97 | 2026-12-07 |
| #91 Migracja N10 i limit alokacji klienta hurtowego (baza, katalog, komunikaty) | M11-n10-interfejs-admin-magazyn-b2b | M13 Interfejs panelu admina, magazynu i B2B | #96 | 2026-12-07 |
| #92 Wydanie towaru z mroźni z wybraną ilością | M11-n10-interfejs-admin-magazyn-b2b | M13 Interfejs panelu admina, magazynu i B2B | #95 | 2026-12-07 |
| #85 Inwentaryzacja punktu: ilości braków w zapotrzebowaniu, kompletacja od jednej kuwety, pusta inwentaryzacja i dokumentacja wydania N9 | M10-n9-inwentaryzacja-punktu | M12 Inwentaryzacja punktu | #86 | 2026-12-06 |
| #79 Data „dziś” i data dostawy w Europe/Warsaw, dane testowe z dniem polskim i dokumentacja wydania N8 | M9-n8-data-lokalna | M11 Data dziś i data dostawy w Europe/Warsaw | #80 | 2026-12-06 |
| #70 Edycja zamówienia hurtowego w jednej operacji i dokumentacja wydania N7 | M8-n7-operacje-wieloetapowe | M10 Operacje wieloetapowe i numeracja partii | #74 | 2026-12-06 |
| #69 Potwierdzenie dostawy i odbioru w jednej operacji | M8-n7-operacje-wieloetapowe | M10 Operacje wieloetapowe i numeracja partii | #73 | 2026-12-06 |
| #68 Wydanie, załadunek i przypisanie trasy w jednej operacji, lista kierowców z rolą | M8-n7-operacje-wieloetapowe | M10 Operacje wieloetapowe i numeracja partii | #72 | 2026-12-06 |
| #67 Partie i korekty mroźni w jednej operacji z numerem z bazy | M8-n7-operacje-wieloetapowe | M10 Operacje wieloetapowe i numeracja partii | #71 | 2026-12-06 |
| #61 Dostawy i potwierdzanie odbioru: migracja N6, hooki dostaw i dokumentacja wydania N6 | M7-n6-dostawy | M9 Dostawy i potwierdzanie odbioru | #62 | 2026-12-06 |
| #55 Logistyka a zamówienia B2B: polityki N5, strażnik zamówień i dokumentacja wydania N5 | M6-n5-logistyka-b2b | M8 Logistyka a zamówienia B2B | #56 | 2026-12-06 |
| #49 RPC SECURITY DEFINER z kontrolą wywołującego, granty bez anon i dokumentacja wydania N4 | M5-n4-rpc-i-granty | M7 RPC i granty | #50 | 2026-12-05 |
| #43 Polityki zapisu ruchów, pozycji, rezerwacji, dostaw i raportów punktu, blokada stanu przy równoległych wydaniach i dokumentacja wydania N3 | M4-n3-polityki-zapisu | M6 Polityki zapisu ról | #44 | 2026-12-05 |
| #37 Dane firmy, alerty i zamówienia hurtowe tylko dla kont z rolą, e-mail profilu tylko od systemu i dokumentacja wydania N2 | M3-n2-dane-dla-kont-bez-roli | M5 Dane firmy tylko dla kont z rolą | #38 | 2026-12-05 |
| #31 Usługa kont bez bootstrap_users, repo bez funkcji qa-* i dokumentacja wydania N1 | M2-n1-funkcje-bez-autoryzacji | M4 Usługa kont bez furtki i repo bez funkcji qa-* | #32 | 2026-12-05 |
| #15 Raport z testów M1 i dokumentacja wydania | M1 | M3 Testy funkcjonalne, weryfikacja kodu i raport | #26 | 2026-12-05 |
| #14 E2E punktu sprzedaży i klienta B2B (F-20..F-26) | M1 | M3 Testy funkcjonalne, weryfikacja kodu i raport | #25 | 2026-12-04 |
| #13 E2E produkcji, magazynu i logistyki (F-14..F-19) | M1 | M3 Testy funkcjonalne, weryfikacja kodu i raport | #24 | 2026-12-04 |
| #12 E2E panelu admina (F-02..F-13) | M1 | M3 Testy funkcjonalne, weryfikacja kodu i raport | #23 | 2026-12-04 |
| #11 Testy integracyjne: rejestracja, wywołania anon i edge functions | M1 | M2 Testy bezpieczeństwa | #21 | 2026-12-04 |
| #10 Testy bazy: macierz RLS, RPC i triggery (pgTAP) | M1 | M2 Testy bezpieczeństwa | #22 | 2026-12-04 |
| #9 Weryfikacja kodu: lint, typy, zależności, znane błędy i wątki z rozmów | M1 | M3 Testy funkcjonalne, weryfikacja kodu i raport | #20 | 2026-12-04 |
| #8 Baza testowa: seed syntetyczny i logowanie każdej roli (F-01) | M1 | M1 Szkielet i uruchomienie lokalne | #19 | 2026-12-04 |
| #7 Szkielet: pnpm, lokalny Supabase, CI i Playwright | M1 | M1 Szkielet i uruchomienie lokalne | #18 | 2026-12-04 |
| #16 Oznacz publiczny klucz anon w historii jako znany (.gitleaksignore) | M1 · S | - | #17 | 2026-12-04 |
| #5 Usuń .env z repo przed upublicznieniem | M1 · S | - | #4 | 2026-12-04 |
<!-- historia:end -->

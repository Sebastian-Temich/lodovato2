// Pokrycie i spójność dokumentacji użytkowej (W-83, W-82/K2; ADR-038 pkt 2, 4; issue #208, T60).
// Kontrakt: każdy widok własnego panelu roli z rejestru src/lib/widoki.ts ma w pliku roli rozdział
// `## Etykieta {#panel-zakladka}` ze zrzutem i z odnośnikiem do rozdziału innego widoku. Nowy widok bez
// opisu, brakujący zrzut albo martwy odnośnik daje czerwony test. Kotwice plików ról liczy renderer
// aplikacji (naglowki), kotwice pozostałych plików GitHub (README i docs/techniczna czyta się na GitHubie).
import { describe, expect, test } from "vitest";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { NAZWA_ROLI, PLIK_ROLI, ROLE_INSTRUKCJI } from "@/components/instrukcja/tresc";
import { naglowki } from "@/lib/markdown";
import { rolaMaWidok, widokiPanelu, type PanelWidokow, type Widok } from "@/lib/widoki";
import type { UserRole } from "@/types/auth";

const REPO = path.resolve(__dirname, "../..");
const UZYTKOWNIK = path.join(REPO, "docs/uzytkownik");
const TECHNICZNA = path.join(REPO, "docs/techniczna");

/** Własny panel roli (issue #208, „Cel”). */
const PANEL_ROLI: Record<UserRole, PanelWidokow> = {
  admin: "admin",
  production_manager: "produkcja",
  warehouse: "magazyn",
  logistics: "logistyka",
  driver: "logistyka",
  pos_leader: "pos",
  b2b_client: "b2b",
};

/** Warianty zrzutu wymagane w rozdziale widoku: urządzenie, na którym pracuje rola. */
const WARIANTY: Record<UserRole, string[]> = {
  admin: [""],
  production_manager: [""],
  warehouse: [""],
  logistics: [""],
  driver: ["-telefon"],
  pos_leader: ["-telefon", "-tablet"],
  b2b_client: ["-telefon", "-tablet"],
};

const czytaj = (plik: string) => readFileSync(plik, "utf8");
const trescPlikuRoli = (rola: UserRole) => czytaj(path.join(UZYTKOWNIK, PLIK_ROLI[rola]));

/** Widoki własnego panelu, które rola ma w rejestrze; „Uprawnienia” i „Instrukcja” poza kontraktem W-83. */
function widokiRoli(rola: UserRole): Widok[] {
  return widokiPanelu(PANEL_ROLI[rola]).filter((w) => !w.pozaMatryca && !w.tylkoAdministrator && rolaMaWidok(rola, w));
}

const kotwica = (w: Widok) => `${w.panel}-${w.zakladka}`;

interface Rozdzial {
  id: string;
  tekst: string;
  tresc: string;
}

/** Rozdziały ## pliku z treścią do następnego ##. */
function rozdzialy(md: string): Rozdzial[] {
  const tresci = md.split(/^## .*$/m).slice(1);
  return naglowki(md, 2).map((n, i) => ({ id: n.id, tekst: n.tekst, tresc: tresci[i] ?? "" }));
}

/** Tekst bez bloków kodu i kodu w linii (przykłady składni to nie odnośniki). */
const bezKodu = (md: string) => md.replace(/^```[\s\S]*?^```/gm, "").replace(/`[^`\n]*`/g, "");

const obrazy = (md: string) => [...bezKodu(md).matchAll(/!\[([^\]]*)\]\(([^)\s]+)\)/g)].map((m) => ({ alt: m[1], cel: m[2] }));
const odnosniki = (md: string) => [...bezKodu(md).matchAll(/(?<!!)\[[^\]]+\]\(([^)\s]+)\)/g)].map((m) => m[1]);

/** Kotwice nagłówków jak na GitHubie (polskie litery zostają, znaki przestankowe znikają). */
function kotwiceGitHuba(md: string): string[] {
  const uzyte = new Map<string, number>();
  return [...md.replace(/^```[\s\S]*?^```/gm, "").matchAll(/^#{1,6}\s+(.+?)\s*$/gm)].map(([, tekst]) => {
    const id = tekst
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s_-]/gu, "")
      .replace(/\s/g, "-");
    const ile = uzyte.get(id) ?? 0;
    uzyte.set(id, ile + 1);
    return ile === 0 ? id : `${id}-${ile}`;
  });
}

const PLIKI_ROL = new Set(ROLE_INSTRUKCJI.map((r) => path.join(UZYTKOWNIK, PLIK_ROLI[r])));

function kotwicePliku(plik: string): string[] {
  const md = czytaj(plik);
  return PLIKI_ROL.has(plik) ? ([1, 2, 3] as const).flatMap((p) => naglowki(md, p).map((n) => n.id)) : kotwiceGitHuba(md);
}

const plikiMd = (katalog: string) =>
  readdirSync(katalog)
    .filter((p) => p.endsWith(".md"))
    .map((p) => path.join(katalog, p));

/** Odnośniki względne pliku, które nie prowadzą do istniejącego pliku albo kotwicy. */
function martweOdnosniki(plik: string): string[] {
  return odnosniki(czytaj(plik)).filter((cel) => {
    if (/^[a-z][a-z0-9+.-]*:/i.test(cel)) return false;
    const [sciezka, fragment] = cel.split("#");
    const docelowy = sciezka ? path.resolve(path.dirname(plik), decodeURIComponent(sciezka)) : plik;
    if (!existsSync(docelowy)) return true;
    return fragment !== undefined && !(docelowy.endsWith(".md") && kotwicePliku(docelowy).includes(decodeURIComponent(fragment)));
  });
}

describe.each([...ROLE_INSTRUKCJI])("W-83: instrukcja roli %s", (rola) => {
  const md = trescPlikuRoli(rola);
  const lista = rozdzialy(md);
  const widoki = widokiRoli(rola);

  test("plik zaczyna się od „# Instrukcja: NAZWA ROLI”, jedyny nagłówek #", () => {
    expect(md.split("\n")[0]).toBe(`# Instrukcja: ${NAZWA_ROLI[rola]}`);
    expect(naglowki(md, 1)).toHaveLength(1);
  });

  test("każdy widok własnego panelu ma rozdział z etykietą i kotwicą, w kolejności menu", () => {
    expect(widoki.length).toBeGreaterThan(0);
    const oczekiwane = widoki.map((w) => ({ id: kotwica(w), tekst: w.etykieta }));
    const kotwice = new Set(oczekiwane.map((o) => o.id));
    expect(lista.filter((r) => kotwice.has(r.id)).map(({ id, tekst }) => ({ id, tekst }))).toEqual(oczekiwane);
  });

  test.each(widoki.map((w) => [w.klucz, w] as const))("%s: zrzut własnego widoku i przejście do innego widoku", (_, w) => {
    const rozdzial = lista.find((r) => r.id === kotwica(w));
    const cele = obrazy(rozdzial?.tresc ?? "").map((o) => o.cel);
    for (const wariant of WARIANTY[rola]) expect(cele).toContain(`zrzuty/${w.panel}/${w.zakladka}${wariant}.png`);

    const inneWidoki = widokiPanelu(w.panel).filter((i) => i.klucz !== w.klucz && !i.pozaMatryca).map((i) => `#${kotwica(i)}`);
    expect(odnosniki(rozdzial?.tresc ?? "").filter((cel) => inneWidoki.includes(cel))).not.toHaveLength(0);
  });

  test("składnia, którą pokazuje aplikacja: listy płaskie i numerowane bez przerw, bez cytatów i HTML", () => {
    const linie = md.split("\n");
    expect(linie.filter((l) => /^\s+([-*]|\d+\.)\s/.test(l))).toEqual([]);
    expect(linie.filter((l) => /^\s*(>|<[a-z!/])/i.test(l))).toEqual([]);
    // Lista przerwana obrazem albo pustą linią zaczyna się w aplikacji od 1, więc numery muszą iść po kolei.
    const zle: string[] = [];
    let poprzedni = 0;
    for (const l of linie) {
      const numer = /^(\d+)\.\s/.exec(l);
      if (numer) {
        if (Number(numer[1]) !== poprzedni + 1) zle.push(l);
        poprzedni = Number(numer[1]);
      } else if (!/^\s+\S/.test(l)) poprzedni = 0;
    }
    expect(zle).toEqual([]);
  });
});

describe("W-83: „Inne panele” administratora", () => {
  test("admin: odnośnik do pliku roli każdego innego panelu i przełącznik ról", () => {
    const rozdzial = rozdzialy(trescPlikuRoli("admin")).find((r) => r.tekst === "Inne panele");
    const pliki = ROLE_INSTRUKCJI.filter((r) => PANEL_ROLI[r] !== "admin").map((r) => PLIK_ROLI[r]);
    expect(odnosniki(rozdzial?.tresc ?? "")).toEqual(expect.arrayContaining(pliki));
    expect(rozdzial?.tresc).toContain("„Pokaż instrukcję roli”");
  });
});

// W-89/K6, R8 (issue #242, ADR-041 pkt 7): jedna instrukcja administratora z treścią dawnej instrukcji prezesa.
describe("W-89/K6: jedna instrukcja administratora", () => {
  const md = trescPlikuRoli("admin");

  test("pliku dawnej instrukcji prezesa nie ma, a lista ról instrukcji to 7 plików bez niego", () => {
    expect(existsSync(path.join(UZYTKOWNIK, "prezes.md"))).toBe(false);
    expect(plikiMd(UZYTKOWNIK).map((p) => path.basename(p)).sort()).toEqual(
      ["README.md", ...ROLE_INSTRUKCJI.map((r) => PLIK_ROLI[r])].sort(),
    );
    expect(ROLE_INSTRUKCJI).toHaveLength(7);
  });

  test("instrukcja administratora ma treść dawnej instrukcji prezesa (łańcuch na żywo, kafle Pulpitu, brak lokalizacji)", () => {
    expect(rozdzialy(md).map((r) => r.tekst)).toContain("Śledź łańcuch dostaw na żywo");
    expect(md).toContain("Sprawdź kafle i kliknij „Szczegóły”");
    expect(md).toContain("nie zmieniają „SUMY”");
    expect(md).toContain("„Brak przypisanej lokalizacji B2B”");
  });

  test("bez rozdziału i wzmianek o roli Prezes w instrukcjach administratora i w spisie treści", () => {
    expect(md).not.toMatch(/prezes/i);
    expect(czytaj(path.join(UZYTKOWNIK, "README.md"))).not.toMatch(/prezes/i);
  });

  // Issue #245 (T72), kryterium 1: żaden plik docs/uzytkownik/ nie wspomina roli Prezes (także instrukcje
  // innych ról, np. „widoczne u Prezesa”).
  test.each(plikiMd(UZYTKOWNIK).map((p) => [path.basename(p), p]))("%s: bez wzmianki o roli Prezes", (_, plik) => {
    expect(
      czytaj(plik)
        .split("\n")
        .filter((l) => /prezes/i.test(l)),
    ).toEqual([]);
  });
});

// Issue #264 (T79), kryterium 1; W-92–W-96: hasło nadaje administrator, a użytkownik ustawia własne.
describe("N18: hasła w instrukcjach", () => {
  const HASLA = ["„Zmień hasło”", "„Ustaw własne hasło”", "„Zapomniałeś hasła?”"];

  test.each([...ROLE_INSTRUKCJI])("%s: rozdział o haśle z trzema przebiegami i zrzutami", (rola) => {
    const rozdzial = rozdzialy(trescPlikuRoli(rola)).find((r) => r.id === "haslo");
    for (const nazwa of HASLA) expect(rozdzial?.tresc).toContain(nazwa);

    const wariant = WARIANTY[rola].includes("-telefon") ? "-telefon" : "";
    expect(obrazy(rozdzial?.tresc ?? "").map((o) => o.cel)).toEqual([
      `zrzuty/konto/ustaw_haslo${wariant}.png`,
      `zrzuty/konto/zmien_haslo${wariant}.png`,
    ]);
  });

  test("README instrukcji: trzy przebiegi i zrzuty logowania", () => {
    const md = czytaj(path.join(UZYTKOWNIK, "README.md"));
    for (const nazwa of HASLA) expect(md).toContain(nazwa);
    expect(obrazy(md).map((o) => o.cel)).toEqual(
      expect.arrayContaining(["zrzuty/konto/logowanie.png", "zrzuty/konto/logowanie_zapomniane.png"]),
    );
  });

  test("administrator: zakładanie konta i „Resetuj” z „Wygeneruj” i zrzutami okien", () => {
    const rozdzial = rozdzialy(trescPlikuRoli("admin")).find((r) => r.id === "admin-uzytkownicy");
    expect(rozdzial?.tresc.match(/„Wygeneruj”/g)?.length).toBeGreaterThanOrEqual(2);
    expect(obrazy(rozdzial?.tresc ?? "").map((o) => o.cel)).toEqual(
      expect.arrayContaining(["zrzuty/admin/uzytkownicy_dodaj.png", "zrzuty/admin/uzytkownicy_resetuj.png"]),
    );
  });

  test.each(plikiMd(UZYTKOWNIK).map((p) => [path.basename(p), p]))("%s: bez samodzielnej rejestracji i dawnych zasad hasła", (_, plik) => {
    const dawne = /zarejestruj się|wyślij link|aktywacyjn|6 znaków/i;
    expect(czytaj(plik).split("\n").filter((l) => dawne.test(l))).toEqual([]);
  });
});

describe("spójność docs/uzytkownik i docs/techniczna", () => {
  test.each(plikiMd(UZYTKOWNIK).map((p) => [path.basename(p), p]))("%s: każdy obraz istnieje i ma tekst alternatywny", (_, plik) => {
    for (const { alt, cel } of obrazy(czytaj(plik))) {
      expect(cel).toMatch(/^zrzuty\/[a-z0-9]+\/[a-z0-9_]+(-telefon|-tablet)?\.png$/);
      expect(existsSync(path.join(UZYTKOWNIK, cel)), `brak pliku ${cel}`).toBe(true);
      expect(alt.trim().length, `tekst alternatywny ${cel}`).toBeGreaterThan(15);
    }
  });

  test.each([...plikiMd(UZYTKOWNIK), ...plikiMd(TECHNICZNA)].map((p) => [path.relative(REPO, p), p]))(
    "%s: każdy odnośnik względny prowadzi do pliku albo kotwicy",
    (_, plik) => {
      expect(martweOdnosniki(plik)).toEqual([]);
    },
  );

  test.each(plikiMd(UZYTKOWNIK).map((p) => [path.basename(p), p]))("%s: bez adresów e-mail, haseł i kodów PIN", (_, plik) => {
    const md = czytaj(plik);
    expect(md.match(/[\w.+-]+@[\w-]+\.[\w.-]+/g) ?? []).toEqual([]);
    expect(md.match(/\b(hasło|PIN)\s*[:=]\s*\S+/gi) ?? []).toEqual([]);
  });
});

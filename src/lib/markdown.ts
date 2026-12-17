// Wbudowany renderer podzbioru Markdown dla „Instrukcji” (W-82, ADR-038 pkt 2, 3; issue #205, T58).
// Bez zależności i bez surowego HTML: tekst trafia do drzewa React jako zwykłe ciągi (React je
// ucieka), więc znacznik HTML z pliku jest tekstem. Składnia: nagłówki #–### z opcjonalną kotwicą
// {#panel-zakladka}, akapity, listy `-` i `1.`, **pogrubienie**, `kod`, [odnośniki](…), ![obrazy](…)
// i proste tabele. Inna składnia zostaje zwykłym tekstem.
import { createElement as h, Fragment, useState, type ReactNode } from "react";

export interface OpcjeMarkdown {
  /** Adres obrazu dla ścieżki z pliku (np. `zrzuty/logistyka/trasy.png`); `undefined` → tekst alternatywny. */
  adresObrazu?: (sciezka: string) => string | undefined;
  /** Adres odnośnika względnego do pliku (np. `logistyka.md`); `undefined` → sam tekst odnośnika. */
  adresOdnosnika?: (sciezka: string) => string | undefined;
  /** Pomija pierwszy nagłówek `#` (strona renderuje własny nagłówek, W-82 Z3). */
  pominNaglowek1?: boolean;
}

export interface Naglowek {
  poziom: 1 | 2 | 3;
  tekst: string;
  id: string;
}

const POLSKIE: Record<string, string> = { ą: "a", ć: "c", ę: "e", ł: "l", ń: "n", ó: "o", ś: "s", ź: "z", ż: "z" };

/** Kotwica z tekstu nagłówka: małe litery łacińskie, cyfry i myślniki. */
function kotwicaZTekstu(tekst: string): string {
  return tekst
    .toLowerCase()
    .replace(/[ąćęłńóśźż]/g, (z) => POLSKIE[z])
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const NAGLOWEK = /^(#{1,3})\s+(.+?)\s*$/;
const KOTWICA = /\s*\{#([a-z0-9_-]+)\}$/;

interface Blok {
  rodzaj: "naglowek" | "akapit" | "ul" | "ol" | "tabela";
  poziom?: 1 | 2 | 3;
  tekst?: string;
  id?: string;
  punkty?: string[];
  wiersze?: string[][];
}

/** Komórki wiersza tabeli `| a | b |`. */
function komorki(linia: string): string[] {
  return linia
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((k) => k.trim());
}

const SEPARATOR_TABELI = /^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?$/;
const PUNKT_UL = /^[-*]\s+(.*)$/;
const PUNKT_OL = /^\d+\.\s+(.*)$/;

/** Podział pliku na bloki; id nagłówków unikalne w obrębie pliku. */
function bloki(md: string): Blok[] {
  const linie = md.replace(/\r\n?/g, "\n").split("\n");
  const wynik: Blok[] = [];
  const uzyte = new Map<string, number>();
  const unikalne = (id: string) => {
    const ile = (uzyte.get(id) ?? 0) + 1;
    uzyte.set(id, ile);
    return ile === 1 ? id : `${id}-${ile}`;
  };
  let akapit: string[] = [];
  const zamknijAkapit = () => {
    if (akapit.length) wynik.push({ rodzaj: "akapit", tekst: akapit.join(" ") });
    akapit = [];
  };

  for (let i = 0; i < linie.length; i++) {
    const linia = linie[i];
    const przycieta = linia.trim();
    if (!przycieta) {
      zamknijAkapit();
      continue;
    }
    const naglowek = NAGLOWEK.exec(przycieta);
    if (naglowek && linia === przycieta) {
      zamknijAkapit();
      const jawna = KOTWICA.exec(naglowek[2]);
      const tekst = jawna ? naglowek[2].slice(0, jawna.index) : naglowek[2];
      const poziom = naglowek[1].length as 1 | 2 | 3;
      wynik.push({ rodzaj: "naglowek", poziom, tekst, id: unikalne(jawna ? jawna[1] : kotwicaZTekstu(tekst)) });
      continue;
    }
    if (przycieta.startsWith("|") && SEPARATOR_TABELI.test(linie[i + 1]?.trim() ?? "")) {
      zamknijAkapit();
      const wiersze = [komorki(przycieta)];
      i += 2;
      while (i < linie.length && linie[i].trim().startsWith("|")) wiersze.push(komorki(linie[i++]));
      i--;
      wynik.push({ rodzaj: "tabela", wiersze });
      continue;
    }
    const ul = linia === przycieta ? PUNKT_UL.exec(przycieta) : null;
    const ol = linia === przycieta ? PUNKT_OL.exec(przycieta) : null;
    if (ul || ol) {
      zamknijAkapit();
      const rodzaj = ul ? "ul" : "ol";
      const wzor = ul ? PUNKT_UL : PUNKT_OL;
      const punkty = [(ul ?? ol)![1]];
      // Kolejne punkty tej samej listy i linie z wcięciem (ciąg punktu).
      while (i + 1 < linie.length && linie[i + 1].trim()) {
        const nast = linie[i + 1];
        const punkt = nast === nast.trimStart() ? wzor.exec(nast) : null;
        if (punkt) punkty.push(punkt[1]);
        else if (/^\s+/.test(nast)) punkty[punkty.length - 1] += ` ${nast.trim()}`;
        else break;
        i++;
      }
      wynik.push({ rodzaj, punkty });
      continue;
    }
    akapit.push(przycieta);
  }
  zamknijAkapit();
  return wynik;
}

/** Nagłówki pliku na danym poziomie (spis rozdziałów), z id takim jak w renderze. */
export function naglowki(md: string, poziom: 1 | 2 | 3 = 2): Naglowek[] {
  return bloki(md)
    .filter((b) => b.rodzaj === "naglowek" && b.poziom === poziom)
    .map((b) => ({ poziom: b.poziom!, tekst: b.tekst!, id: b.id! }));
}

/** Obraz zrzutu; błąd wczytania (404) albo brak pliku → tekst alternatywny (W-82 „Częściowy sukces”). */
function Obraz({ adres, alt }: { adres: string | undefined; alt: string }) {
  const [blad, ustawBlad] = useState(false);
  if (!adres || blad) {
    return h(
      "span",
      {
        "data-zrzut-niedostepny": "",
        className: "my-2 block rounded-lg border-2 border-dashed border-border p-4 text-sm text-muted-foreground",
      },
      alt,
    );
  }
  return h("img", {
    src: adres,
    alt,
    loading: "lazy",
    onError: () => ustawBlad(true),
    className: "my-2 block h-auto max-w-full rounded-lg border-2 border-border",
  });
}

const WZOR_INLINE = /(`[^`]+`)|(\*\*(.+?)\*\*)|(!\[([^\]]*)\]\(([^)\s]+)\))|(\[([^\]]+)\]\(([^)\s]+)\))/g;
const ZEWNETRZNY = /^https?:\/\//i;

/** Składnia w linii: kod, pogrubienie, obraz, odnośnik; reszta jako tekst. */
function wLinii(tekst: string, opcje: OpcjeMarkdown): ReactNode[] {
  const wynik: ReactNode[] = [];
  let ostatni = 0;
  for (const m of tekst.matchAll(WZOR_INLINE)) {
    const poczatek = m.index ?? 0;
    if (poczatek > ostatni) wynik.push(tekst.slice(ostatni, poczatek));
    const k = wynik.length;
    if (m[1]) {
      wynik.push(h("code", { key: k, className: "rounded bg-muted px-1 py-0.5 font-mono text-[0.9em]" }, m[1].slice(1, -1)));
    } else if (m[2]) {
      wynik.push(h("strong", { key: k, className: "font-bold" }, ...wLinii(m[3], opcje)));
    } else if (m[4]) {
      wynik.push(h(Obraz, { key: k, adres: opcje.adresObrazu?.(m[6]), alt: m[5] }));
    } else {
      const etykieta = m[8];
      const cel = m[9];
      const klasa = "font-semibold text-brand-black underline underline-offset-2 hover:text-brand-red";
      if (ZEWNETRZNY.test(cel)) {
        wynik.push(h("a", { key: k, href: cel, target: "_blank", rel: "noopener noreferrer", className: klasa }, etykieta));
      } else if (cel.startsWith("#")) {
        wynik.push(h("a", { key: k, href: cel, className: klasa }, etykieta));
      } else {
        const adres = /^[a-z][a-z0-9+.-]*:/i.test(cel) ? undefined : opcje.adresOdnosnika?.(cel);
        wynik.push(adres ? h("a", { key: k, href: adres, className: klasa }, etykieta) : etykieta);
      }
    }
    ostatni = poczatek + m[0].length;
  }
  if (ostatni < tekst.length) wynik.push(tekst.slice(ostatni));
  return wynik;
}

const KLASY_NAGLOWKA: Record<1 | 2 | 3, string> = {
  1: "text-2xl font-black uppercase tracking-tight",
  2: "scroll-mt-4 pt-2 text-xl font-black uppercase tracking-tight",
  3: "scroll-mt-4 pt-1 text-base font-black uppercase",
};

/** Drzewo elementów React dla pliku Markdown (bez wstawiania surowego HTML do DOM). */
export function renderujMarkdown(md: string, opcje: OpcjeMarkdown = {}): ReactNode {
  let pominieto = !opcje.pominNaglowek1;
  const elementy = bloki(md).flatMap((b, i): ReactNode[] => {
    switch (b.rodzaj) {
      case "naglowek":
        if (!pominieto && b.poziom === 1) {
          pominieto = true;
          return [];
        }
        return [h(`h${b.poziom}`, { key: i, id: b.id, className: KLASY_NAGLOWKA[b.poziom!] }, ...wLinii(b.tekst!, opcje))];
      case "akapit":
        return [h("p", { key: i, className: "leading-relaxed" }, ...wLinii(b.tekst!, opcje))];
      case "ul":
      case "ol":
        return [
          h(
            b.rodzaj,
            { key: i, className: `${b.rodzaj === "ul" ? "list-disc" : "list-decimal"} space-y-1 pl-6 leading-relaxed` },
            ...b.punkty!.map((p, j) => h("li", { key: j }, ...wLinii(p, opcje))),
          ),
        ];
      case "tabela": {
        const [glowa, ...wiersze] = b.wiersze!;
        return [
          h(
            "div",
            { key: i, className: "max-w-full overflow-x-auto" },
            h(
              "table",
              { className: "w-full border-collapse text-left text-sm" },
              h(
                "thead",
                null,
                h(
                  "tr",
                  null,
                  ...glowa.map((k, j) =>
                    h("th", { key: j, className: "border-b-2 border-border px-2 py-1.5 font-bold" }, ...wLinii(k, opcje)),
                  ),
                ),
              ),
              h(
                "tbody",
                null,
                ...wiersze.map((w, j) =>
                  h(
                    "tr",
                    { key: j },
                    ...w.map((k, l) => h("td", { key: l, className: "border-b border-border px-2 py-1.5 align-top" }, ...wLinii(k, opcje))),
                  ),
                ),
              ),
            ),
          ),
        ];
      }
    }
  });
  return h(Fragment, null, ...elementy);
}

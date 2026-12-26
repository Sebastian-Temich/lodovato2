// #274: wybór bazy (produkcyjna z kodu albo VITE_SUPABASE_*) i podpięcie wyboru w client.ts.
import { afterEach, describe, expect, it, vi } from "vitest";
import { BAZA_PRODUKCYJNA, wybierzBaze } from "./bazaProdukcyjna";

const ENV = { url: "http://127.0.0.1:55521", klucz: "klucz-z-env" };
const Z_ENV = { ...ENV };

const PRODUKCJA = { ...BAZA_PRODUKCYJNA, klucz: "klucz-testowy", domenyWlasne: [] };
const Z_KODU = { url: "https://kkbwwpmlfpbfcozshria.supabase.co", klucz: "klucz-testowy" };

const HOSTY_LOVABLE = [
  "aplikacja.lovable.app",
  "id-preview--0a1b2c3d.lovable.app",
  "lovable.app",
  "0a1b2c3d.lovableproject.com",
  "lovableproject.com",
];

describe("wybierzBaze", () => {
  it.each(HOSTY_LOVABLE)("niepusty klucz, host %s: baza produkcyjna z kodu", (host) => {
    expect(wybierzBaze(host, ENV, PRODUKCJA)).toEqual(Z_KODU);
  });

  it.each(["localhost", "127.0.0.1", ""])("niepusty klucz, host „%s”: wartości VITE_", (host) => {
    expect(wybierzBaze(host, ENV, PRODUKCJA)).toEqual(Z_ENV);
  });

  it.each(["lovable.app.zly.pl", "zlylovable.app", "lovableproject.com.zly.pl", "zlylovableproject.com"])(
    "niepusty klucz, obcy host %s: wartości VITE_",
    (host) => {
      expect(wybierzBaze(host, ENV, PRODUKCJA)).toEqual(Z_ENV);
    },
  );

  it.each([...HOSTY_LOVABLE, "localhost", "127.0.0.1", "panel.example.com"])(
    "pusty klucz, host %s: wartości VITE_",
    (host) => {
      const bezKlucza = { ...PRODUKCJA, klucz: "", domenyWlasne: ["panel.example.com"] };
      expect(wybierzBaze(host, ENV, bezKlucza)).toEqual(Z_ENV);
    },
  );

  it("domena własna z listy dostaje bazę produkcyjną, a spoza listy i jej subdomena wartości VITE_", () => {
    const zDomena = { ...PRODUKCJA, domenyWlasne: ["panel.example.com"] };
    expect(wybierzBaze("panel.example.com", ENV, zDomena)).toEqual(Z_KODU);
    expect(wybierzBaze("inny.example.com", ENV, zDomena)).toEqual(Z_ENV);
    expect(wybierzBaze("x.panel.example.com", ENV, zDomena)).toEqual(Z_ENV);
  });
});

describe("client.ts", () => {
  afterEach(() => {
    vi.doUnmock("@supabase/supabase-js");
    vi.doUnmock("./previewAuthStorage");
    vi.doUnmock("./bazaProdukcyjna");
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  // Lovable może wygenerować client.ts od nowa i zgubić wybór bazy: wtedy ten test jest czerwony.
  it("tworzy klienta z wyniku wybierzBaze, z brokeredPreviewStorage i opcjami auth bez zmian", async () => {
    const klient = {};
    const magazyn = {};
    const createClient = vi.fn(() => klient);
    const wybor = vi.fn(() => ({ url: "https://wybor.example.com", klucz: "klucz-z-wyboru" }));
    vi.resetModules();
    vi.stubEnv("VITE_SUPABASE_URL", ENV.url);
    vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", ENV.klucz);
    vi.doMock("@supabase/supabase-js", () => ({ createClient }));
    vi.doMock("./previewAuthStorage", () => ({ brokeredPreviewStorage: () => magazyn }));
    vi.doMock("./bazaProdukcyjna", () => ({ wybierzBaze: wybor }));

    const { supabase } = await import("./client");

    expect(wybor).toHaveBeenCalledWith(window.location.hostname, ENV);
    expect(createClient).toHaveBeenCalledTimes(1);
    expect(createClient).toHaveBeenCalledWith("https://wybor.example.com", "klucz-z-wyboru", {
      auth: { storage: magazyn, persistSession: true, autoRefreshToken: true },
    });
    expect(supabase).toBe(klient);
  });
});

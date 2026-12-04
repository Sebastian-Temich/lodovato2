import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

// Smoke M1 (issue #7): lokalny Supabase z CI odpowiada (Auth, REST, edge functions).
// Testy uprawnień (RLS, RPC, edge functions) dodaje M2 (T3, T4).
const SUPABASE_URL = process.env.SUPABASE_URL ?? "";
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY ?? "";

function sprawdzLokalnyAdres(adres: string): URL {
  const url = new URL(adres);
  if (!["127.0.0.1", "localhost"].includes(url.hostname)) {
    throw new Error(`SUPABASE_URL musi wskazywać lokalny Supabase (ADR-002), a jest: ${url.hostname}`);
  }
  return url;
}

describe("lokalny Supabase: smoke", () => {
  it("zmienne SUPABASE_URL i SUPABASE_ANON_KEY wskazują lokalne API", () => {
    expect(SUPABASE_URL, "brak SUPABASE_URL (supabase status)").not.toBe("");
    expect(SUPABASE_ANON_KEY, "brak SUPABASE_ANON_KEY (supabase status)").not.toBe("");
    expect(() => sprawdzLokalnyAdres(SUPABASE_URL)).not.toThrow();
  });

  it("Auth odpowiada 200 na /auth/v1/health", async () => {
    const odp = await fetch(`${SUPABASE_URL}/auth/v1/health`, {
      headers: { apikey: SUPABASE_ANON_KEY },
    });
    expect(odp.status).toBe(200);
  });

  it("REST: zapytanie kluczem anon do public.user_roles kończy się bez błędu", async () => {
    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: false },
    });
    const { error } = await supabase.from("user_roles").select("user_id").limit(1);
    expect(error).toBeNull();
  });

  it("edge function admin-users jest serwowana (OPTIONS zwraca 200 z nagłówkiem CORS)", async () => {
    const odp = await fetch(`${SUPABASE_URL}/functions/v1/admin-users`, {
      method: "OPTIONS",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      },
    });
    expect(odp.status).toBe(200);
    expect(odp.headers.get("access-control-allow-origin")).toBe("*");
  });
});

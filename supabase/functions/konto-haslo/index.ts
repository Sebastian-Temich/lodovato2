import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { zmienHaslo, type StanHasla } from "./zmiana.ts";

// Edge function konto-haslo (issue #262, T77; ADR-043 pkt 5): POST { noweHaslo, obecneHaslo? } z tokenem
// użytkownika. Zasady i kolejność kroków: zmiana.ts.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const BEZ_SESJI = { persistSession: false, autoRefreshToken: false };

function odpowiedz(status: number, tresc: Record<string, unknown>): Response {
  return new Response(JSON.stringify(tresc), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return odpowiedz(401, { error: "Brak autoryzacji" });

    const url = Deno.env.get("SUPABASE_URL")!;
    const kluczPubliczny = (Deno.env.get("SUPABASE_ANON_KEY") || Deno.env.get("SUPABASE_PUBLISHABLE_KEY"))!;
    const klientUzytkownika = createClient(url, kluczPubliczny, {
      auth: BEZ_SESJI,
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: bladTokenu } = await klientUzytkownika.auth.getUser();
    if (bladTokenu || !user?.email) return odpowiedz(401, { error: "Nieprawidłowy token" });
    const email = user.email;

    const { data: stan, error: bladStanu } = await klientUzytkownika.rpc("stan_mojego_hasla").single();
    if (bladStanu || !stan) throw new Error(`stan_mojego_hasla ${bladStanu?.code ?? "-"}`);

    // Treść błędu składni JSON cytuje żądanie z hasłem: nie trafia do logu ani odpowiedzi.
    const dane: unknown = await req.json().catch(() => null);

    const serwis = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: BEZ_SESJI });
    const { status, tresc } = await zmienHaslo(
      serwis,
      {
        userId: user.id,
        stan: stan as StanHasla,
        probaLogowania: async (password) => {
          const proba = createClient(url, kluczPubliczny, { auth: BEZ_SESJI });
          const { error } = await proba.auth.signInWithPassword({ email, password });
          // Tylko sesja próbna: domyślny zakres wylogowałby wszystkie urządzenia konta.
          if (!error) await proba.auth.signOut({ scope: "local" });
          return { error };
        },
      },
      dane,
    );
    return odpowiedz(status, tresc);
  } catch (blad) {
    console.error("konto-haslo: błąd", blad instanceof Error ? blad.message : "?");
    return odpowiedz(500, { error: "Błąd serwera" });
  }
});

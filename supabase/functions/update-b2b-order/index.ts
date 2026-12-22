import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { BladZamianyPozycji, zamienPozycjeZamowienia, type PozycjaZamowienia } from "./zamiana-pozycji.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing authorization" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Verify the user
    const supabaseUser = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );
    const { data: { user }, error: userErr } = await supabaseUser.auth.getUser();
    if (userErr || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Klucz service_role omija blokadę w bazie, więc funkcja sama odmawia wołającemu z hasłem tymczasowym
    // albo starym tokenem (N18, W-93 R11, K7; ADR-043 pkt 2). Bez jednoznacznego `false`: odmowa.
    const { data: sesjaZablokowana, error: blokadaErr } = await supabaseUser.rpc("czy_sesja_zablokowana");
    if (blokadaErr) throw new Error(`czy_sesja_zablokowana: ${blokadaErr.code}`);
    if (sesjaZablokowana !== false) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check admin role
    const { data: isAdmin } = await supabaseAdmin.rpc("is_admin_or_ceo", { _user_id: user.id });
    if (!isAdmin) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { orderId, items } = await req.json();
    if (!orderId || !Array.isArray(items)) {
      return new Response(JSON.stringify({ error: "Invalid input" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // N7 (T19, W-40, B-615; ADR-022 pkt 3, ADR-024 pkt 5): pozycje i rezerwacje w jednej operacji bazy,
    // wołanej klientem z tokenem użytkownika; na starej bazie (PGRST202) zapis jak dziś kluczem
    // service_role z kontrolą błędu każdego kroku. Dane żądania tylko jako parametry.
    await zamienPozycjeZamowienia(supabaseUser, supabaseAdmin, orderId, items as PozycjaZamowienia[]);

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    // N13 (issue #150, W-77 grupa 5): klient dostaje ogólny komunikat bez treści błędu bazy (nazwy
    // ograniczeń, kluczy, wartości); kod i komunikat bazy tylko w logu funkcji, bez danych żądania.
    const kod = err instanceof BladZamianyPozycji ? err.kod : undefined;
    console.error("update-b2b-order: błąd zapisu", kod ?? "-", (err as Error).message);
    return new Response(JSON.stringify({ error: "Nie udało się zapisać zmian zamówienia" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.95.3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin = createClient(url, key);
    const newPwd = "Qa2026Test!";

    const targets = [
      "super_admin@lodowato.pl",
      "kierowca@lodowato.pl", // logistics
      "klient@lodowato.pl",   // b2b client
      "kierowca-qa@lodowato.pl", // driver QA
    ];

    const { data: list } = await admin.auth.admin.listUsers();
    const results: Record<string, string> = {};
    for (const email of targets) {
      const u = list?.users?.find((x) => x.email === email);
      if (!u) { results[email] = "not_found"; continue; }
      const { error } = await admin.auth.admin.updateUserById(u.id, { password: newPwd });
      results[email] = error ? `err:${error.message}` : "ok";
    }
    return new Response(JSON.stringify({ ok: true, password: newPwd, results }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: String(e) }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});

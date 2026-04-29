import { createClient } from "https://esm.sh/@supabase/supabase-js@2.95.3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const PASSWORD = "Lodowato123!";

// Stan końcowy: 6 kont, jeden per rola
const KEEP = [
  { email: "admin@lodowato.pl",     name: "Admin",      role: "ceo" },
  { email: "produkcja@lodowato.pl", name: "Produkcja",  role: "production_manager" },
  { email: "magazyn@lodowato.pl",   name: "Magazyn",    role: "warehouse" },
  { email: "kierowca@lodowato.pl",  name: "Logistyk",   role: "logistics" },
  { email: "pos@lodowato.pl",       name: "POS",        role: "pos_leader" },
  { email: "klient@lodowato.pl",    name: "Klient B2B", role: "b2b_client" },
];

// Konta do bezwzględnego usunięcia
const DELETE = [
  "super_admin@lodowato.pl",
  "kierowca-qa@lodowato.pl",
  "temich.sebastian@gmail.com",
  "tomek@lodowato.pl",
  "admin1@lodowato.pl",
];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin = createClient(url, key);

    const log: any[] = [];

    // 1. Pobierz wszystkich auth users
    const { data: list } = await admin.auth.admin.listUsers({ perPage: 1000 });
    const allUsers = list?.users ?? [];

    // 2. Usuń konta z DELETE listy
    for (const email of DELETE) {
      const u = allUsers.find((x) => x.email === email);
      if (!u) { log.push({ email, action: "delete", status: "not_found" }); continue; }
      // wyzeruj referencje przed usunięciem
      await admin.from("user_roles").delete().eq("user_id", u.id);
      await admin.from("profiles").delete().eq("user_id", u.id);
      const { error } = await admin.auth.admin.deleteUser(u.id);
      log.push({ email, action: "delete", status: error ? `err:${error.message}` : "ok" });
    }

    // 3. Dla każdego KEEP: utwórz lub zaktualizuj
    for (const target of KEEP) {
      const refreshed = await admin.auth.admin.listUsers({ perPage: 1000 });
      const existing = refreshed.data?.users?.find((x) => x.email === target.email);

      let userId: string;
      if (existing) {
        const { error } = await admin.auth.admin.updateUserById(existing.id, {
          password: PASSWORD,
          email_confirm: true,
          user_metadata: { name: target.name },
        });
        if (error) { log.push({ email: target.email, action: "update", status: `err:${error.message}` }); continue; }
        userId = existing.id;
        log.push({ email: target.email, action: "update", status: "ok" });
      } else {
        const { data, error } = await admin.auth.admin.createUser({
          email: target.email,
          password: PASSWORD,
          email_confirm: true,
          user_metadata: { name: target.name },
        });
        if (error || !data.user) { log.push({ email: target.email, action: "create", status: `err:${error?.message}` }); continue; }
        userId = data.user.id;
        log.push({ email: target.email, action: "create", status: "ok" });
      }

      // Profile
      await admin.from("profiles").upsert(
        { user_id: userId, email: target.email, name: target.name },
        { onConflict: "user_id" }
      );

      // Role: usuń stare i wstaw jedną właściwą
      await admin.from("user_roles").delete().eq("user_id", userId);
      await admin.from("user_roles").insert({ user_id: userId, role: target.role });
    }

    return new Response(JSON.stringify({ ok: true, password: PASSWORD, log }, null, 2), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: String(e) }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

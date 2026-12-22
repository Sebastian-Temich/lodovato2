import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { resetujHaslo, zalozKonto } from "./konta.ts";

// Role do nadania (N17, W-89 R1, R5; ADR-041 pkt 6): bez ceo, które zatrzymuje też straż bazy
// private.straz_roli_bez_prezesa. Rola spoza listy: 400 „Nieprawidłowa rola”.
const VALID_ROLES = ["admin", "production_manager", "warehouse", "driver", "pos_leader", "b2b_client", "logistics"];

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

    // Treść błędu składni JSON cytuje żądanie, w którym może być hasło: nie trafia do logu ani odpowiedzi.
    const body = await req.json().catch(() => null);
    const { action, ...params } = body ?? {};

    // All actions require auth
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Brak autoryzacji" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") || Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
    const supabaseClient = createClient(supabaseUrl, anonKey!, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user: callingUser }, error: authError } = await supabaseClient.auth.getUser();

    if (authError || !callingUser) {
      return new Response(JSON.stringify({ error: "Nieprawidłowy token" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Klucz service_role omija blokadę w bazie, więc funkcja sama odmawia wołającemu z hasłem tymczasowym
    // albo starym tokenem (N18, W-93 R11, K7; ADR-043 pkt 2). Bez jednoznacznego `false`: odmowa.
    const { data: sesjaZablokowana, error: blokadaError } = await supabaseClient.rpc("czy_sesja_zablokowana");
    if (blokadaError) throw new Error("Błąd sprawdzenia sesji");
    if (sesjaZablokowana !== false) {
      return new Response(JSON.stringify({ error: "Brak uprawnień administratora" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check admin role (N17, ADR-041: jedna rola zarządcza admin)
    const { data: roleData } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", callingUser.id)
      .eq("role", "admin");

    if (!roleData || roleData.length === 0) {
      return new Response(JSON.stringify({ error: "Brak uprawnień administratora" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    switch (action) {
      case "list_users": {
        const { data: profiles, error: profilesError } = await supabaseAdmin
          .from("profiles")
          .select("user_id, name, email, created_at");

        if (profilesError) throw new Error(profilesError.message);

        const { data: roles, error: rolesError } = await supabaseAdmin
          .from("user_roles")
          .select("user_id, role");

        if (rolesError) throw new Error(rolesError.message);

        const roleMap = new Map<string, string>();
        for (const r of roles || []) {
          roleMap.set(r.user_id, r.role);
        }

        const users = (profiles || []).map((p) => ({
          email: p.email,
          name: p.name,
          role: roleMap.get(p.user_id) ?? null,
          userId: p.user_id,
          createdAt: p.created_at,
        }));

        return new Response(JSON.stringify({ users }), {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "create_user": {
        const { status, tresc } = await zalozKonto(supabaseAdmin, params, VALID_ROLES, callingUser.id);
        return new Response(JSON.stringify(tresc), {
          status,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "delete_user": {
        const { userId } = params;

        if (!userId) {
          return new Response(JSON.stringify({ error: "Brak ID użytkownika" }), {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        if (userId === callingUser.id) {
          return new Response(JSON.stringify({ error: "Nie możesz usunąć swojego konta" }), {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(userId);
        if (deleteError) throw new Error(deleteError.message);

        return new Response(JSON.stringify({ success: true }), {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "reset_password": {
        const { status, tresc } = await resetujHaslo(supabaseAdmin, params);
        return new Response(JSON.stringify(tresc), {
          status,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "update_role": {
        const { userId, newRole } = params;

        if (!userId || !newRole) {
          return new Response(JSON.stringify({ error: "Brak wymaganych danych (userId, newRole)" }), {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        if (!VALID_ROLES.includes(newRole)) {
          return new Response(JSON.stringify({ error: "Nieprawidłowa rola" }), {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        // Prevent demoting the last admin (N17, W-89 R6: liczy się tylko rola admin)
        const { data: currentRoleData } = await supabaseAdmin
          .from("user_roles")
          .select("role")
          .eq("user_id", userId)
          .maybeSingle();

        if (currentRoleData && currentRoleData.role === "admin") {
          const { count } = await supabaseAdmin
            .from("user_roles")
            .select("id", { count: "exact", head: true })
            .eq("role", "admin");

          if ((count ?? 0) <= 1 && newRole !== "admin") {
            return new Response(JSON.stringify({ error: "Nie można usunąć ostatniego administratora" }), {
              status: 400,
              headers: { ...corsHeaders, "Content-Type": "application/json" },
            });
          }
        }

        // Upsert (works whether or not the user already has a role)
        if (currentRoleData) {
          const { error: updateRoleError } = await supabaseAdmin
            .from("user_roles")
            .update({ role: newRole, assigned_by: callingUser.id })
            .eq("user_id", userId);
          if (updateRoleError) throw new Error(updateRoleError.message);
        } else {
          const { error: insertRoleError } = await supabaseAdmin
            .from("user_roles")
            .insert({ user_id: userId, role: newRole, assigned_by: callingUser.id });
          if (insertRoleError) throw new Error(insertRoleError.message);
        }

        return new Response(JSON.stringify({ success: true }), {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      default:
        return new Response(JSON.stringify({ error: "Nieznana akcja" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
    }
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Nieznany błąd";
    console.error("Admin users error:", errorMessage);
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

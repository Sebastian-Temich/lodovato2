import { createClient } from "https://esm.sh/@supabase/supabase-js@2.95.3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin = createClient(supabaseUrl, serviceKey);

    const email = "kierowca-qa@lodowato.pl";
    const password = "QaDriver2026!";
    const name = "Kierowca QA";

    // Try to find existing user
    const { data: existing } = await admin.auth.admin.listUsers();
    let userId = existing?.users?.find((u) => u.email === email)?.id;

    if (!userId) {
      const { data: created, error: createErr } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { name },
      });
      if (createErr) throw createErr;
      userId = created.user!.id;
    }

    // Ensure profile exists
    await admin.from("profiles").upsert(
      { user_id: userId, name, email },
      { onConflict: "user_id" }
    );

    // Ensure driver role
    const { data: existingRole } = await admin
      .from("user_roles")
      .select("id")
      .eq("user_id", userId)
      .eq("role", "driver")
      .maybeSingle();
    if (!existingRole) {
      await admin.from("user_roles").insert({ user_id: userId, role: "driver" });
    }

    // Ensure truck location for the driver
    const { data: existingTruck } = await admin
      .from("pos_locations")
      .select("id")
      .eq("type", "truck")
      .eq("leader_id", userId)
      .maybeSingle();

    let truckId = existingTruck?.id;
    if (!truckId) {
      const { data: truck, error: truckErr } = await admin
        .from("pos_locations")
        .insert({
          name: "QA Truck Driver",
          address: "Mobilny",
          type: "truck",
          leader_id: userId,
        })
        .select("id")
        .single();
      if (truckErr) throw truckErr;
      truckId = truck.id;
    }

    return new Response(
      JSON.stringify({ ok: true, user_id: userId, email, password, truck_id: truckId }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: String(e) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

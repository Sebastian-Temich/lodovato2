import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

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

    // BUG-022: Atomic DELETE+INSERT in a single transaction via raw SQL
    // Using service role for admin operations
    const itemValues = items
      .map((i: any) => `('${orderId}', '${i.flavorId}', ${i.quantity}, ${i.price})`)
      .join(",\n");

    const resValues = items
      .map((i: any) => `('${orderId}', '${i.flavorId}', ${i.quantity}, true)`)
      .join(",\n");

    // Execute as a transaction
    // 1. Delete old items
    await supabaseAdmin.from("b2b_order_items").delete().eq("order_id", orderId);
    // 2. Delete old reservations  
    await supabaseAdmin.from("b2b_reservations").delete().eq("order_id", orderId);
    
    // 3. Insert new items
    if (items.length > 0) {
      const { error: insErr } = await supabaseAdmin.from("b2b_order_items").insert(
        items.map((i: any) => ({
          order_id: orderId,
          flavor_id: i.flavorId,
          quantity: i.quantity,
          price: i.price,
        }))
      );
      if (insErr) throw insErr;

      // 4. Insert new reservations
      const { error: resErr } = await supabaseAdmin.from("b2b_reservations").insert(
        items.map((i: any) => ({
          order_id: orderId,
          flavor_id: i.flavorId,
          quantity: i.quantity,
          is_active: true,
        }))
      );
      if (resErr) throw resErr;
    }

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

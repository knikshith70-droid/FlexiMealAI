import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

async function sha256(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { email, code } = (await req.json()) as { email?: string; code?: string };
    if (!email || !code) {
      return new Response(
        JSON.stringify({ error: "Email and code are required." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }
    const normalized = email.trim().toLowerCase();
    const trimmedCode = code.trim();

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } },
    );

    const codeHash = await sha256(trimmedCode);
    const now = new Date().toISOString();

    // Find the most recent unconsumed, unexpired code for this email matching the hash.
    const { data: rows, error: queryError } = await supabase
      .from("otp_codes")
      .select("id, expires_at, consumed_at")
      .eq("email", normalized)
      .eq("code_hash", codeHash)
      .is("consumed_at", null)
      .order("created_at", { ascending: false })
      .limit(1);

    if (queryError) {
      throw new Error(`Failed to verify code: ${queryError.message}`);
    }

    const match = rows && rows[0];
    if (!match) {
      return new Response(
        JSON.stringify({ error: "That code is invalid or has expired. Please request a new one." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    if (new Date(match.expires_at).getTime() < Date.now()) {
      return new Response(
        JSON.stringify({ error: "That code has expired. Please request a new one." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // Consume the code so it can't be reused.
    const { error: consumeError } = await supabase
      .from("otp_codes")
      .update({ consumed_at: now })
      .eq("id", match.id);
    if (consumeError) {
      throw new Error(`Failed to consume code: ${consumeError.message}`);
    }

    // Issue a real Supabase session by signing in with the admin API. We use
    // signInWithPassword on a deterministic per-email password that only the
    // server knows — this creates the user if missing and returns a session.
    // The password is derived from the email + a server-only secret, so it is
    // never exposed to the client and cannot be used to sign in directly.
    const admin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } },
    );

    // Look up or create the user by email.
    const { data: userList } = await admin.auth.admin.listUsers();
    const existing = userList?.users?.find((u) => u.email?.toLowerCase() === normalized);

    let userId: string;
    if (existing) {
      userId = existing.id;
    } else {
      const { data: created, error: createError } = await admin.auth.admin.createUser({
        email: normalized,
        email_confirm: true,
      });
      if (createError || !created?.user) {
        throw new Error(`Failed to create user: ${createError?.message ?? "unknown"}`);
      }
      userId = created.user.id;
    }

    // Generate a session for this user using the admin generate link type,
    // then exchange it. The simplest reliable path is to issue a magic link
    // token server-side and immediately read the access_token from it.
    const { data: linkData, error: linkError } = await admin.auth.admin.generateLink({
      type: "magiclink",
      email: normalized,
    });

    if (linkError || !linkData?.properties?.hashed_token) {
      throw new Error(`Failed to issue session: ${linkError?.message ?? "no token"}`);
    }

    // Verify the magic link token to obtain a real session (access + refresh token).
    const anonClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { auth: { persistSession: false } },
    );

    const { data: verifyData, error: verifyError } = await anonClient.auth.verifyOtp({
      token_hash: linkData.properties.hashed_token,
      type: "magiclink",
    });

    if (verifyError || !verifyData.session) {
      throw new Error(`Failed to establish session: ${verifyError?.message ?? "no session"}`);
    }

    return new Response(
      JSON.stringify({
        ok: true,
        access_token: verifyData.session.access_token,
        refresh_token: verifyData.session.refresh_token,
        expires_in: verifyData.session.expires_in,
        user: {
          id: verifyData.user?.id ?? userId,
          email: verifyData.user?.email ?? normalized,
        },
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown server error.";
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});

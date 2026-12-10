
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

function jsonResponse(
  body: Record<string, unknown>,
  status = 200,
) {
  return new Response(JSON.stringify(body), {
    status,
    headers: corsHeaders,
  });
}

// Read the default key from the new Supabase key format.
// Supports legacy keys as a fallback.
function getDefaultKey(
  pluralName: string,
  singularName: string,
  legacyName: string,
): string | null {
  const pluralValue = Deno.env.get(pluralName);

  if (pluralValue) {
    try {
      const parsed = JSON.parse(pluralValue);
      if (typeof parsed.default === "string") {
        return parsed.default;
      }
    } catch {
      // Ignore JSON parsing failure and try fallback variables.
      return null;
    }
  }

  return (
    Deno.env.get(singularName) ??
    Deno.env.get(legacyName) ??
    null
  );
}

async function sha256(value: string): Promise<string> {
  const encoded = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", encoded);

  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

Deno.serve(async (req: Request) => {
  // Handle browser preflight.
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse(
      { error: "Method not allowed" },
      405,
    );
  }

  // Require an authenticated user's JWT.
  const authHeader = req.headers.get("Authorization");
  const tokenMatch = authHeader?.match(/^Bearer\s+(.+)$/i);

  if (!tokenMatch) {
    return jsonResponse(
      { error: "Authentication required" },
      401,
    );
  }

  let body: { invitationCode?: unknown };

  try {
    body = await req.json();
  } catch {
    return jsonResponse(
      { error: "Invalid request body" },
      400,
    );
  }

  if (typeof body.invitationCode !== "string") {
    return jsonResponse(
      { error: "Invitation code is required" },
      400,
    );
  }

  const invitationCode = body.invitationCode.trim();

  if (invitationCode.length < 16 || invitationCode.length > 128) {
    return jsonResponse(
      { error: "Invalid invitation code" },
      400,
    );
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");

  const publishableKey = getDefaultKey(
    "SUPABASE_PUBLISHABLE_KEYS",
    "SUPABASE_PUBLISHABLE_KEY",
    "SUPABASE_ANON_KEY",
  );

  const secretKey = getDefaultKey(
    "SUPABASE_SECRET_KEYS",
    "SUPABASE_SECRET_KEY",
    "SUPABASE_SERVICE_ROLE_KEY",
  );

  if (!supabaseUrl || !publishableKey || !secretKey) {
    console.error("Required Supabase environment variables are missing.");

    return jsonResponse(
      { error: "Server configuration error" },
      500,
    );
  }

  try {
    // 1. Verify the real user through Supabase Auth.
    const authClient = createClient(
      supabaseUrl,
      publishableKey,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      },
    );

    const { data: userData, error: authError } =
      await authClient.auth.getUser(tokenMatch[1]);

    if (authError || !userData.user) {
      return jsonResponse(
        { error: "Invalid or expired session" },
        401,
      );
    }

    // Never accept user_id from the browser.
    const userId = userData.user.id;

    // 2. Hash the invitation code.
    const codeHash = await sha256(invitationCode);

    // 3. Create a privileged client for the RPC call.
    const adminClient = createClient(
      supabaseUrl,
      secretKey,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      },
    );

    // 4. Atomically redeem the invitation.
    const { error: redeemError } = await adminClient.rpc(
      "redeem_moderator_invite",
      {
        p_code_hash: codeHash,
        p_user_id: userId,
      },
    );

    if (redeemError) {
      if (redeemError.code === "P0001") {
        return jsonResponse(
          {
            error:
              "Invitation is invalid, expired, already used, or this account is already a moderator.",
          },
          400,
        );
      }

      console.error(
        "Invitation redemption database error:",
        redeemError.code,
      );

      return jsonResponse(
        { error: "Could not activate moderator account" },
        500,
      );
    }

    // 5. Return success.
    return jsonResponse({
      ok: true,
      role: "moderator",
    });
  } catch {
    console.error("Unexpected invitation redemption error.");

    return jsonResponse(
      { error: "Internal server error" },
      500,
    );
  }
});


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

function getDefaultKey(
  pluralName: string,
  singularName: string,
  legacyName: string,
): string | null {
  const raw = Deno.env.get(pluralName);

  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (typeof parsed.default === "string") {
        return parsed.default;
      }
    } catch {
      // Try legacy variables below.
    }
  }

  return (
    Deno.env.get(singularName) ??
    Deno.env.get(legacyName) ??
    null
  );
}

function generateInviteCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));

  const randomPart = Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");

  return `BESAFE-${randomPart}`;
}

async function sha256(value: string): Promise<string> {
  const encoded = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", encoded);

  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const authorization = req.headers.get("Authorization");
  const tokenMatch = authorization?.match(/^Bearer\s+(.+)$/i);

  if (!tokenMatch) {
    return jsonResponse({ error: "Authentication required" }, 401);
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
    console.error("Missing Supabase environment variables.");
    return jsonResponse({ error: "Server configuration error" }, 500);
  }

  try {
    // 1. Verify the authenticated user.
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
      return jsonResponse({ error: "Invalid session" }, 401);
    }

    const userId = userData.user.id;

    // 2. Create a privileged database client.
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

    // 3. Only an existing admin can generate invitations.
    const { data: moderator, error: moderatorError } =
      await adminClient
        .from("moderators")
        .select("role")
        .eq("user_id", userId)
        .maybeSingle();

    if (moderatorError) {
      console.error("Could not check administrator membership.");
      return jsonResponse({ error: "Authorization check failed" }, 500);
    }

    if (!moderator || moderator.role !== "admin") {
      return jsonResponse(
        { error: "Administrator access required" },
        403,
      );
    }

    // 4. Generate a random one-time invitation.
    const invitationCode = generateInviteCode();
    const codeHash = await sha256(invitationCode);

    const expiresAt = new Date(
      Date.now() + 24 * 60 * 60 * 1000,
    ).toISOString();

    // 5. Store only the hash.
    const { error: insertError } = await adminClient
      .from("moderator_invites")
      .insert({
        code_hash: codeHash,
        created_by: userId,
        expires_at: expiresAt,
      });

    if (insertError) {
      console.error(
        "Could not create invitation:",
        insertError.code,
      );

      return jsonResponse(
        { error: "Could not create invitation" },
        500,
      );
    }

    // 6. Return the original code only once.
    return jsonResponse({
      ok: true,
      invitationCode,
      expiresAt,
      expiresInHours: 24,
    });
  } catch {
    console.error("Unexpected invitation generation error.");

    return jsonResponse(
      { error: "Internal server error" },
      500,
    );
  }
});

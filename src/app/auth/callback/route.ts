import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";

type Role = "student" | "club_admin" | "sponsor" | "super_admin";

const VALID_ROLES: Role[] = ["student", "club_admin", "sponsor", "super_admin"];
// Roles that users may self-select during Google OAuth (super_admin is always manual)
const OAUTH_SELECTABLE_ROLES: Role[] = ["student", "club_admin", "sponsor"];

/** Build a redirect response and clear the pending OAuth role cookie. */
function makeRedirect(origin: string, path: string): NextResponse {
  const res = NextResponse.redirect(`${origin}${path}`);
  res.cookies.set("pending_oauth_role", "", { maxAge: 0, path: "/" });
  return res;
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  if (!code) return NextResponse.redirect(`${origin}/`);

  const supabase = await createClient();

  // Exchange PKCE code for session
  const { error: sessionError } = await supabase.auth.exchangeCodeForSession(code);
  if (sessionError) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(sessionError.message)}`
    );
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(`${origin}/`);

  const meta = user.user_metadata ?? {};

  // ── Determine role ──────────────────────────────────────────────────────────
  // Priority 1: role stored in user_metadata (set during email/password signup)
  // Priority 2: pending_oauth_role cookie (set by signup page before Google OAuth)
  // Priority 3: default to "student"
  const cookieStore = await cookies();
  const pendingOAuthRole = cookieStore.get("pending_oauth_role")?.value ?? "";

  const role: Role =
    VALID_ROLES.includes(meta.role as Role)
      ? (meta.role as Role)
      : OAUTH_SELECTABLE_ROLES.includes(pendingOAuthRole as Role)
      ? (pendingOAuthRole as Role)
      : "student";

  // ── Fetch existing profile ──────────────────────────────────────────────────
  const { data: existing } = await supabase
    .from("profiles")
    .select("id, role, first_name")
    .eq("id", user.id)
    .single();

  // ── Create or update profile ────────────────────────────────────────────────
  if (!existing) {
    // New user: create profile from auth metadata
    const { error: insertError } = await supabase.from("profiles").insert({
      id:         user.id,
      first_name: meta.first_name ?? meta.name?.split(" ")[0] ?? "",
      last_name:  meta.last_name  ?? meta.name?.split(" ").slice(1).join(" ") ?? "",
      email:      user.email ?? null,
      role,
    });
    if (insertError) {
      // DB constraint failure (e.g. role value not allowed) — send to login with error
      return NextResponse.redirect(
        `${origin}/login?error=${encodeURIComponent(
          "Profile creation failed: " + insertError.message +
          ". Run the DB migration to add all role values."
        )}`
      );
    }
  } else if (meta.role && VALID_ROLES.includes(meta.role as Role) && existing.role !== meta.role) {
    // Role explicitly set during email signup and differs from stored role → update
    await supabase.from("profiles").update({ role }).eq("id", user.id);
  }

  // ── Redirect based on role ──────────────────────────────────────────────────
  if (role === "super_admin") {
    return makeRedirect(origin, "/admin");
  }

  if (role === "club_admin") {
    const { data: club } = await supabase
      .from("clubs")
      .select("id")
      .eq("creator_id", user.id)
      .is("deleted_at", null)
      .maybeSingle();
    return makeRedirect(origin, club ? "/dashboard" : "/dashboard/info");
  }

  if (role === "sponsor") {
    return makeRedirect(origin, "/sponsor");
  }

  // ── Student: check profile completeness ────────────────────────────────────
  // For existing users, use their stored first_name.
  // For new Google users (existing was null), use meta.name as the authoritative source
  // because that's exactly what we just inserted.
  const firstName =
    existing?.first_name ??          // returning user
    meta.first_name ??               // email-signup metadata
    meta.name?.split(" ")[0] ??      // Google OAuth full_name
    "";

  if (!firstName) {
    return makeRedirect(origin, "/profile/setup");
  }
  return makeRedirect(origin, "/student");
}

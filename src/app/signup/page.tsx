"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ThemeToggle from "@/components/theme-toggle";
import { createClient } from "@/lib/supabase/client";
import { GraduationCap, Building2, Gem, type LucideIcon } from "lucide-react";

type Role = "student" | "club_admin" | "sponsor";

const ROLE_OPTIONS: { value: Role; label: string; desc: string; Icon: LucideIcon }[] = [
  { value: "student",    label: "Student",    desc: "Browse clubs, register for events",   Icon: GraduationCap },
  { value: "club_admin", label: "Club Admin", desc: "Create and manage a club",            Icon: Building2 },
  { value: "sponsor",    label: "Sponsor",    desc: "Support clubs, showcase your brand",  Icon: Gem },
];

const PANEL_ROLES = [
  { Icon: GraduationCap, title: "Students",    desc: "Join clubs, attend events, meet peers" },
  { Icon: Building2,     title: "Club Admins", desc: "Manage your club, post resources & events" },
  { Icon: Gem,           title: "Sponsors",    desc: "Support clubs and grow your brand" },
];

export default function SignupPage() {
  const router = useRouter();
  const supabase = createClient();

  const [firstName, setFirstName]     = useState("");
  const [lastName,  setLastName]      = useState("");
  const [email,     setEmail]         = useState("");
  const [password,  setPassword]      = useState("");
  const [role,      setRole]          = useState<Role>("student");

  const [loading,        setLoading]        = useState(false);
  const [googleLoading,  setGoogleLoading]  = useState(false);
  const [errorMessage,   setErrorMessage]   = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const handleSignup = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage("");
    setSuccessMessage("");

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { first_name: firstName, last_name: lastName, role } },
    });

    if (error) {
      setErrorMessage(error.message);
      setLoading(false);
      return;
    }

    if (data.session && data.user) {
      await supabase.from("profiles").upsert(
        { id: data.user.id, first_name: firstName, last_name: lastName, email: data.user.email ?? null, role },
        { onConflict: "id" }
      );
      setLoading(false);
      if (role === "club_admin") router.push("/dashboard/info");
      else if (role === "sponsor") router.push("/sponsor");
      else router.push("/profile/setup");
      return;
    }

    setSuccessMessage("Account created! Check your email to confirm, then log in.");
    setLoading(false);
  };

  const handleGoogleSignup = async () => {
    setGoogleLoading(true);
    setErrorMessage("");
    // Carry the selected role across the OAuth redirect via a short-lived cookie.
    // The auth/callback route reads this to assign the correct role to new Google users.
    document.cookie = `pending_oauth_role=${role}; path=/; max-age=300; SameSite=Lax`;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) {
      setErrorMessage(error.message);
      setGoogleLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen">
      {/* ── Left visual panel (desktop only) ── */}
      <div className="relative hidden flex-col overflow-hidden bg-gradient-to-br from-violet-700 via-purple-600 to-blue-600 p-10 text-white lg:flex lg:w-[46%]">
        <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-white/10" />
        <div className="absolute -bottom-16 -left-16 h-56 w-56 rounded-full bg-white/5" />
        <div className="absolute bottom-32 right-10 h-28 w-28 rounded-full bg-white/5" />

        <div className="relative z-10">
          <Link href="/" className="text-2xl font-extrabold tracking-tight">ClubDZ</Link>
        </div>

        <div className="relative z-10 my-auto">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm font-semibold backdrop-blur">
            <GraduationCap size={16} /> Join thousands of students
          </div>
          <h2 className="text-4xl font-extrabold leading-tight">
            Start your journey<br />with ClubDZ
          </h2>
          <p className="mt-4 max-w-sm text-base text-white/80">
            Algeria&apos;s platform for university scientific clubs. Discover,
            connect, and grow.
          </p>

          <div className="mt-8 space-y-3">
            {PANEL_ROLES.map(({ Icon, title, desc }) => (
              <div key={title} className="flex items-start gap-3 rounded-2xl bg-white/10 p-4 backdrop-blur">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/20">
                  <Icon size={16} />
                </span>
                <div>
                  <p className="text-sm font-semibold">{title}</p>
                  <p className="text-xs text-white/70">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 mt-auto rounded-2xl bg-white/15 p-4 backdrop-blur">
          <p className="text-sm font-semibold">Already have an account?</p>
          <Link
            href="/login"
            className="mt-2 inline-block rounded-full bg-white/20 px-4 py-1.5 text-xs font-semibold transition hover:bg-white/30"
          >
            Log in →
          </Link>
        </div>
      </div>

      {/* ── Right form panel ── */}
      <div className="flex flex-1 flex-col bg-[var(--background)]">
        <div className="flex items-center justify-between px-6 py-4">
          <Link href="/" className="text-xl font-extrabold tracking-tight lg:hidden">
            <span className="bg-gradient-to-r from-violet-600 to-blue-600 bg-clip-text text-transparent">
              ClubDZ
            </span>
          </Link>
          <div className="ml-auto"><ThemeToggle /></div>
        </div>

        <div className="flex flex-1 items-start justify-center overflow-y-auto px-6 pb-10 pt-4">
          <div className="w-full max-w-md">
            <div className="mb-6">
              <h1 className="text-3xl font-extrabold">Create your account</h1>
              <p className="mt-2 text-sm text-[var(--muted-foreground)]">
                Join ClubDZ and start exploring clubs and events.
              </p>
            </div>

            <button
              type="button"
              onClick={handleGoogleSignup}
              disabled={googleLoading}
              className="mb-5 flex w-full items-center justify-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] px-4 py-3 text-sm font-semibold transition hover:bg-[var(--muted)] disabled:opacity-60"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-violet-500 text-[10px] font-black text-white">
                G
              </span>
              {googleLoading ? "Connecting with Google..." : "Continue with Google"}
            </button>

            <div className="mb-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-[var(--border)]" />
              <span className="text-xs text-[var(--muted-foreground)]">or</span>
              <div className="h-px flex-1 bg-[var(--border)]" />
            </div>

            <form onSubmit={handleSignup} className="space-y-4">
              {/* Role selector */}
              <div>
                <label className="mb-2 block text-sm font-semibold">I am a…</label>
                <div className="grid grid-cols-3 gap-2">
                  {ROLE_OPTIONS.map(({ value, label, desc, Icon }) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setRole(value)}
                      className={`flex flex-col items-center gap-1.5 rounded-2xl border px-2 py-3 text-center text-xs font-medium transition ${
                        role === value
                          ? "border-violet-600 bg-violet-600/10 text-violet-600"
                          : "border-[var(--border)] hover:bg-[var(--muted)]"
                      }`}
                    >
                      <Icon size={20} />
                      <span className="font-semibold">{label}</span>
                      <span className="text-[10px] text-[var(--muted-foreground)] leading-tight">{desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    {role === "sponsor" ? "Company / first name" : "First name"}
                  </label>
                  <input
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    required
                    className="w-full rounded-2xl border border-[var(--border)] bg-[var(--card)] px-4 py-3 text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
                    placeholder={role === "sponsor" ? "Acme Corp" : "Ahmed"}
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    {role === "sponsor" ? "Contact / last name" : "Last name"}
                  </label>
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    required
                    className="w-full rounded-2xl border border-[var(--border)] bg-[var(--card)] px-4 py-3 text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
                    placeholder={role === "sponsor" ? "Marketing" : "Benali"}
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full rounded-2xl border border-[var(--border)] bg-[var(--card)] px-4 py-3 text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
                  placeholder="you@example.com"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  className="w-full rounded-2xl border border-[var(--border)] bg-[var(--card)] px-4 py-3 text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
                  placeholder="••••••••"
                />
              </div>

              {errorMessage && (
                <div className="rounded-2xl border border-red-300 bg-red-50 dark:border-red-800 dark:bg-red-950/30 px-4 py-3 text-sm text-red-600 dark:text-red-400">
                  {errorMessage}
                </div>
              )}
              {successMessage && (
                <div className="rounded-2xl border border-green-300 bg-green-50 dark:border-green-800 dark:bg-green-950/30 px-4 py-3 text-sm text-green-700 dark:text-green-400">
                  {successMessage}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full text-sm disabled:opacity-60"
              >
                {loading ? "Creating account..." : "Sign up"}
              </button>
            </form>

            <p className="mt-5 text-center text-sm text-[var(--muted-foreground)]">
              Already have an account?{" "}
              <Link href="/login" className="font-semibold text-violet-600 hover:underline">
                Log in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

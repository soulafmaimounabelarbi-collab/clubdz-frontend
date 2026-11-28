"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ThemeToggle from "@/components/theme-toggle";
import { createClient } from "@/lib/supabase/client";
import { Building2, Calendar, Users, GraduationCap } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlError = params.get("error");
    if (urlError) setErrorMessage(decodeURIComponent(urlError));
  }, []);

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage("");

    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      setErrorMessage(error.message);
      setLoading(false);
      return;
    }

    // Fetch role to redirect properly
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("role, first_name")
        .eq("id", user.id)
        .single();

      if (profile?.role === "super_admin") {
        router.push("/admin");
      } else if (profile?.role === "club_admin") {
        router.push("/dashboard");
      } else if (profile?.role === "sponsor") {
        router.push("/sponsor");
      } else if (!profile?.first_name) {
        // Student with incomplete profile → send to setup
        router.push("/profile/setup");
      } else {
        router.push("/student");
      }
    } else {
      router.push("/");
    }

    router.refresh();
  };

  const handleGoogleLogin = async () => {
    setGoogleLoading(true);
    setErrorMessage("");
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) {
      setErrorMessage(error.message);
      setGoogleLoading(false);
    }
  };

  const FEATURES = [
    { icon: Building2, text: "Discover clubs from 20+ universities" },
    { icon: Calendar,  text: "Register for events & workshops" },
    { icon: Users,     text: "Connect with thousands of students" },
  ];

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
            <GraduationCap size={16} />
            Algeria&apos;s student club platform
          </div>
          <h2 className="text-4xl font-extrabold leading-tight">
            Welcome back<br />to your community
          </h2>
          <p className="mt-4 max-w-sm text-base text-white/80">
            Connect with students, join events, and grow with scientific clubs across Algeria.
          </p>

          <div className="mt-8 space-y-3">
            {FEATURES.map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/20">
                  <Icon size={16} />
                </span>
                <span className="text-sm text-white/90">{text}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 mt-auto rounded-2xl bg-white/15 p-4 backdrop-blur">
          <p className="text-sm font-semibold">New to ClubDZ?</p>
          <p className="mt-1 text-xs text-white/70">
            Create your account and start exploring clubs and events today.
          </p>
          <Link
            href="/signup"
            className="mt-3 inline-block rounded-full bg-white/20 px-4 py-1.5 text-xs font-semibold transition hover:bg-white/30"
          >
            Create account →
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

        <div className="flex flex-1 items-center justify-center px-6 pb-10">
          <div className="w-full max-w-md">
            <div className="mb-7">
              <h1 className="text-3xl font-extrabold">Log in</h1>
              <p className="mt-2 text-sm text-[var(--muted-foreground)]">
                Enter your credentials to continue.
              </p>
            </div>

            <button
              type="button"
              onClick={handleGoogleLogin}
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

            <form onSubmit={handleLogin} className="space-y-4">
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
                  className="w-full rounded-2xl border border-[var(--border)] bg-[var(--card)] px-4 py-3 text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
                  placeholder="••••••••"
                />
              </div>

              {errorMessage && (
                <div className="rounded-2xl border border-red-300 bg-red-50 dark:border-red-800 dark:bg-red-950/30 px-4 py-3 text-sm text-red-600 dark:text-red-400">
                  {errorMessage}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full text-sm disabled:opacity-60"
              >
                {loading ? "Logging in..." : "Log in"}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-[var(--muted-foreground)]">
              Don&apos;t have an account?{" "}
              <Link href="/signup" className="font-semibold text-violet-600 hover:underline">
                Sign up
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

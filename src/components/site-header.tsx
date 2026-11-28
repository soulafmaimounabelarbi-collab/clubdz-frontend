import Link from "next/link";
import ThemeToggle from "./theme-toggle";
import { createClient } from "@/lib/supabase/server";
import AuthButtons from "./auth-buttons";
import LogoutButton from "./logout-button";
import NotificationBell from "./NotificationBell";
import type { Notification } from "@/hooks/useNotifications";
import {
  Home, Building2, Calendar, Newspaper, MessageSquare,
  LogIn, LayoutDashboard, Shield, Sparkles, Gem,
} from "lucide-react";

export default async function SiteHeader() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  let profile: { first_name: string; last_name: string; role: string } | null = null;
  let initialNotifications: Notification[] = [];
  if (user) {
    const [{ data: profileData }, { data: notifData }] = await Promise.all([
      supabase.from("profiles").select("first_name, last_name, role").eq("id", user.id).single(),
      supabase
        .from("notifications")
        .select("id, user_id, type, title, message, is_read, created_at, link")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(20),
    ]);
    profile = profileData;
    initialNotifications = (notifData ?? []) as Notification[];
  }

  const initials = profile
    ? `${profile.first_name?.[0] ?? ""}${profile.last_name?.[0] ?? ""}`.toUpperCase()
    : "?";
  const displayName = profile?.first_name ?? null;

  const NAV_LINKS = [
    { href: "/",         label: "Home" },
    { href: "/clubs",    label: "Clubs" },
    { href: "/events",   label: "Events" },
    { href: "/feed",     label: "Feed" },
    { href: "/sponsors", label: "Sponsors" },
    { href: "/resources",label: "Resources" },
  ];

  return (
    <>
      {/* ── Desktop / main header ── */}
      <header
        className="site-header sticky top-0 z-50"
        style={{
          background: "rgba(248,250,252,0.88)",
          borderBottom: "1px solid rgba(226,232,240,0.8)",
          backdropFilter: "blur(20px)",
          WebkitBackdropFilter: "blur(20px)",
        }}
      >
        <div className="container-app flex h-16 items-center justify-between gap-4">
          {/* Logo */}
          <Link href="/" className="shrink-0 text-xl font-extrabold tracking-tight">
            <span
              style={{
                background: "linear-gradient(135deg, #7c5cff, #9f7cff, #ff4ecd)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}
            >
              ClubDZ
            </span>
          </Link>

          {/* Nav — hidden on mobile */}
          <nav className="hidden items-center gap-1 md:flex">
            {NAV_LINKS.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className="rounded-full px-4 py-2 text-sm font-medium text-[var(--foreground)] transition hover:bg-[var(--muted)]"
              >
                {label}
              </Link>
            ))}
          </nav>

          {/* Right side */}
          <div className="flex items-center gap-2">
            <ThemeToggle />

            {user && profile ? (
              <div className="hidden items-center gap-2 md:flex">
                {/* Messages */}
                <Link
                  href="/messages"
                  className="rounded-full p-2 transition hover:bg-[var(--muted)]"
                  title="Messages"
                >
                  <MessageSquare size={18} className="text-[var(--foreground)]" />
                </Link>

                {/* Realtime notification bell */}
                <NotificationBell userId={user.id} initialNotifications={initialNotifications} />

                {/* Role-based shortcut */}
                {profile.role === "super_admin" && (
                  <Link
                    href="/admin"
                    className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition"
                    style={{ border: "1px solid rgba(251,146,60,0.5)", color: "#f97316" }}
                  >
                    <Shield size={13} /> Admin
                  </Link>
                )}
                {profile.role === "club_admin" && (
                  <Link
                    href="/dashboard"
                    className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition"
                    style={{ border: "1px solid rgba(59,130,246,0.5)", color: "#3b82f6" }}
                  >
                    <LayoutDashboard size={13} /> Dashboard
                  </Link>
                )}
                {profile.role === "student" && (
                  <Link
                    href="/student"
                    className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition"
                    style={{ border: "1px solid rgba(16,185,129,0.5)", color: "#10b981" }}
                  >
                    <Sparkles size={13} /> My Hub
                  </Link>
                )}
                {profile.role === "sponsor" && (
                  <Link
                    href="/sponsor"
                    className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition"
                    style={{ border: "1px solid rgba(245,158,11,0.5)", color: "#d97706" }}
                  >
                    <Gem size={13} /> Sponsor Hub
                  </Link>
                )}

                {/* Avatar + name */}
                <Link
                  href="/profile"
                  className="flex items-center gap-2 rounded-full py-1 pl-1.5 pr-3 text-sm font-medium transition hover:bg-[var(--muted)]"
                  style={{ border: "1px solid var(--border)" }}
                >
                  <div
                    className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white"
                    style={{ background: "linear-gradient(135deg, #7c5cff, #ff4ecd)" }}
                  >
                    {initials}
                  </div>
                  {displayName}
                </Link>

                <LogoutButton />
              </div>
            ) : (
              <AuthButtons isLoggedIn={!!user} />
            )}
          </div>
        </div>
      </header>

      {/* ── Mobile bottom nav ── */}
      <nav
        className="mobile-nav fixed bottom-0 left-0 right-0 z-50 flex items-center justify-around px-2 py-2 md:hidden"
        style={{
          background: "rgba(255,255,255,0.9)",
          borderTop: "1px solid rgba(226,232,240,0.8)",
          backdropFilter: "blur(20px)",
          WebkitBackdropFilter: "blur(20px)",
        }}
      >
        <Link href="/" className="flex flex-col items-center gap-0.5 rounded-2xl px-3 py-2 text-xs font-medium text-[var(--muted-foreground)] transition hover:bg-[var(--muted)] hover:text-[var(--foreground)]">
          <Home size={20} />
          Home
        </Link>
        <Link href="/clubs" className="flex flex-col items-center gap-0.5 rounded-2xl px-3 py-2 text-xs font-medium text-[var(--muted-foreground)] transition hover:bg-[var(--muted)] hover:text-[var(--foreground)]">
          <Building2 size={20} />
          Clubs
        </Link>
        <Link href="/events" className="flex flex-col items-center gap-0.5 rounded-2xl px-3 py-2 text-xs font-medium text-[var(--muted-foreground)] transition hover:bg-[var(--muted)] hover:text-[var(--foreground)]">
          <Calendar size={20} />
          Events
        </Link>
        <Link href="/feed" className="flex flex-col items-center gap-0.5 rounded-2xl px-3 py-2 text-xs font-medium text-[var(--muted-foreground)] transition hover:bg-[var(--muted)] hover:text-[var(--foreground)]">
          <Newspaper size={20} />
          Feed
        </Link>
        {user && (
          <Link href="/messages" className="flex flex-col items-center gap-0.5 rounded-2xl px-3 py-2 text-xs font-medium text-[var(--muted-foreground)] transition hover:bg-[var(--muted)] hover:text-[var(--foreground)]">
            <MessageSquare size={20} />
            Chat
          </Link>
        )}
        {user ? (
          <Link href="/profile" className="flex flex-col items-center gap-0.5 rounded-2xl px-3 py-2 text-xs font-medium text-[var(--muted-foreground)] transition hover:bg-[var(--muted)] hover:text-[var(--foreground)]">
            <div
              className="flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold text-white"
              style={{ background: "linear-gradient(135deg, #7c5cff, #ff4ecd)" }}
            >
              {initials}
            </div>
            Me
          </Link>
        ) : (
          <Link href="/login" className="flex flex-col items-center gap-0.5 rounded-2xl px-3 py-2 text-xs font-medium text-[var(--muted-foreground)] transition hover:bg-[var(--muted)] hover:text-[var(--foreground)]">
            <LogIn size={20} />
            Login
          </Link>
        )}
      </nav>

      {/* Spacer so mobile content isn't hidden behind bottom nav */}
      <div className="h-16 md:hidden" />
    </>
  );
}

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import SiteHeader from "@/components/site-header";
import Link from "next/link";

function getInitials(first: string, last: string) {
  return `${first?.[0] ?? ""}${last?.[0] ?? ""}`.toUpperCase();
}

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

const REG_STATUS_COLORS: Record<string, string> = {
  confirmed: "text-emerald-600 bg-emerald-500/10",
  pending:   "text-amber-600 bg-amber-500/10",
  cancelled: "text-red-500 bg-red-500/10",
};

export default async function StudentDashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Redirect club_admin and super_admin to their proper dashboards
  const { data: profile } = await supabase
    .from("profiles")
    .select("first_name, last_name, role, bio, faculty, study_year, university:universities(name)")
    .eq("id", user.id)
    .single();

  if (profile?.role === "club_admin") redirect("/dashboard");
  if (profile?.role === "super_admin") redirect("/admin");
  if (profile?.role === "sponsor") redirect("/sponsor");

  // Fetch student stats in parallel
  const [
    { data: memberships, count: clubsCount },
    { data: registrations, count: registrationsCount },
    { data: upcomingEvents },
    { count: notifCount },
  ] = await Promise.all([
    supabase
      .from("club_members")
      .select("id, club_id, status, club:clubs(id, name, slug, category)", { count: "exact" })
      .eq("user_id", user.id)
      .limit(5),
    supabase
      .from("event_registrations")
      .select("id, status, created_at, event:events(id, title, event_date, mode)", { count: "exact" })
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("events")
      .select("id, title, event_date, mode, status, club:clubs(name, slug)")
      .is("deleted_at", null)
      .eq("status", "upcoming")
      .order("event_date", { ascending: true })
      .limit(4),
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("is_read", false),
  ]);

  const firstName = profile?.first_name ?? "Student";
  const lastName = profile?.last_name ?? "";
  const universityName = (profile?.university as any)?.[0]?.name ?? "No university set";

  const stats = [
    { label: "Clubs Joined", value: clubsCount ?? 0, icon: "🏛️", href: "/clubs", gradient: "from-violet-500 to-blue-500" },
    { label: "Registrations", value: registrationsCount ?? 0, icon: "🎟️", href: "/my-registrations", gradient: "from-blue-500 to-cyan-500" },
    { label: "Notifications", value: notifCount ?? 0, icon: "🔔", href: "/notifications", gradient: "from-emerald-500 to-teal-500" },
  ];

  return (
    <div className="min-h-screen">
      <SiteHeader />

      <main className="container-app py-8">
        {/* Welcome header */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-blue-600 text-xl font-bold text-white">
              {getInitials(firstName, lastName)}
            </div>
            <div>
              <h1 className="text-2xl font-extrabold">
                Welcome back, {firstName}!
              </h1>
              <p className="text-sm text-[var(--muted-foreground)]">
                {universityName}
                {profile?.faculty ? ` · ${profile.faculty}` : ""}
                {profile?.study_year ? ` · ${profile.study_year}` : ""}
              </p>
            </div>
          </div>
          <Link href="/profile/edit" className="btn-secondary text-sm shrink-0">
            Edit Profile
          </Link>
        </div>

        {/* Stats */}
        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          {stats.map((stat) => (
            <Link key={stat.label} href={stat.href} className="card-ui flex items-center gap-4 p-5 transition hover:-translate-y-0.5 hover:shadow-lg">
              <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-xl ${stat.gradient}`}>
                {stat.icon}
              </div>
              <div>
                <p className="text-2xl font-extrabold">{stat.value}</p>
                <p className="text-xs text-[var(--muted-foreground)]">{stat.label}</p>
              </div>
            </Link>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* My Clubs */}
          <div className="card-ui p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-bold">My Clubs</h2>
              <Link href="/clubs" className="text-xs text-violet-600 hover:underline">
                Browse all →
              </Link>
            </div>
            {!memberships || memberships.length === 0 ? (
              <div className="py-4 text-center">
                <p className="text-3xl mb-2">🏛️</p>
                <p className="text-sm text-[var(--muted-foreground)]">No clubs joined yet.</p>
                <Link href="/clubs" className="mt-3 inline-block rounded-full bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-1.5 text-xs font-semibold text-white">
                  Discover Clubs
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {(memberships as any[]).map((m) => {
                  const club = Array.isArray(m.club) ? m.club[0] : m.club;
                  return (
                    <Link
                      key={m.id}
                      href={`/clubs/${club?.slug || club?.id || ""}`}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--background)] px-4 py-3 transition hover:bg-[var(--muted)]"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-blue-600 text-sm">
                          🏛️
                        </div>
                        <div>
                          <p className="text-sm font-bold">{club?.name ?? "Unknown club"}</p>
                          {club?.category && (
                            <p className="text-xs text-[var(--muted-foreground)]">{club.category}</p>
                          )}
                        </div>
                      </div>
                      <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold capitalize ${m.status === "approved" ? "text-emerald-600 bg-emerald-500/10" : "text-amber-600 bg-amber-500/10"}`}>
                        {m.status}
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* My Registrations */}
          <div className="card-ui p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-bold">My Registrations</h2>
              <Link href="/my-registrations" className="text-xs text-violet-600 hover:underline">
                View all →
              </Link>
            </div>
            {!registrations || registrations.length === 0 ? (
              <div className="py-4 text-center">
                <p className="text-3xl mb-2">🎟️</p>
                <p className="text-sm text-[var(--muted-foreground)]">No event registrations yet.</p>
                <Link href="/events" className="mt-3 inline-block rounded-full bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-1.5 text-xs font-semibold text-white">
                  Browse Events
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {(registrations as any[]).map((r) => {
                  const event = Array.isArray(r.event) ? r.event[0] : r.event;
                  return (
                    <Link
                      key={r.id}
                      href={`/events/${event?.id || ""}`}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--background)] px-4 py-3 transition hover:bg-[var(--muted)]"
                    >
                      <div>
                        <p className="text-sm font-bold line-clamp-1">{event?.title ?? "Unknown event"}</p>
                        <p className="text-xs text-[var(--muted-foreground)]">
                          {event?.event_date ? formatDate(event.event_date) : "—"}
                          {event?.mode ? ` · ${event.mode}` : ""}
                        </p>
                      </div>
                      <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold capitalize ${REG_STATUS_COLORS[r.status] ?? "text-gray-400 bg-gray-400/10"}`}>
                        {r.status}
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Upcoming Events */}
        {upcomingEvents && upcomingEvents.length > 0 && (
          <div className="mt-6 card-ui p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-bold">Upcoming Events</h2>
              <Link href="/events" className="text-xs text-violet-600 hover:underline">
                View all →
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {(upcomingEvents as any[]).map((e) => {
                const club = Array.isArray(e.club) ? e.club[0] : e.club;
                return (
                  <Link
                    key={e.id}
                    href={`/events/${e.id}`}
                    className="flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--background)] px-4 py-3 transition hover:bg-[var(--muted)]"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-blue-600 text-base">
                      📅
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold">{e.title}</p>
                      <p className="text-xs text-[var(--muted-foreground)]">
                        {formatDate(e.event_date)}
                        {club?.name ? ` · ${club.name}` : ""}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {/* Quick links */}
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {[
            { href: "/feed", icon: "📰", label: "Community Feed", desc: "See what clubs are sharing" },
            { href: "/events", icon: "📅", label: "All Events", desc: "Discover upcoming events" },
            { href: "/profile", icon: "👤", label: "My Profile", desc: "View and manage your profile" },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="card-ui flex items-center gap-3 p-4 transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <span className="text-2xl">{item.icon}</span>
              <div>
                <p className="text-sm font-bold">{item.label}</p>
                <p className="text-xs text-[var(--muted-foreground)]">{item.desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}

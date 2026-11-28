import Link from "next/link";
import SiteHeader from "@/components/site-header";
import { createClient } from "@/lib/supabase/server";

type HomeClub = {
  id: string;
  name: string;
  slug: string | null;
  category: string | null;
  verification_status: string;
  university: Array<{ name: string }> | null;
};

type HomeEvent = {
  id: string;
  title: string;
  event_type: string | null;
  mode: string;
  event_date: string;
  status: string;
  club: Array<{ name: string; slug: string | null }> | null;
};

function getClubEmoji(category: string | null) {
  const v = (category || "").toLowerCase();
  if (v.includes("tech")) return "🤖";
  if (v.includes("environment")) return "🌱";
  if (v.includes("biology")) return "🔬";
  if (v.includes("software")) return "💻";
  if (v.includes("astronomy")) return "🔭";
  if (v.includes("chem")) return "⚗️";
  if (v.includes("robotic")) return "🦾";
  return "🏛️";
}

function getEventEmoji(type: string | null) {
  const v = (type || "").toLowerCase();
  if (v.includes("competition")) return "⚡";
  if (v.includes("workshop")) return "📊";
  if (v.includes("conference")) return "🌍";
  if (v.includes("hackathon")) return "🚀";
  return "📅";
}

function getClubGradient(index: number) {
  const g = [
    "from-violet-700 to-blue-500",
    "from-emerald-600 to-cyan-500",
    "from-fuchsia-600 to-violet-500",
  ];
  return g[index % g.length];
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default async function HomePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  let profileRole: string | null = null;
  if (user) {
    const { data: profileData } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();
    profileRole = profileData?.role ?? null;
  }

  const isLoggedIn = !!user;

  // Build the role-based dashboard link
  let dashboardLink = "/profile";
  if (profileRole === "super_admin") dashboardLink = "/admin";
  else if (profileRole === "club_admin") dashboardLink = "/dashboard";
  else if (profileRole === "sponsor") dashboardLink = "/sponsor";
  else if (profileRole === "student") dashboardLink = "/student";

  const [
    { data: clubsData },
    { data: eventsData },
    { count: clubCount },
    { count: eventCount },
    { count: uniCount },
    { count: studentCount },
  ] = await Promise.all([
    supabase
      .from("clubs")
      .select("id, name, slug, category, verification_status, university:universities(name)")
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(3),
    supabase
      .from("events")
      .select("id, title, event_type, mode, event_date, status, club:clubs(name, slug)")
      .is("deleted_at", null)
      .order("event_date", { ascending: true })
      .limit(4),
    supabase.from("clubs").select("*", { count: "exact", head: true }).is("deleted_at", null),
    supabase.from("events").select("*", { count: "exact", head: true }).is("deleted_at", null),
    supabase.from("universities").select("*", { count: "exact", head: true }),
    supabase.from("profiles").select("*", { count: "exact", head: true }).eq("role", "student"),
  ]);

  const clubs: HomeClub[] = ((clubsData || []) as any[]).map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    category: c.category,
    verification_status: c.verification_status,
    university: Array.isArray(c.university) ? c.university : [],
  }));

  const events: HomeEvent[] = ((eventsData || []) as any[]).map((e) => ({
    id: e.id,
    title: e.title,
    event_type: e.event_type,
    mode: e.mode,
    event_date: e.event_date,
    status: e.status,
    club: Array.isArray(e.club) ? e.club : [],
  }));

  const stats = [
    { label: "Active Clubs", value: clubCount ?? "—", icon: "🏛" },
    { label: "Events", value: eventCount ?? "—", icon: "📅" },
    { label: "Universities", value: uniCount ?? "—", icon: "🎓" },
    { label: "Students", value: studentCount ?? "—", icon: "👥" },
  ];

  return (
    <div className="min-h-screen">
      <SiteHeader />

      <main className="container-app pb-16">
        {/* ── Hero ── */}
        <section
          className="animate-fade-up relative mt-6 overflow-hidden rounded-[2rem] px-6 py-14 text-white md:px-10 md:py-20"
          style={{
            animationDelay: "0ms",
            background: "linear-gradient(135deg, #0b0f1a 0%, #1e1b4b 40%, #7c5cff 70%, #ff4ecd 100%)",
          }}
        >
          {/* Radial glow overlay */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 60% 70% at 70% 50%, rgba(124,92,255,0.25) 0%, transparent 70%), radial-gradient(ellipse 40% 50% at 85% 30%, rgba(255,78,205,0.2) 0%, transparent 60%)",
            }}
          />

          {/* Decorative circles */}
          <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/5" />
          <div className="absolute bottom-0 right-20 h-64 w-64 rounded-full bg-white/[0.03]" />
          <div className="absolute left-1/2 top-0 h-32 w-32 -translate-x-1/2 rounded-full bg-white/[0.04]" />

          <div className="relative max-w-2xl">
            <div
              className="mb-5 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold backdrop-blur-sm"
              style={{
                background: "rgba(255,255,255,0.1)",
                border: "1px solid rgba(255,255,255,0.2)",
              }}
            >
              🎓 Algeria&apos;s student club platform
            </div>

            <h1 className="mb-4 text-4xl font-extrabold leading-tight md:text-5xl">
              Where science meets{" "}
              <span
                style={{
                  background: "linear-gradient(135deg, #c4b5fd, #f9a8d4)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                }}
              >
                community
              </span>
            </h1>

            <p className="mb-8 max-w-xl text-base leading-7 text-white/80 md:text-lg">
              Discover Algerian university scientific clubs, join events,
              connect with students, and grow inside a clean modern platform.
            </p>

            <div className="flex flex-wrap gap-4">
              <Link
                href="/clubs"
                className="rounded-full px-7 py-3 font-bold text-white transition hover:-translate-y-0.5"
                style={{
                  background: "linear-gradient(135deg, #7c5cff, #9f7cff, #ff4ecd)",
                  boxShadow: "0 0 20px rgba(124,92,255,0.5), 0 0 40px rgba(255,78,205,0.25)",
                }}
              >
                Explore Clubs
              </Link>
              <Link
                href="/events"
                className="rounded-full border px-7 py-3 font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
                style={{
                  background: "rgba(255,255,255,0.08)",
                  borderColor: "rgba(255,255,255,0.2)",
                }}
              >
                Browse Events
              </Link>
            </div>
          </div>
        </section>

        {/* ── Stats ── */}
        <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((item, i) => (
            <div
              key={item.label}
              className="animate-fade-up card-ui p-5 text-center"
              style={{ animationDelay: `${100 + i * 60}ms` }}
            >
              <div className="mb-2 text-3xl">{item.icon}</div>
              <div
                className="text-3xl font-extrabold"
                style={{
                  background: "linear-gradient(135deg, #7c5cff, #ff4ecd)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                }}
              >
                {item.value}
              </div>
              <div className="mt-1 text-sm text-[var(--muted-foreground)]">
                {item.label}
              </div>
            </div>
          ))}
        </section>

        {/* ── Featured Clubs ── */}
        <section className="mt-12">
          <div
            className="animate-fade-up mb-5 flex items-center justify-between"
            style={{ animationDelay: "350ms" }}
          >
            <div>
              <h2 className="text-2xl font-bold">Featured Clubs</h2>
              <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                Clubs with active communities and events
              </p>
            </div>
            <Link
              href="/clubs"
              className="text-sm font-semibold transition hover:opacity-80"
              style={{
                background: "linear-gradient(135deg, #7c5cff, #ff4ecd)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}
            >
              View all →
            </Link>
          </div>

          {clubs.length === 0 ? (
            <div className="card-ui p-8 text-center text-[var(--muted-foreground)]">
              No clubs yet. Add seed data in Supabase.
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {clubs.map((club, index) => {
                const uniName = club.university?.[0]?.name || "Unknown university";
                return (
                  <Link
                    key={club.id}
                    href={`/clubs/${club.slug || club.id}`}
                    className="animate-fade-up card-ui group overflow-hidden"
                    style={{ animationDelay: `${400 + index * 80}ms` }}
                  >
                    <div
                      className={`relative flex h-24 items-center justify-center bg-gradient-to-br text-4xl ${getClubGradient(index)}`}
                    >
                      <div className="absolute inset-0 bg-black/20" />
                      <div className="absolute -right-3 -top-3 h-16 w-16 rounded-full bg-white/10" />
                      <span className="relative">{getClubEmoji(club.category)}</span>
                      {club.verification_status === "approved" && (
                        <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-xs shadow">
                          ✅
                        </span>
                      )}
                    </div>

                    <div className="p-5">
                      <div className="mb-1 flex items-center gap-2">
                        <h3
                          className="text-lg font-bold transition-all"
                          style={{ color: "var(--card-foreground)" }}
                        >
                          <span className="group-hover:text-neon">{club.name}</span>
                        </h3>
                      </div>
                      <p className="text-sm text-[var(--muted-foreground)]">🎓 {uniName}</p>
                      <div className="mt-4">
                        <span className="badge-ui text-xs">{club.category || "General"}</span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* ── Upcoming Events ── */}
        <section className="mt-12">
          <div
            className="animate-fade-up mb-5 flex items-center justify-between"
            style={{ animationDelay: "500ms" }}
          >
            <div>
              <h2 className="text-2xl font-bold">Upcoming Events</h2>
              <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                Discover the next opportunities to join
              </p>
            </div>
            <Link
              href="/events"
              className="text-sm font-semibold transition hover:opacity-80"
              style={{
                background: "linear-gradient(135deg, #7c5cff, #ff4ecd)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}
            >
              View all →
            </Link>
          </div>

          {events.length === 0 ? (
            <div className="card-ui p-8 text-center text-[var(--muted-foreground)]">
              No events yet.
            </div>
          ) : (
            <div className="space-y-4">
              {events.map((event, i) => {
                const clubName = event.club?.[0]?.name || null;
                return (
                  <Link
                    key={event.id}
                    href={`/events/${event.id}`}
                    className="animate-fade-up card-ui group flex flex-col gap-4 p-5 md:flex-row md:items-center"
                    style={{ animationDelay: `${560 + i * 70}ms` }}
                  >
                    <div
                      className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-3xl"
                      style={{ background: "rgba(124,92,255,0.15)", border: "1px solid rgba(124,92,255,0.25)" }}
                    >
                      {getEventEmoji(event.event_type)}
                    </div>

                    <div className="flex-1">
                      <h3 className="text-lg font-bold transition-colors group-hover:text-[#9f7cff]">
                        {event.title}
                      </h3>
                      <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                        {clubName && <span>{clubName} · </span>}
                        {formatDate(event.event_date)}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-col items-start gap-2 md:items-end">
                      <span className="badge-ui text-xs">{event.mode}</span>
                      <span className="badge-ui text-xs capitalize">{event.status}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* ── CTA ── */}
        <section
          className="animate-fade-up mt-12"
          style={{ animationDelay: "700ms" }}
        >
          <div
            className="relative overflow-hidden rounded-[1.5rem] p-8 text-center md:p-12"
            style={{
              background: "linear-gradient(135deg, rgba(124,92,255,0.12), rgba(255,78,205,0.08))",
              border: "1px solid rgba(124,92,255,0.2)",
              backdropFilter: "blur(12px)",
            }}
          >
            {/* Decorative glow orbs */}
            <div
              className="pointer-events-none absolute -right-8 -top-8 h-36 w-36 rounded-full"
              style={{ background: "radial-gradient(circle, rgba(124,92,255,0.2), transparent 70%)" }}
            />
            <div
              className="pointer-events-none absolute -bottom-8 left-8 h-28 w-28 rounded-full"
              style={{ background: "radial-gradient(circle, rgba(255,78,205,0.15), transparent 70%)" }}
            />

            <div className="relative">
              <div className="mb-3 text-4xl">{isLoggedIn ? "✨" : "🚀"}</div>
              <h2 className="text-2xl font-extrabold md:text-3xl">
                {isLoggedIn ? (
                  <>Welcome back to{" "}
                    <span
                      style={{
                        background: "linear-gradient(135deg, #7c5cff, #ff4ecd)",
                        WebkitBackgroundClip: "text",
                        WebkitTextFillColor: "transparent",
                        backgroundClip: "text",
                      }}
                    >
                      ClubDZ!
                    </span>
                  </>
                ) : (
                  <>Ready to find your{" "}
                    <span
                      style={{
                        background: "linear-gradient(135deg, #7c5cff, #ff4ecd)",
                        WebkitBackgroundClip: "text",
                        WebkitTextFillColor: "transparent",
                        backgroundClip: "text",
                      }}
                    >
                      community?
                    </span>
                  </>
                )}
              </h2>
              <p className="mx-auto mt-3 max-w-md text-[var(--muted-foreground)]">
                {isLoggedIn
                  ? "Check your dashboard, explore the feed, and stay connected with your clubs."
                  : "Join ClubDZ and connect with thousands of students across Algeria."}
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-4">
                {isLoggedIn ? (
                  <>
                    <Link href={dashboardLink} className="btn-primary px-6 text-sm">
                      My Dashboard
                    </Link>
                    <Link href="/feed" className="btn-secondary px-6 text-sm">
                      Browse Feed
                    </Link>
                  </>
                ) : (
                  <>
                    <Link href="/signup" className="btn-primary px-6 text-sm">
                      Get started free
                    </Link>
                    <Link href="/feed" className="btn-secondary px-6 text-sm">
                      Browse feed
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

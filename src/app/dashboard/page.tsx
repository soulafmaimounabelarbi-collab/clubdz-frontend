import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

function getInitials(first: string, last: string) {
  return `${first?.[0] ?? ""}${last?.[0] ?? ""}`.toUpperCase();
}

const ROLE_COLORS: Record<string, string> = {
  president: "bg-violet-600 text-white",
  treasurer: "bg-blue-600 text-white",
  secretary: "bg-teal-600 text-white",
  member: "bg-[var(--accent)] text-[var(--accent-foreground)]",
};

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("en-GB");
}

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  // Get the club for this admin
  const { data: club } = await supabase
    .from("clubs")
    .select("id, name, slug")
    .eq("creator_id", user.id)
    .is("deleted_at", null)
    .single();

  if (!club) {
    return (
      <div>
        <h1 className="mb-6 text-2xl font-bold">Dashboard Overview</h1>
        <div className="card-ui p-10 text-center">
          <p className="text-4xl mb-3">🏛️</p>
          <p className="text-[var(--muted-foreground)]">
            You don&apos;t manage any club yet.
          </p>
          <Link
            href="/clubs"
            className="mt-4 inline-block rounded-full bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2 text-sm font-semibold text-white"
          >
            Browse clubs
          </Link>
        </div>
      </div>
    );
  }

  // Pre-fetch club event IDs for the registrations sub-query
  const { data: clubEventRows } = await supabase
    .from("events")
    .select("id")
    .eq("club_id", club.id)
    .is("deleted_at", null);
  const clubEventIds = clubEventRows?.map((e) => e.id) ?? [];

  // Fetch stats in parallel
  const [
    { count: membersCount },
    { count: eventsCount },
    { data: eventsData },
    { count: registrationsCount },
    { data: membersData },
    { count: postsCount },
    { count: resourcesCount },
  ] = await Promise.all([
    supabase
      .from("club_members")
      .select("id", { count: "exact", head: true })
      .eq("club_id", club.id),
    supabase
      .from("events")
      .select("id", { count: "exact", head: true })
      .eq("club_id", club.id)
      .is("deleted_at", null),
    supabase
      .from("events")
      .select("id, title, status, event_date")
      .eq("club_id", club.id)
      .is("deleted_at", null)
      .order("event_date", { ascending: true })
      .limit(5),
    clubEventIds.length > 0
      ? supabase
          .from("event_registrations")
          .select("id", { count: "exact", head: true })
          .in("event_id", clubEventIds)
      : Promise.resolve({ count: 0, data: null, error: null, status: 200, statusText: "OK" }),
    supabase
      .from("club_members")
      .select(`id, role, user:profiles(first_name, last_name)`)
      .eq("club_id", club.id)
      .limit(5),
    supabase
      .from("posts")
      .select("id", { count: "exact", head: true })
      .eq("club_id", club.id),
    supabase
      .from("resources")
      .select("id", { count: "exact", head: true })
      .eq("club_id", club.id),
  ]);

  type StatCard = { label: string; value: number; icon: string; change?: string; gradient: string };

  const stats: StatCard[] = [
    { label: "Members", value: membersCount ?? 0, icon: "👥", change: "+8%", gradient: "from-violet-500 to-blue-500" },
    { label: "Events", value: eventsCount ?? 0, icon: "📅", change: "+15%", gradient: "from-blue-500 to-cyan-500" },
    { label: "Registrations", value: registrationsCount ?? 0, icon: "✅", change: "+5%", gradient: "from-emerald-500 to-teal-500" },
    { label: "Posts", value: postsCount ?? 0, icon: "📝", gradient: "from-orange-500 to-rose-500" },
    { label: "Resources", value: resourcesCount ?? 0, icon: "📁", gradient: "from-yellow-500 to-amber-500" },
  ];

  const statusColors: Record<string, string> = {
    upcoming: "text-emerald-500 bg-emerald-500/10",
    ongoing: "text-blue-500 bg-blue-500/10",
    cancelled: "text-red-500 bg-red-500/10",
  };

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Dashboard Overview</h1>

      {/* Stats */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {stats.map((stat) => (
          <div key={stat.label} className="card-ui relative overflow-hidden p-5">
            {stat.change && (
              <span className="absolute right-3 top-3 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-500">
                ● {stat.change}
              </span>
            )}
            <div
              className={`mb-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br text-xl ${stat.gradient}`}
            >
              {stat.icon}
            </div>
            <p className="text-3xl font-extrabold">{stat.value}</p>
            <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Bottom sections */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Members */}
        <div className="card-ui p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-bold">Recent Members</h2>
            <Link
              href="/dashboard/members"
              className="text-xs text-violet-600 hover:underline"
            >
              View all
            </Link>
          </div>
          {!membersData || membersData.length === 0 ? (
            <p className="text-sm text-[var(--muted-foreground)]">No members yet.</p>
          ) : (
            <div className="space-y-3">
              {membersData.map((m: any) => {
                const profile = Array.isArray(m.user) ? m.user[0] : m.user;
                const firstName = profile?.first_name ?? "?";
                const lastName = profile?.last_name ?? "";
                const role = (m.role || "member").toLowerCase();
                return (
                  <div key={m.id} className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-blue-600 text-xs font-bold text-white">
                        {getInitials(firstName, lastName)}
                      </div>
                      <span className="text-sm font-medium">
                        {firstName} {lastName}
                      </span>
                    </div>
                    <span
                      className={`rounded-full px-3 py-0.5 text-xs font-semibold capitalize ${ROLE_COLORS[role] ?? ROLE_COLORS.member}`}
                    >
                      {m.role}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Events */}
        <div className="card-ui p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-bold">Events</h2>
            <Link
              href="/dashboard/events/create"
              className="rounded-full bg-gradient-to-r from-violet-600 to-blue-600 px-3 py-1 text-xs font-semibold text-white transition hover:opacity-90"
            >
              + Create
            </Link>
          </div>
          {!eventsData || eventsData.length === 0 ? (
            <p className="text-sm text-[var(--muted-foreground)]">No events yet.</p>
          ) : (
            <div className="space-y-3">
              {eventsData.map((e) => (
                <div key={e.id} className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-base">⚡</span>
                    <Link
                      href={`/events/${e.id}`}
                      className="text-sm font-medium hover:underline truncate max-w-[180px]"
                    >
                      {e.title}
                    </Link>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold capitalize ${statusColors[e.status] ?? "text-gray-400 bg-gray-400/10"}`}
                  >
                    {e.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

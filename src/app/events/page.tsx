import Link from "next/link";
import SiteHeader from "@/components/site-header";
import { createClient } from "@/lib/supabase/server";

type EventRow = {
  id: string;
  title: string;
  description: string | null;
  event_type: string | null;
  mode: string;
  location: string | null;
  event_date: string;
  start_time: string | null;
  status: string;
  max_capacity: number | null;
  club: Array<{ name: string; slug: string | null }> | null;
};

function getEventEmoji(type: string | null) {
  const v = (type || "").toLowerCase();
  if (v.includes("competition")) return "⚡";
  if (v.includes("workshop")) return "📊";
  if (v.includes("conference")) return "🌍";
  if (v.includes("hackathon")) return "🚀";
  return "📅";
}

function getGradient(type: string | null) {
  const v = (type || "").toLowerCase();
  if (v.includes("competition")) return "from-violet-700 via-purple-600 to-blue-600";
  if (v.includes("workshop")) return "from-blue-700 via-cyan-600 to-indigo-600";
  if (v.includes("conference")) return "from-emerald-600 via-green-500 to-cyan-500";
  if (v.includes("hackathon")) return "from-orange-600 via-rose-500 to-pink-500";
  return "from-violet-700 via-purple-600 to-blue-600";
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function statusColor(status: string) {
  if (status === "upcoming") return "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400";
  if (status === "ongoing") return "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400";
  if (status === "cancelled") return "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400";
  return "bg-[var(--accent)] text-[var(--accent-foreground)]";
}

export default async function EventsPage() {
  const supabase = await createClient();

  const { data: events, error } = await supabase
    .from("events")
    .select(`
      id,
      title,
      description,
      event_type,
      mode,
      location,
      event_date,
      start_time,
      status,
      max_capacity,
      club:clubs(name, slug)
    `)
    .is("deleted_at", null)
    .order("event_date", { ascending: true });

  const typedEvents: EventRow[] = ((events || []) as any[]).map((e) => ({
    id: e.id,
    title: e.title,
    description: e.description,
    event_type: e.event_type,
    mode: e.mode,
    location: e.location,
    event_date: e.event_date,
    start_time: e.start_time,
    status: e.status,
    max_capacity: e.max_capacity,
    club: Array.isArray(e.club) ? e.club : [],
  }));

  return (
    <div className="min-h-screen">
      <SiteHeader />

      <main className="container-app py-10">
        {/* Page header */}
        <div className="mb-10">
          <div className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-4 py-1.5 text-sm font-semibold text-[var(--accent-foreground)] mb-4">
            <span>📅</span> All Events
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight">
            Upcoming{" "}
            <span className="bg-gradient-to-r from-violet-600 to-blue-600 bg-clip-text text-transparent">
              Events
            </span>
          </h1>
          <p className="mt-3 max-w-2xl text-[var(--muted-foreground)]">
            Discover competitions, workshops, conferences and more from Algerian university clubs.
          </p>
        </div>

        {error ? (
          <div className="card-ui p-8 text-center">
            <p className="text-[var(--muted-foreground)]">Could not load events. Please try again later.</p>
          </div>
        ) : typedEvents.length === 0 ? (
          <div className="card-ui p-12 text-center">
            <div className="mb-4 text-5xl">📭</div>
            <h2 className="text-2xl font-bold">No events yet</h2>
            <p className="mt-2 text-[var(--muted-foreground)]">
              Check back soon — clubs are actively planning events.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {typedEvents.map((event) => {
              const emoji = getEventEmoji(event.event_type);
              const gradient = getGradient(event.event_type);
              const clubName = event.club?.[0]?.name || null;
              const clubSlug = event.club?.[0]?.slug || null;

              return (
                <Link
                  key={event.id}
                  href={`/events/${event.id}`}
                  className="card-ui group flex flex-col overflow-hidden transition hover:-translate-y-1 hover:shadow-lg"
                >
                  {/* Color banner */}
                  <div
                    className={`relative flex h-28 items-center justify-center bg-gradient-to-br ${gradient}`}
                  >
                    <div className="absolute inset-0 bg-black/10" />
                    <div className="absolute -right-4 -top-4 h-20 w-20 rounded-full bg-white/10" />
                    <span className="relative text-5xl">{emoji}</span>

                    {/* Status badge */}
                    <span
                      className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-xs font-bold capitalize ${statusColor(event.status)}`}
                    >
                      {event.status}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    {/* Type + mode */}
                    <div className="mb-3 flex flex-wrap gap-1.5">
                      <span className="badge-ui text-xs">
                        {event.event_type || "General"}
                      </span>
                      <span className="badge-ui text-xs">{event.mode}</span>
                    </div>

                    <h2 className="mb-1 text-lg font-bold leading-snug group-hover:text-violet-600 transition-colors">
                      {event.title}
                    </h2>

                    {clubName && (
                      <p className="mb-3 text-xs font-medium text-violet-600">
                        by {clubName}
                      </p>
                    )}

                    <p className="mb-4 line-clamp-2 text-sm leading-relaxed text-[var(--muted-foreground)]">
                      {event.description || "No description yet."}
                    </p>

                    {/* Meta row */}
                    <div className="mt-auto space-y-1.5 border-t border-[var(--border)] pt-4 text-xs text-[var(--muted-foreground)]">
                      <div className="flex items-center gap-1.5">
                        <span>📅</span>
                        <span>{formatDate(event.event_date)}</span>
                        {event.start_time && (
                          <span className="ml-1 text-[var(--muted-foreground)]">
                            · {event.start_time}
                          </span>
                        )}
                      </div>
                      {event.location && (
                        <div className="flex items-center gap-1.5">
                          <span>📍</span>
                          <span className="truncate">{event.location}</span>
                        </div>
                      )}
                      {event.max_capacity && (
                        <div className="flex items-center gap-1.5">
                          <span>👥</span>
                          <span>{event.max_capacity} spots</span>
                        </div>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

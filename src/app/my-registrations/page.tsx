import Link from "next/link";
import { redirect } from "next/navigation";
import SiteHeader from "@/components/site-header";
import { createClient } from "@/lib/supabase/server";

type RegistrationRow = {
  id: string;
  status: string;
  created_at: string;
  event: Array<{
    id: string;
    title: string;
    event_date: string;
    mode: string;
    event_type: string | null;
  }> | null;
};

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getEventEmoji(type: string | null) {
  const v = (type || "").toLowerCase();
  if (v.includes("competition")) return "⚡";
  if (v.includes("workshop")) return "📊";
  if (v.includes("conference")) return "🌍";
  if (v.includes("hackathon")) return "🚀";
  return "📅";
}

function statusStyle(status: string) {
  switch (status) {
    case "confirmed":
      return "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400";
    case "pending":
      return "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400";
    case "cancelled":
      return "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400";
    default:
      return "bg-[var(--accent)] text-[var(--accent-foreground)]";
  }
}

function statusIcon(status: string) {
  switch (status) {
    case "confirmed": return "✅";
    case "pending": return "⏳";
    case "cancelled": return "❌";
    default: return "📋";
  }
}

export default async function MyRegistrationsPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: registrations, error } = await supabase
    .from("event_registrations")
    .select(`
      id,
      status,
      created_at,
      event:events(id, title, event_date, mode, event_type)
    `)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const typedRegistrations = ((registrations || []) as any[]).map((item): RegistrationRow => ({
    id: item.id,
    status: item.status ?? "",
    created_at: item.created_at ?? "",
    event: Array.isArray(item.event) ? item.event : [],
  }));

  const confirmed = typedRegistrations.filter((r) => r.status === "confirmed").length;
  const pending = typedRegistrations.filter((r) => r.status === "pending").length;

  return (
    <div className="min-h-screen">
      <SiteHeader />

      <main className="container-app py-10">
        {/* Header */}
        <div className="mb-8">
          <div className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-4 py-1.5 text-sm font-semibold text-[var(--accent-foreground)] mb-4">
            <span>🎟️</span> My Activity
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight">
            My{" "}
            <span className="bg-gradient-to-r from-violet-600 to-blue-600 bg-clip-text text-transparent">
              Registrations
            </span>
          </h1>
          <p className="mt-2 text-[var(--muted-foreground)]">
            All events you have registered for.
          </p>
        </div>

        {/* Summary cards */}
        {typedRegistrations.length > 0 && (
          <div className="mb-8 grid gap-4 sm:grid-cols-3">
            <div className="card-ui p-5 text-center">
              <div className="mb-1 text-3xl">🎟️</div>
              <div className="text-3xl font-extrabold">{typedRegistrations.length}</div>
              <div className="mt-1 text-sm text-[var(--muted-foreground)]">Total</div>
            </div>
            <div className="card-ui p-5 text-center">
              <div className="mb-1 text-3xl">✅</div>
              <div className="text-3xl font-extrabold text-emerald-600">{confirmed}</div>
              <div className="mt-1 text-sm text-[var(--muted-foreground)]">Confirmed</div>
            </div>
            <div className="card-ui p-5 text-center">
              <div className="mb-1 text-3xl">⏳</div>
              <div className="text-3xl font-extrabold text-amber-600">{pending}</div>
              <div className="mt-1 text-sm text-[var(--muted-foreground)]">Pending</div>
            </div>
          </div>
        )}

        {/* Content */}
        {error ? (
          <div className="card-ui p-8 text-center">
            <div className="mb-3 text-4xl">⚠️</div>
            <p className="font-semibold">Could not load your registrations.</p>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">Please try again later.</p>
          </div>
        ) : typedRegistrations.length === 0 ? (
          <div className="card-ui p-12 text-center">
            <div className="mb-4 text-6xl">🎟️</div>
            <h2 className="text-2xl font-bold">No registrations yet</h2>
            <p className="mx-auto mt-2 max-w-sm text-[var(--muted-foreground)]">
              Browse upcoming events and register to get started.
            </p>
            <Link href="/events" className="btn-primary mt-6 inline-block text-sm px-6">
              Browse Events
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {typedRegistrations.map((registration) => {
              const event = registration.event?.[0];
              const emoji = getEventEmoji(event?.event_type ?? null);

              return (
                <div
                  key={registration.id}
                  className="card-ui flex flex-col gap-4 overflow-hidden p-0 transition hover:-translate-y-0.5 hover:shadow-lg md:flex-row"
                >
                  {/* Left accent */}
                  <div className="flex w-full shrink-0 items-center justify-center bg-gradient-to-br from-violet-600 to-blue-500 p-5 text-4xl md:w-20 md:rounded-none">
                    {emoji}
                  </div>

                  <div className="flex flex-1 flex-col justify-between gap-3 p-5 md:flex-row md:items-center">
                    <div className="flex-1">
                      <h2 className="text-lg font-bold">
                        {event?.title || "Unknown event"}
                      </h2>

                      <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-[var(--muted-foreground)]">
                        <span className="flex items-center gap-1">
                          📅 {event?.event_date ? formatDate(event.event_date) : "No date"}
                        </span>
                        {event?.mode && (
                          <span className="flex items-center gap-1">
                            📍 {event.mode}
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          🕒 Registered {formatDate(registration.created_at)}
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold capitalize ${statusStyle(registration.status)}`}
                      >
                        {statusIcon(registration.status)}
                        {registration.status}
                      </span>

                      {event?.id && (
                        <Link
                          href={`/events/${event.id}`}
                          className="btn-secondary text-xs px-4 py-2"
                        >
                          View →
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

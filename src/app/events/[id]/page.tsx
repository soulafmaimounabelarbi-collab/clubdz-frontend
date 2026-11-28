import Link from "next/link";
import { notFound } from "next/navigation";
import SiteHeader from "@/components/site-header";
import { createClient } from "@/lib/supabase/server";
import RegisterButton from "@/components/register-button";
type EventPageProps = {
  params: Promise<{
    id: string;
  }>;
};

type EventDetailsRow = {
  id: string;
  title: string;
  description: string | null;
  event_type: string | null;
  mode: string;
  location: string | null;
  event_date: string;
  start_time: string | null;
  end_time: string | null;
  max_capacity: number | null;
  status: string;
  image: string | null;
  registration_deadline: string | null;
  club: Array<{
    id: string;
    name: string;
    slug: string | null;
  }> | null;
};

function getEventEmoji(type: string | null) {
  const value = (type || "").toLowerCase();

  if (value.includes("competition")) return "⚡";
  if (value.includes("workshop")) return "📊";
  if (value.includes("conference")) return "🌍";
  if (value.includes("hackathon")) return "🚀";

  return "📅";
}

function getCoverClass(type: string | null) {
  const value = (type || "").toLowerCase();

  if (value.includes("competition")) return "from-violet-700 via-purple-600 to-blue-600";
  if (value.includes("workshop")) return "from-blue-700 via-cyan-600 to-indigo-600";
  if (value.includes("conference")) return "from-emerald-600 via-green-500 to-cyan-500";

  return "from-violet-700 via-purple-600 to-blue-600";
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function formatTimeRange(start: string | null, end: string | null) {
  if (!start && !end) return "Time not specified";
  if (start && end) return `${start} - ${end}`;
  return start || end || "Time not specified";
}

export default async function EventDetailPage({ params }: EventPageProps) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: event, error } = await supabase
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
      end_time,
      max_capacity,
      status,
      image,
      registration_deadline,
      club:clubs(id, name, slug)
    `)
    .eq("id", id)
    .is("deleted_at", null)
    .single();

  if (error || !event) {
    notFound();
  }

  const typedEvent = event as EventDetailsRow;
  const organizerClub = typedEvent.club?.[0] || null;
  const emoji = getEventEmoji(typedEvent.event_type);
  const coverClass = getCoverClass(typedEvent.event_type);

  return (
    <div className="min-h-screen">
      <SiteHeader />

      <main className="pb-16">
        <section
          className={`relative flex h-[260px] items-center justify-center bg-gradient-to-br ${coverClass}`}
        >
          <div className="absolute inset-0 bg-black/10" />
          <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
          <div className="absolute bottom-0 right-20 h-56 w-56 rounded-full bg-white/5" />

          <div className="relative text-7xl">{emoji}</div>
        </section>

        <div className="container-app mt-8">
          <div className="mb-8 flex flex-col gap-6 lg:flex-row lg:items-start">
            <div className="flex-1">
              <div className="mb-4 flex flex-wrap gap-2">
                <span className="badge-ui capitalize">{typedEvent.status}</span>
                <span className="badge-ui">{typedEvent.mode}</span>
                <span className="badge-ui">{typedEvent.event_type || "General Event"}</span>
              </div>

              <h1 className="mb-3 text-3xl font-extrabold md:text-4xl">
                {typedEvent.title}
              </h1>

              <p className="text-sm text-[var(--muted-foreground)]">
                Organized by{" "}
                {organizerClub ? (
                  <Link
                    href={`/clubs/${organizerClub.slug || organizerClub.id}`}
                    className="font-semibold text-violet-600"
                  >
                    {organizerClub.name}
                  </Link>
                ) : (
                  "Unknown club"
                )}
              </p>
            </div>

            <div className="card-ui w-full max-w-sm p-6">
              <div className="mb-5 text-center">
                <p className="text-3xl font-extrabold">
                  {typedEvent.max_capacity ?? "Open"}
                  <span className="ml-2 text-sm font-medium text-[var(--muted-foreground)]">
                    capacity
                  </span>
                </p>
              </div>

              <div className="mb-5 space-y-3 text-sm">
                <div className="flex gap-2">
                  <span>📅</span>
                  <span>{formatDate(typedEvent.event_date)}</span>
                </div>
                <div className="flex gap-2">
                  <span>⏰</span>
                  <span>{formatTimeRange(typedEvent.start_time, typedEvent.end_time)}</span>
                </div>
                <div className="flex gap-2">
                  <span>📍</span>
                  <span>{typedEvent.location || "No location"}</span>
                </div>
              </div>

              <RegisterButton eventId={typedEvent.id} />
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
            <div className="space-y-6">
              <section className="card-ui p-6">
                <h2 className="mb-4 text-2xl font-bold">About this event</h2>
                <p className="leading-7 text-[var(--muted-foreground)]">
                  {typedEvent.description || "No description yet."}
                </p>
              </section>

              <section className="card-ui p-6">
                <h2 className="mb-4 text-2xl font-bold">Organizer</h2>

                {organizerClub ? (
                  <Link
                    href={`/clubs/${organizerClub.slug || organizerClub.id}`}
                    className="block rounded-3xl border border-[var(--border)] bg-[var(--background)] p-4 transition hover:-translate-y-1"
                  >
                    <p className="text-lg font-bold">{organizerClub.name}</p>
                    <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                      View club details
                    </p>
                  </Link>
                ) : (
                  <div className="rounded-3xl border border-[var(--border)] bg-[var(--background)] p-4 text-sm text-[var(--muted-foreground)]">
                    No organizer club found.
                  </div>
                )}
              </section>
            </div>

            <div className="space-y-6">
              <section className="card-ui p-6">
                <h2 className="mb-4 text-xl font-bold">Event Summary</h2>

                <div className="space-y-3">
                  <div className="rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4">
                    <p className="text-sm font-semibold">Mode</p>
                    <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                      {typedEvent.mode}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4">
                    <p className="text-sm font-semibold">Type</p>
                    <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                      {typedEvent.event_type || "General Event"}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4">
                    <p className="text-sm font-semibold">Location</p>
                    <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                      {typedEvent.location || "No location"}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4">
                    <p className="text-sm font-semibold">Status</p>
                    <p className="mt-1 text-sm text-[var(--muted-foreground)] capitalize">
                      {typedEvent.status}
                    </p>
                  </div>
                </div>
              </section>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
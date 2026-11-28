import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("en-GB");
}

export default async function DashboardEventsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: club } = await supabase
    .from("clubs")
    .select("id")
    .eq("creator_id", user.id)
    .is("deleted_at", null)
    .single();

  const { data: events } = club
    ? await supabase
        .from("events")
        .select("id, title, event_type, mode, status, event_date, max_capacity")
        .eq("club_id", club.id)
        .is("deleted_at", null)
        .order("event_date", { ascending: false })
    : { data: [] };

  const statusColors: Record<string, string> = {
    upcoming: "text-emerald-500 bg-emerald-500/10",
    ongoing: "text-blue-500 bg-blue-500/10",
    cancelled: "text-red-500 bg-red-500/10",
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Events</h1>
        <Link
          href="/dashboard/events/create"
          className="rounded-full bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90"
        >
          + Create Event
        </Link>
      </div>
      <div className="space-y-3">
        {(events || []).map((e) => (
          <div key={e.id} className="card-ui flex items-center justify-between gap-4 p-4">
            <div>
              <p className="font-bold">{e.title}</p>
              <p className="text-xs text-[var(--muted-foreground)]">
                {formatDate(e.event_date)} · {e.mode} {e.max_capacity ? `· Max ${e.max_capacity}` : ""}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {e.event_type && <span className="badge-ui text-xs">{e.event_type}</span>}
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${statusColors[e.status] ?? "text-gray-400 bg-gray-400/10"}`}>
                ● {e.status}
              </span>
              <Link href={`/events/${e.id}`} className="rounded-lg border border-[var(--border)] px-3 py-1 text-xs font-semibold transition hover:bg-[var(--muted)]">
                View
              </Link>
            </div>
          </div>
        ))}
        {(events || []).length === 0 && (
          <div className="card-ui p-10 text-center">
            <p className="text-4xl mb-3">📅</p>
            <p className="text-[var(--muted-foreground)] text-sm">No events yet. Create your first event!</p>
          </div>
        )}
      </div>
    </div>
  );
}

import { createClient } from "@/lib/supabase/server";

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("en-GB");
}

export default async function AdminEventsPage() {
  const supabase = await createClient();
  const { data: events } = await supabase
    .from("events")
    .select(`id, title, event_type, mode, status, event_date, club:clubs(name)`)
    .is("deleted_at", null)
    .order("event_date", { ascending: false })
    .limit(50);

  const statusColors: Record<string, string> = {
    upcoming: "text-emerald-500 bg-emerald-500/10",
    ongoing: "text-blue-500 bg-blue-500/10",
    cancelled: "text-red-500 bg-red-500/10",
  };

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">All Events</h1>
      <div className="space-y-3">
        {(events || []).map((e) => (
          <div key={e.id} className="card-ui flex items-center justify-between gap-4 p-4">
            <div>
              <p className="font-bold">{e.title}</p>
              <p className="text-xs text-[var(--muted-foreground)]">
                {(e.club as any)?.[0]?.name || "—"} · {formatDate(e.event_date)} · {e.mode}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {e.event_type && (
                <span className="badge-ui text-xs">{e.event_type}</span>
              )}
              <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusColors[e.status] ?? "text-gray-400 bg-gray-400/10"}`}>
                ● {e.status}
              </span>
            </div>
          </div>
        ))}
        {(events || []).length === 0 && (
          <p className="text-[var(--muted-foreground)] text-sm">No events found.</p>
        )}
      </div>
    </div>
  );
}

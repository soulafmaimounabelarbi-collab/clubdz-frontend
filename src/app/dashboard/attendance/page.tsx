import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("en-GB");
}

const EVENT_STATUS_COLORS: Record<string, string> = {
  upcoming: "text-emerald-500 bg-emerald-500/10",
  ongoing:  "text-blue-500 bg-blue-500/10",
  cancelled:"text-red-500 bg-red-500/10",
};

const REG_STATUS_COLORS: Record<string, string> = {
  confirmed: "text-emerald-600 bg-emerald-500/10",
  pending:   "text-amber-600 bg-amber-500/10",
  cancelled: "text-red-500 bg-red-500/10",
};

export default async function DashboardAttendancePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: club } = await supabase
    .from("clubs")
    .select("id")
    .eq("creator_id", user.id)
    .is("deleted_at", null)
    .maybeSingle();

  if (!club) {
    return (
      <div>
        <h1 className="mb-6 text-2xl font-bold">Attendance</h1>
        <div className="card-ui p-10 text-center">
          <p className="text-4xl mb-3">🏛️</p>
          <p className="text-[var(--muted-foreground)] text-sm">Create your club first.</p>
          <a href="/dashboard/info" className="mt-4 inline-block rounded-full bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2 text-sm font-semibold text-white">
            Create Club
          </a>
        </div>
      </div>
    );
  }

  const { data: events } = await supabase
    .from("events")
    .select("id, title, event_date, status, max_capacity")
    .eq("club_id", club.id)
    .is("deleted_at", null)
    .order("event_date", { ascending: false });

  if (!events || events.length === 0) {
    return (
      <div>
        <h1 className="mb-6 text-2xl font-bold">Attendance</h1>
        <div className="card-ui p-10 text-center">
          <p className="text-4xl mb-3">📋</p>
          <p className="text-[var(--muted-foreground)] text-sm">No events yet. Create your first event!</p>
          <Link href="/dashboard/events/create" className="mt-4 inline-block rounded-full bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2 text-sm font-semibold text-white">
            Create Event
          </Link>
        </div>
      </div>
    );
  }

  const eventIds = events.map((e) => e.id);

  const { data: registrations } = await supabase
    .from("event_registrations")
    .select("id, event_id, status, user:profiles(first_name, last_name, email)")
    .in("event_id", eventIds);

  const regByEvent: Record<string, any[]> = {};
  for (const r of registrations || []) {
    if (!regByEvent[r.event_id]) regByEvent[r.event_id] = [];
    regByEvent[r.event_id].push(r);
  }

  const totalRegistrations = (registrations || []).length;

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Attendance</h1>
        <span className="rounded-full bg-violet-500/10 px-3 py-1 text-xs font-bold text-violet-600">
          {totalRegistrations} total registrations
        </span>
      </div>

      <div className="space-y-4">
        {events.map((event) => {
          const regs = regByEvent[event.id] || [];
          const confirmed = regs.filter((r) => r.status === "confirmed").length;

          return (
            <details key={event.id} className="card-ui overflow-hidden group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-4 transition hover:bg-[var(--muted)]">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-blue-600 text-base">
                    📅
                  </div>
                  <div>
                    <p className="font-bold leading-snug">{event.title}</p>
                    <p className="text-xs text-[var(--muted-foreground)]">{formatDate(event.event_date)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="rounded-full bg-violet-500/10 px-2.5 py-0.5 text-xs font-bold text-violet-600">
                    {confirmed} confirmed
                  </span>
                  <span className="rounded-full bg-[var(--accent)] px-2.5 py-0.5 text-xs font-semibold text-[var(--accent-foreground)]">
                    {regs.length} / {event.max_capacity ?? "∞"}
                  </span>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${EVENT_STATUS_COLORS[event.status] ?? "text-gray-400 bg-gray-400/10"}`}>
                    {event.status}
                  </span>
                  <span className="text-xs text-[var(--muted-foreground)]">▾</span>
                </div>
              </summary>

              {regs.length === 0 ? (
                <div className="border-t border-[var(--border)] px-4 py-6 text-center text-sm text-[var(--muted-foreground)]">
                  No registrations yet for this event.
                </div>
              ) : (
                <div className="border-t border-[var(--border)] divide-y divide-[var(--border)]">
                  {regs.map((r: any) => {
                    const u = Array.isArray(r.user) ? r.user[0] : r.user;
                    return (
                      <div key={r.id} className="flex items-center justify-between gap-3 px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-blue-600 text-xs font-bold text-white">
                            {u?.first_name?.[0]?.toUpperCase() ?? "?"}{u?.last_name?.[0]?.toUpperCase() ?? ""}
                          </div>
                          <div>
                            <p className="text-sm font-medium">{u?.first_name} {u?.last_name}</p>
                            <p className="text-xs text-[var(--muted-foreground)]">{u?.email || "—"}</p>
                          </div>
                        </div>
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${REG_STATUS_COLORS[r.status] ?? "text-gray-400 bg-gray-400/10"}`}>
                          {r.status}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </details>
          );
        })}
      </div>
    </div>
  );
}

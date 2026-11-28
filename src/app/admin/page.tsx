import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

type StatCard = {
  label: string;
  value: number | string;
  icon: string;
  change?: string;
  gradient: string;
};

export default async function AdminOverviewPage() {
  const supabase = await createClient();

  const [
    { count: clubsCount },
    { count: uniCount },
    { count: studentsCount },
    { count: eventsCount },
    { count: pendingCount },
    { data: clubsByStatus },
    { data: pendingClubs },
    { count: sponsorsCount },
  ] = await Promise.all([
    supabase.from("clubs").select("id", { count: "exact", head: true }).is("deleted_at", null),
    supabase.from("universities").select("id", { count: "exact", head: true }),
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "student"),
    supabase.from("events").select("id", { count: "exact", head: true }).is("deleted_at", null),
    supabase.from("clubs").select("id", { count: "exact", head: true }).eq("verification_status", "pending").is("deleted_at", null),
    supabase.from("clubs").select("verification_status").is("deleted_at", null),
    supabase.from("clubs").select("id, name, verification_status, created_at").eq("verification_status", "pending").is("deleted_at", null).limit(5),
    supabase.from("sponsors").select("id", { count: "exact", head: true }),
  ]);

  const stats: StatCard[] = [
    { label: "Total Clubs", value: clubsCount ?? 0, icon: "🏛️", change: "+5%", gradient: "from-violet-500 to-blue-500" },
    { label: "Universities", value: uniCount ?? 0, icon: "🎓", change: "+2%", gradient: "from-blue-500 to-cyan-500" },
    { label: "Students", value: (studentsCount ?? 0).toLocaleString(), icon: "👥", change: "+16%", gradient: "from-emerald-500 to-teal-500" },
    { label: "Events", value: eventsCount ?? 0, icon: "📅", change: "+8%", gradient: "from-orange-500 to-rose-500" },
    { label: "Pending Verif.", value: pendingCount ?? 0, icon: "⏳", gradient: "from-yellow-500 to-amber-500" },
    { label: "Sponsors", value: sponsorsCount ?? 0, icon: "💎", gradient: "from-purple-500 to-violet-600" },
  ];

  // Count clubs by status
  const statusMap: Record<string, number> = {};
  for (const c of clubsByStatus || []) {
    const s = c.verification_status || "unknown";
    statusMap[s] = (statusMap[s] || 0) + 1;
  }

  const statusColors: Record<string, string> = {
    approved: "bg-emerald-500",
    verified: "bg-emerald-500",
    pending: "bg-yellow-500",
    rejected: "bg-red-500",
  };

  return (
    <div>
      {/* Page header */}
      <div className="mb-8 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Platform Overview</h1>
        <span className="rounded-full bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-1.5 text-xs font-bold text-white">
          Super Admin
        </span>
      </div>

      {/* Stats grid */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map((stat) => (
          <div key={stat.label} className="card-ui relative overflow-hidden p-5">
            {/* change badge */}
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
        {/* Clubs by Status */}
        <div className="card-ui p-5">
          <h2 className="mb-4 font-bold">Clubs by Status</h2>
          {Object.keys(statusMap).length === 0 ? (
            <p className="text-sm text-[var(--muted-foreground)]">No data.</p>
          ) : (
            <div className="space-y-3">
              {Object.entries(statusMap).map(([status, count]) => (
                <div key={status} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${statusColors[status] ?? "bg-gray-400"}`}
                    />
                    <span className="rounded-full bg-[var(--accent)] px-2.5 py-0.5 text-xs font-semibold text-[var(--accent-foreground)] capitalize">
                      {status}
                    </span>
                  </div>
                  <span className="font-bold">{count}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pending Verifications */}
        <div className="card-ui p-5">
          <h2 className="mb-4 font-bold">Pending Verifications</h2>
          {!pendingClubs || pendingClubs.length === 0 ? (
            <p className="text-sm text-[var(--muted-foreground)]">No pending verifications.</p>
          ) : (
            <div className="space-y-3">
              {pendingClubs.map((club) => (
                <div key={club.id} className="flex items-center justify-between gap-3">
                  <span className="truncate font-medium text-sm">{club.name}</span>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="rounded-full bg-yellow-500/20 px-2.5 py-0.5 text-[10px] font-bold text-yellow-500">
                      ● pending
                    </span>
                    <Link
                      href={`/admin/verifications`}
                      className="rounded-lg bg-gradient-to-r from-violet-600 to-blue-600 px-3 py-1 text-xs font-semibold text-white transition hover:opacity-90"
                    >
                      Review
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

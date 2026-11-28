import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

export default async function AdminClubsPage() {
  const supabase = await createClient();
  const { data: clubs } = await supabase
    .from("clubs")
    .select(`id, name, category, verification_status, slug, created_at, university:universities(name)`)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  const statusColors: Record<string, string> = {
    approved: "text-emerald-500 bg-emerald-500/10",
    verified: "text-emerald-500 bg-emerald-500/10",
    pending: "text-yellow-500 bg-yellow-500/10",
    rejected: "text-red-500 bg-red-500/10",
  };

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">All Clubs</h1>
      <div className="space-y-3">
        {(clubs || []).map((club) => (
          <div key={club.id} className="card-ui flex items-center justify-between gap-4 p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-blue-600 text-lg">
                🏛️
              </div>
              <div>
                <p className="font-bold">{club.name}</p>
                <p className="text-xs text-[var(--muted-foreground)]">
                  {(club.university as any)?.[0]?.name || "—"} · {club.category || "General"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusColors[club.verification_status] ?? "text-gray-400 bg-gray-400/10"}`}>
                ● {club.verification_status}
              </span>
              <Link
                href={`/clubs/${club.slug || club.id}`}
                className="rounded-lg border border-[var(--border)] px-3 py-1 text-xs font-semibold transition hover:bg-[var(--muted)]"
              >
                View
              </Link>
            </div>
          </div>
        ))}
        {(clubs || []).length === 0 && (
          <p className="text-[var(--muted-foreground)] text-sm">No clubs found.</p>
        )}
      </div>
    </div>
  );
}

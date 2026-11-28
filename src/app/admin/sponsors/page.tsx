import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

export default async function AdminSponsorsPage() {
  const supabase = await createClient();
  const { data: sponsors } = await supabase
    .from("sponsors")
    .select("id, name, tier, description, email, website")
    .order("name");

  const tierColors: Record<string, string> = {
    platinum: "text-violet-500 bg-violet-500/10",
    gold: "text-yellow-500 bg-yellow-500/10",
    silver: "text-slate-400 bg-slate-400/10",
    bronze: "text-orange-500 bg-orange-500/10",
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Sponsors</h1>
        <Link
          href="/sponsors"
          className="rounded-full border border-[var(--border)] px-4 py-1.5 text-sm font-semibold transition hover:bg-[var(--muted)]"
        >
          Public page →
        </Link>
      </div>
      <div className="space-y-3">
        {(sponsors || []).map((s) => (
          <div key={s.id} className="card-ui flex items-center justify-between gap-4 p-4">
            <div>
              <p className="font-bold">{s.name}</p>
              {s.description && (
                <p className="text-xs text-[var(--muted-foreground)] line-clamp-1">{s.description}</p>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${tierColors[s.tier] ?? "text-gray-400 bg-gray-400/10"}`}>
                {s.tier}
              </span>
              {s.email && (
                <a href={`mailto:${s.email}`} className="text-xs text-[var(--muted-foreground)] hover:underline">
                  ✉️
                </a>
              )}
            </div>
          </div>
        ))}
        {(sponsors || []).length === 0 && (
          <div className="card-ui p-8 text-center">
            <p className="text-4xl mb-3">💎</p>
            <p className="text-[var(--muted-foreground)] text-sm">No sponsors yet. Add them via the Supabase dashboard.</p>
          </div>
        )}
      </div>
    </div>
  );
}

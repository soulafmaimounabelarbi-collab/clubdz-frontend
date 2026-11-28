import { createClient } from "@/lib/supabase/server";

const TIER_CONFIG: Record<string, { label: string; color: string; icon: string }> = {
  platinum: { label: "Platinum", color: "text-violet-500 bg-violet-500/10 border-violet-300 dark:border-violet-700", icon: "💎" },
  gold:     { label: "Gold",     color: "text-yellow-500 bg-yellow-500/10 border-yellow-300 dark:border-yellow-700", icon: "🥇" },
  silver:   { label: "Silver",   color: "text-slate-400 bg-slate-400/10 border-slate-300 dark:border-slate-600",    icon: "🥈" },
  bronze:   { label: "Bronze",   color: "text-orange-500 bg-orange-500/10 border-orange-300 dark:border-orange-700", icon: "🥉" },
};

const TIER_ORDER = ["platinum", "gold", "silver", "bronze"];

export default async function DashboardSponsorsPage() {
  const supabase = await createClient();

  const { data: sponsors, error } = await supabase
    .from("sponsors")
    .select("id, name, tier, description, email, website, logo")
    .order("name");

  const grouped: Record<string, typeof sponsors> = {};
  for (const tier of TIER_ORDER) grouped[tier] = [];

  for (const s of sponsors || []) {
    const t = (s.tier || "").toLowerCase();
    if (grouped[t]) grouped[t]!.push(s);
    else (grouped["bronze"] ??= [])!.push(s);
  }

  const hasAny = (sponsors || []).length > 0;

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Platform Sponsors</h1>
          <p className="mt-1 text-xs text-[var(--muted-foreground)]">
            Companies and organisations supporting the ClubDZ platform.
          </p>
        </div>
      </div>

      {error && (
        <div className="card-ui p-8 text-center">
          <p className="text-4xl mb-3">⚠️</p>
          <p className="text-sm text-[var(--muted-foreground)]">Could not load sponsors. Try again later.</p>
        </div>
      )}

      {!error && !hasAny && (
        <div className="card-ui p-10 text-center">
          <p className="text-4xl mb-3">💎</p>
          <p className="text-[var(--muted-foreground)] text-sm">No sponsors yet on the platform.</p>
        </div>
      )}

      {!error && hasAny && (
        <div className="space-y-8">
          {TIER_ORDER.map((tier) => {
            const list = grouped[tier] || [];
            if (list.length === 0) return null;
            const cfg = TIER_CONFIG[tier] ?? TIER_CONFIG.bronze;
            return (
              <section key={tier}>
                <div className="mb-4 flex items-center gap-2">
                  <span className="text-xl">{cfg.icon}</span>
                  <h2 className="font-bold">{cfg.label} Sponsors</h2>
                  <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${cfg.color}`}>
                    {list.length}
                  </span>
                </div>
                <div className="space-y-3">
                  {list.map((s: any) => (
                    <div key={s.id} className="card-ui flex items-center gap-4 p-4">
                      <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border text-xl ${cfg.color}`}>
                        {cfg.icon}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-bold">{s.name}</p>
                        {s.description && (
                          <p className="mt-0.5 line-clamp-1 text-xs text-[var(--muted-foreground)]">
                            {s.description}
                          </p>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {s.email && (
                          <a
                            href={`mailto:${s.email}`}
                            className="rounded-lg border border-[var(--border)] px-3 py-1 text-xs font-semibold transition hover:bg-[var(--muted)]"
                          >
                            ✉️ Email
                          </a>
                        )}
                        {s.website && (
                          <a
                            href={s.website.startsWith("http") ? s.website : `https://${s.website}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-lg border border-[var(--border)] px-3 py-1 text-xs font-semibold transition hover:bg-[var(--muted)]"
                          >
                            🌐 Website
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

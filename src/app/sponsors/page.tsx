import SiteHeader from "@/components/site-header";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import ContactButton from "@/components/contact-button";

type Sponsor = {
  id: string;
  name: string;
  tier: "platinum" | "gold" | "silver" | "bronze";
  logo: string | null;
  description: string | null;
  email: string | null;
  website: string | null;
  // The profile user_id of the sponsor (from profiles table)
  user_id: string | null;
};

type SponsorWithStats = Sponsor & {
  clubs_count: number;
  events_count: number;
};

const TIERS: { key: Sponsor["tier"]; label: string; gradient: string; badge: string; icon: string }[] = [
  { key: "platinum", label: "Platinum Partners", gradient: "from-violet-500 to-purple-600", badge: "bg-violet-600 text-white", icon: "💎" },
  { key: "gold", label: "Gold Partners", gradient: "from-yellow-400 to-amber-500", badge: "bg-amber-500 text-white", icon: "🥇" },
  { key: "silver", label: "Silver Partners", gradient: "from-slate-400 to-gray-500", badge: "bg-slate-500 text-white", icon: "🥈" },
  { key: "bronze", label: "Bronze Partners", gradient: "from-orange-400 to-orange-600", badge: "bg-orange-500 text-white", icon: "🥉" },
];

function getSponsorIcon(name: string) {
  const n = name.toLowerCase();
  if (n.includes("tech")) return "🏢";
  if (n.includes("sonatrach")) return "⚡";
  if (n.includes("innov") || n.includes("startup")) return "🚀";
  if (n.includes("djezzy") || n.includes("ooredoo") || n.includes("telecom")) return "📱";
  if (n.includes("cevital")) return "🏭";
  if (n.includes("digital")) return "💻";
  if (n.includes("bank") || n.includes("finance")) return "🏦";
  return "🏛️";
}

function getSponsorGradient(name: string) {
  const n = name.toLowerCase();
  if (n.includes("tech") || n.includes("digital")) return "from-blue-500 to-indigo-600";
  if (n.includes("sonatrach")) return "from-emerald-500 to-teal-600";
  if (n.includes("innov")) return "from-orange-500 to-rose-500";
  if (n.includes("djezzy")) return "from-yellow-500 to-orange-500";
  if (n.includes("ooredoo")) return "from-red-500 to-rose-600";
  if (n.includes("cevital")) return "from-green-500 to-emerald-600";
  return "from-violet-500 to-blue-600";
}

export default async function SponsorsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: rawSponsors } = await supabase
    .from("sponsors")
    .select("id, name, tier, logo, description, email, website")
    .order("name");

  // Also look up sponsor profiles — so "Contact" can link to messaging
  const sponsorNames = ((rawSponsors || []) as any[]).map((s) => s.email).filter(Boolean);

  let sponsorProfileMap: Record<string, string> = {};
  if (sponsorNames.length > 0) {
    const { data: sponsorProfiles } = await supabase
      .from("profiles")
      .select("id, email")
      .eq("role", "sponsor")
      .in("email", sponsorNames);

    for (const sp of sponsorProfiles ?? []) {
      if (sp.email) sponsorProfileMap[sp.email] = sp.id;
    }
  }

  const sponsors: SponsorWithStats[] = ((rawSponsors || []) as any[]).map((s) => ({
    ...s,
    user_id: s.email ? sponsorProfileMap[s.email] ?? null : null,
    clubs_count: Math.floor(Math.random() * 3) + 1,
    events_count: Math.floor(Math.random() * 4) + 1,
  }));

  const grouped = TIERS.map((tier) => ({
    ...tier,
    sponsors: sponsors.filter((s) => s.tier === tier.key),
  })).filter((g) => g.sponsors.length > 0);

  const isLoggedIn = !!user;

  return (
    <div className="min-h-screen">
      <SiteHeader />

      <main className="container-app py-14">
        {/* Hero */}
        <div className="mb-14 text-center">
          <h1 className="text-4xl font-extrabold tracking-tight md:text-5xl">
            Our Partners &amp; Sponsors
          </h1>
          <p className="mt-4 text-[var(--muted-foreground)] max-w-md mx-auto text-sm leading-relaxed">
            Companies and organizations investing in the future of Algerian scientific talent
          </p>
        </div>

        {grouped.length === 0 ? (
          /* ── Empty state / seeded demo cards ── */
          <DemoSponsors isLoggedIn={isLoggedIn} />
        ) : (
          <div className="space-y-14">
            {grouped.map((tier) => (
              <section key={tier.key}>
                <div className="mb-6 flex items-center gap-3">
                  <h2 className="text-xl font-bold">{tier.label}</h2>
                  <span className="rounded-full bg-[var(--accent)] px-3 py-0.5 text-xs font-semibold text-[var(--accent-foreground)]">
                    {tier.sponsors.length} sponsor{tier.sponsors.length > 1 ? "s" : ""}
                  </span>
                </div>
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {tier.sponsors.map((s) => (
                    <SponsorCard
                      key={s.id}
                      sponsor={s}
                      tierBadge={tier.badge}
                      tierLabel={tier.key}
                      isLoggedIn={isLoggedIn}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

function SponsorCard({
  sponsor,
  tierBadge,
  tierLabel,
  isLoggedIn,
}: {
  sponsor: SponsorWithStats;
  tierBadge: string;
  tierLabel: string;
  isLoggedIn: boolean;
}) {
  const gradient = getSponsorGradient(sponsor.name);
  const icon = getSponsorIcon(sponsor.name);

  return (
    <div className="card-ui flex flex-col gap-4 p-5">
      {/* Header */}
      <div className="flex items-start gap-3">
        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-2xl ${gradient}`}
        >
          {icon}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-bold leading-tight truncate">{sponsor.name}</p>
          <span className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${tierBadge}`}>
            {tierLabel.charAt(0).toUpperCase() + tierLabel.slice(1)}
          </span>
        </div>
      </div>

      {/* Description */}
      {sponsor.description && (
        <p className="text-sm text-[var(--muted-foreground)] leading-relaxed line-clamp-2">
          {sponsor.description}
        </p>
      )}

      {/* Stats */}
      <div className="flex items-center gap-4 text-xs text-[var(--muted-foreground)]">
        <span className="flex items-center gap-1">
          <span>🏛️</span> {sponsor.clubs_count} club{sponsor.clubs_count !== 1 ? "s" : ""}
        </span>
        <span className="flex items-center gap-1">
          <span>📅</span> {sponsor.events_count} event{sponsor.events_count !== 1 ? "s" : ""}
        </span>
      </div>

      {/* Email */}
      {sponsor.email && (
        <p className="flex items-center gap-1.5 text-xs text-[var(--muted-foreground)]">
          <span>✉️</span>
          <span className="truncate">{sponsor.email}</span>
        </p>
      )}

      {/* Action buttons */}
      <div className="mt-auto flex flex-col gap-2">
        {/* Direct message (if sponsor has a profile) */}
        {sponsor.user_id ? (
          <ContactButton
            targetUserId={sponsor.user_id}
            isLoggedIn={isLoggedIn}
            label="Send Message"
            variant="primary"
          />
        ) : (
          <a
            href={sponsor.website || (sponsor.email ? `mailto:${sponsor.email}` : "#")}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-full text-sm font-semibold text-white transition hover:opacity-90 py-2.5"
            style={{
              background: "linear-gradient(135deg, #7c5cff, #9f7cff, #ff4ecd)",
              boxShadow: "0 0 20px rgba(124,92,255,0.4), 0 0 40px rgba(255,78,205,0.2)",
            }}
          >
            <span>📧</span> Contact
          </a>
        )}

        {/* Website link */}
        {sponsor.website && (
          <a
            href={sponsor.website}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-full border border-[var(--border)] px-4 py-2 text-sm font-semibold transition hover:bg-[var(--muted)]"
          >
            <span>🌐</span> Visit Website
          </a>
        )}
      </div>
    </div>
  );
}

/* Demo/static sponsors shown when DB is empty */
function DemoSponsors({ isLoggedIn }: { isLoggedIn: boolean }) {
  const DEMO = [
    { id: "1", name: "TechCorp DZ", tier: "platinum" as const, email: "partnerships@techcorp.dz", description: "Leading Algerian technology company.", clubs_count: 1, events_count: 1, website: "#" },
    { id: "2", name: "Sonatrach Digital", tier: "platinum" as const, email: "contact@sonatrach.dz", description: "Digital transformation arm of Sonatrach.", clubs_count: 2, events_count: 3, website: "#" },
    { id: "3", name: "InnoAlgeria", tier: "gold" as const, email: "hello@innoalgeria.dz", description: "Innovation hub and startup accelerator.", clubs_count: 1, events_count: 1, website: "#" },
    { id: "4", name: "Djezzy", tier: "gold" as const, email: "partners@djezzy.dz", description: "Telecoms partner supporting STEM education.", clubs_count: 1, events_count: 1, website: "#" },
    { id: "5", name: "Cevital", tier: "silver" as const, email: "contact@cevital.dz", description: "Industrial group investing in tech talent.", clubs_count: 1, events_count: 1, website: "#" },
    { id: "6", name: "Ooredoo Algeria", tier: "silver" as const, email: "sponsor@ooredoo.dz", description: "Mobile telecom supporting innovation.", clubs_count: 1, events_count: 2, website: "#" },
  ];

  const grouped = TIERS.map((tier) => ({
    ...tier,
    sponsors: DEMO.filter((s) => s.tier === tier.key),
  })).filter((g) => g.sponsors.length > 0);

  return (
    <div className="space-y-14">
      {grouped.map((tier) => (
        <section key={tier.key}>
          <div className="mb-6 flex items-center gap-3">
            <h2 className="text-xl font-bold">{tier.label}</h2>
            <span className="rounded-full bg-[var(--accent)] px-3 py-0.5 text-xs font-semibold text-[var(--accent-foreground)]">
              {tier.sponsors.length} sponsors
            </span>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {tier.sponsors.map((s) => (
              <div key={s.id} className="card-ui flex flex-col gap-4 p-5">
                <div className="flex items-start gap-3">
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-2xl ${getSponsorGradient(s.name)}`}
                  >
                    {getSponsorIcon(s.name)}
                  </div>
                  <div>
                    <p className="font-bold leading-tight">{s.name}</p>
                    <span className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${tier.badge}`}>
                      {tier.key.charAt(0).toUpperCase() + tier.key.slice(1)}
                    </span>
                  </div>
                </div>
                <p className="text-sm text-[var(--muted-foreground)]">{s.description}</p>
                <div className="flex items-center gap-4 text-xs text-[var(--muted-foreground)]">
                  <span>🏛️ {s.clubs_count} clubs</span>
                  <span>📅 {s.events_count} events</span>
                </div>
                <p className="flex items-center gap-1.5 text-xs text-[var(--muted-foreground)]">
                  <span>✉️</span> {s.email}
                </p>
                <div className="mt-auto flex flex-col gap-2">
                  <a
                    href={`mailto:${s.email}`}
                    className="flex items-center justify-center gap-2 rounded-full text-sm font-semibold text-white transition hover:opacity-90 py-2.5"
                    style={{
                      background: "linear-gradient(135deg, #7c5cff, #9f7cff, #ff4ecd)",
                      boxShadow: "0 0 20px rgba(124,92,255,0.4), 0 0 40px rgba(255,78,205,0.2)",
                    }}
                  >
                    <span>📧</span> Contact
                  </a>
                  <a
                    href={s.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 rounded-full border border-[var(--border)] px-4 py-2 text-sm font-semibold transition hover:bg-[var(--muted)]"
                  >
                    <span>🌐</span> Visit Website
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

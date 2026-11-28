import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import SiteHeader from "@/components/site-header";
import Link from "next/link";
import {
  Gem, Building2, Calendar, Users, Mail,
  ExternalLink, Globe, ArrowRight,
} from "lucide-react";

function getInitials(first: string, last: string) {
  return `${first?.[0] ?? ""}${last?.[0] ?? ""}`.toUpperCase();
}

const TIER_STYLE: Record<string, string> = {
  platinum: "bg-violet-500/10 text-violet-700 border-violet-300",
  gold:     "bg-amber-500/10 text-amber-700 border-amber-300",
  silver:   "bg-slate-500/10 text-slate-600 border-slate-300",
  bronze:   "bg-orange-500/10 text-orange-700 border-orange-300",
};

export default async function SponsorPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("first_name, last_name, role, bio, email")
    .eq("id", user.id)
    .single();

  // Route guards
  if (!profile) redirect("/login");
  if (profile.role === "super_admin") redirect("/admin");
  if (profile.role === "club_admin") redirect("/dashboard");
  if (profile.role === "student") redirect("/student");
  if (profile.role !== "sponsor") redirect("/");

  const firstName = profile.first_name ?? "Sponsor";
  const lastName  = profile.last_name  ?? "";

  // Fetch platform stats visible to sponsors
  const [
    { count: clubCount },
    { count: eventCount },
    { count: studentCount },
    { data: recentClubs },
  ] = await Promise.all([
    supabase.from("clubs").select("id", { count: "exact", head: true }).is("deleted_at", null).eq("verification_status", "approved"),
    supabase.from("events").select("id", { count: "exact", head: true }).is("deleted_at", null),
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "student"),
    supabase.from("clubs").select("id, name, slug, category, university:universities(name)").is("deleted_at", null).eq("verification_status", "approved").order("created_at", { ascending: false }).limit(6),
  ]);

  const stats = [
    { label: "Verified Clubs",   value: clubCount    ?? 0, icon: <Building2 size={20} className="text-violet-600" /> },
    { label: "Total Events",     value: eventCount   ?? 0, icon: <Calendar  size={20} className="text-blue-600" />   },
    { label: "Student Members",  value: studentCount ?? 0, icon: <Users     size={20} className="text-emerald-600" /> },
  ];

  return (
    <div className="min-h-screen">
      <SiteHeader />

      <main className="container-app py-8">
        {/* Welcome header */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-xl font-bold text-white">
              {firstName ? getInitials(firstName, lastName) : <Gem size={24} />}
            </div>
            <div>
              <h1 className="text-2xl font-extrabold">
                Welcome, {firstName} {lastName}
              </h1>
              <p className="flex items-center gap-1.5 text-sm text-[var(--muted-foreground)]">
                <Gem size={14} className="text-amber-600" />
                Sponsor Account
              </p>
            </div>
          </div>
          <Link href="/profile/edit" className="btn-secondary shrink-0 text-sm">
            Edit Profile
          </Link>
        </div>

        {/* Platform reach stats */}
        <section className="mb-8 grid gap-4 sm:grid-cols-3">
          {stats.map((s) => (
            <div key={s.label} className="card-ui flex items-center gap-4 p-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--muted)]">
                {s.icon}
              </div>
              <div>
                <p className="text-2xl font-extrabold">{s.value.toLocaleString()}</p>
                <p className="text-xs text-[var(--muted-foreground)]">{s.label}</p>
              </div>
            </div>
          ))}
        </section>

        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          {/* Active clubs to explore */}
          <div className="card-ui p-6">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-bold">Explore Clubs</h2>
              <Link href="/clubs" className="flex items-center gap-1 text-sm font-semibold text-violet-600 hover:underline">
                View all <ArrowRight size={14} />
              </Link>
            </div>
            {!recentClubs || recentClubs.length === 0 ? (
              <p className="text-sm text-[var(--muted-foreground)]">No verified clubs yet.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {(recentClubs as any[]).map((club) => {
                  const uni = Array.isArray(club.university) ? club.university[0] : club.university;
                  return (
                    <Link
                      key={club.id}
                      href={`/clubs/${club.slug ?? club.id}`}
                      className="flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--background)] p-3 transition hover:bg-[var(--muted)]"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-blue-600">
                        <Building2 size={16} className="text-white" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold">{club.name}</p>
                        <p className="truncate text-xs text-[var(--muted-foreground)]">
                          {uni?.name ?? club.category ?? "Club"}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* Sidebar: sponsorship info + contact */}
          <div className="space-y-5">
            <div className="card-ui p-5">
              <h2 className="mb-3 font-bold">Sponsorship Tiers</h2>
              <div className="space-y-2">
                {(["platinum", "gold", "silver", "bronze"] as const).map((tier) => (
                  <div
                    key={tier}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold capitalize ${TIER_STYLE[tier]}`}
                  >
                    <span className="flex items-center gap-1.5">
                      <Gem size={13} /> {tier}
                    </span>
                    <span className="opacity-70">Contact admin</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="card-ui p-5">
              <h2 className="mb-3 font-bold">Quick Links</h2>
              <div className="space-y-2">
                {[
                  { href: "/clubs",  label: "Browse All Clubs",   Icon: Building2 },
                  { href: "/events", label: "Upcoming Events",    Icon: Calendar  },
                  { href: "/profile",label: "My Profile",         Icon: Users     },
                ].map(({ href, label, Icon }) => (
                  <Link
                    key={href}
                    href={href}
                    className="flex items-center gap-2.5 rounded-xl p-2.5 text-sm font-medium text-[var(--muted-foreground)] transition hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
                  >
                    <Icon size={15} /> {label}
                  </Link>
                ))}
              </div>
            </div>

            <div className="card-ui p-5">
              <h2 className="mb-2 font-bold">Become an Official Sponsor</h2>
              <p className="mb-4 text-sm text-[var(--muted-foreground)]">
                Contact the ClubDZ team to set up your official sponsorship package and get listed on the platform.
              </p>
              <a
                href="mailto:contact@clubdz.dz"
                className="flex items-center gap-2 rounded-xl border border-[var(--border)] px-3 py-2.5 text-sm font-semibold transition hover:bg-[var(--muted)]"
              >
                <Mail size={15} /> contact@clubdz.dz
              </a>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

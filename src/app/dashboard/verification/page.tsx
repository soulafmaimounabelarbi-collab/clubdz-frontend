import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

const STATUS_CONFIG: Record<string, {
  icon: string;
  title: string;
  desc: string;
  cardClass: string;
  badgeClass: string;
}> = {
  approved: {
    icon: "✅",
    title: "Club Verified",
    desc: "Your club has been approved and is publicly visible on ClubDZ.",
    cardClass: "border-emerald-300 bg-emerald-50 dark:border-emerald-700 dark:bg-emerald-950/20",
    badgeClass: "text-emerald-600 bg-emerald-500/10",
  },
  pending: {
    icon: "⏳",
    title: "Verification Pending",
    desc: "Your club is awaiting review by a platform administrator. This usually takes 1–3 business days.",
    cardClass: "border-yellow-300 bg-yellow-50 dark:border-yellow-700 dark:bg-yellow-950/20",
    badgeClass: "text-yellow-600 bg-yellow-500/10",
  },
  rejected: {
    icon: "❌",
    title: "Verification Rejected",
    desc: "Your club application was rejected. Please review your club information and resubmit.",
    cardClass: "border-red-300 bg-red-50 dark:border-red-700 dark:bg-red-950/20",
    badgeClass: "text-red-600 bg-red-500/10",
  },
};

export default async function DashboardVerificationPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: club } = await supabase
    .from("clubs")
    .select("id, name, slug, verification_status, created_at, updated_at")
    .eq("creator_id", user.id)
    .is("deleted_at", null)
    .maybeSingle();

  if (!club) {
    return (
      <div>
        <h1 className="mb-6 text-2xl font-bold">Verification</h1>
        <div className="card-ui p-10 text-center">
          <p className="text-4xl mb-3">🏛️</p>
          <p className="text-[var(--muted-foreground)] text-sm">
            You need to create a club profile before it can be verified.
          </p>
          <Link
            href="/dashboard/info"
            className="mt-4 inline-block rounded-full bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2 text-sm font-semibold text-white"
          >
            Create Club Profile
          </Link>
        </div>
      </div>
    );
  }

  const status = club.verification_status || "pending";
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.pending;

  const steps = [
    { label: "Club Profile Created", done: true, icon: "🏛️" },
    { label: "Submitted for Review", done: true, icon: "📋" },
    { label: "Admin Review", done: status !== "pending", icon: "🔍" },
    { label: "Verification Complete", done: status === "approved", icon: "✅" },
  ];

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Verification</h1>

      {/* Status banner */}
      <div className={`mb-6 rounded-2xl border p-6 ${cfg.cardClass}`}>
        <div className="flex items-start gap-4">
          <span className="text-4xl">{cfg.icon}</span>
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold">{cfg.title}</h2>
              <span className={`rounded-full px-3 py-0.5 text-xs font-bold capitalize ${cfg.badgeClass}`}>
                {status}
              </span>
            </div>
            <p className="mt-2 text-sm text-[var(--muted-foreground)]">{cfg.desc}</p>
            {status === "rejected" && (
              <Link
                href="/dashboard/info"
                className="mt-3 inline-block rounded-full bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-1.5 text-xs font-semibold text-white transition hover:opacity-90"
              >
                Update Club Info →
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Progress steps */}
      <div className="card-ui mb-6 p-5">
        <h2 className="mb-4 font-bold">Verification Progress</h2>
        <div className="space-y-3">
          {steps.map((step, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm ${step.done ? "bg-emerald-500 text-white" : "border-2 border-[var(--border)] text-[var(--muted-foreground)]"}`}>
                {step.done ? "✓" : i + 1}
              </div>
              <span className={`text-sm font-medium ${step.done ? "" : "text-[var(--muted-foreground)]"}`}>
                {step.label}
              </span>
              {step.done && <span className="text-xs">{step.icon}</span>}
            </div>
          ))}
        </div>
      </div>

      {/* Club details */}
      <div className="card-ui p-5">
        <h2 className="mb-4 font-bold">Club Details</h2>
        <div className="space-y-3">
          {[
            { label: "Club Name", value: club.name },
            { label: "Slug / URL", value: club.slug ? `/clubs/${club.slug}` : "Not set" },
            { label: "Status", value: status },
            { label: "Submitted", value: formatDate(club.created_at) },
            { label: "Last Updated", value: formatDate(club.updated_at) },
          ].map((row) => (
            <div key={row.label} className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-3">
              <span className="text-sm font-semibold">{row.label}</span>
              <span className="text-sm text-[var(--muted-foreground)] capitalize">{row.value}</span>
            </div>
          ))}
        </div>
        <div className="mt-4 flex gap-2">
          <Link
            href="/dashboard/info"
            className="rounded-xl border border-[var(--border)] px-4 py-2 text-sm font-semibold transition hover:bg-[var(--muted)]"
          >
            Edit Club Info
          </Link>
          {club.slug && (
            <Link
              href={`/clubs/${club.slug}`}
              className="rounded-xl border border-[var(--border)] px-4 py-2 text-sm font-semibold transition hover:bg-[var(--muted)]"
            >
              View Public Page →
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

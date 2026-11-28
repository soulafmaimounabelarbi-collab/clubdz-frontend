import { notFound } from "next/navigation";
import SiteHeader from "@/components/site-header";
import { createClient } from "@/lib/supabase/server";
import { Calendar, Users, CheckCircle2, XCircle, Clock, GraduationCap, Building2 } from "lucide-react";
import JoinButton from "./join-button";
import ClubTabs from "./club-tabs";
import ShareButton from "./share-button";
import ContactButton from "@/components/contact-button";

type ClubPageProps = { params: Promise<{ slug: string }> };

function getCoverClass(category: string | null) {
  const v = (category || "").toLowerCase();
  if (v.includes("tech")) return "from-violet-700 via-purple-600 to-blue-600";
  if (v.includes("environment")) return "from-emerald-600 via-green-500 to-cyan-500";
  if (v.includes("biology")) return "from-fuchsia-600 via-purple-500 to-pink-500";
  if (v.includes("software")) return "from-blue-700 via-cyan-600 to-indigo-600";
  if (v.includes("astronomy")) return "from-slate-800 via-indigo-700 to-blue-600";
  if (v.includes("chem")) return "from-amber-600 via-orange-500 to-red-500";
  return "from-violet-700 via-purple-600 to-blue-600";
}

export default async function ClubDetailPage({ params }: ClubPageProps) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();

  // NOTE: add logo_url, cover_image_url here once the DB columns exist:
  //   ALTER TABLE clubs ADD COLUMN IF NOT EXISTS logo_url text;
  //   ALTER TABLE clubs ADD COLUMN IF NOT EXISTS cover_image_url text;
  const SELECT_FIELDS = `id, name, slug, short_description, description, category, foundation_date, verification_status, university_id, creator_id, university:universities(name)`;

  let { data: club } = await supabase
    .from("clubs")
    .select(SELECT_FIELDS)
    .eq("slug", slug)
    .is("deleted_at", null)
    .maybeSingle();

  if (!club) {
    const { data: clubById } = await supabase
      .from("clubs")
      .select(SELECT_FIELDS)
      .eq("id", slug)
      .is("deleted_at", null)
      .maybeSingle();
    club = clubById;
  }

  if (!club) notFound();

  const universityName = (club.university as any)?.[0]?.name ?? (club.university as any)?.name ?? null;

  const [
    { data: eventsRaw },
    { data: membersRaw },
    membershipResult,
    { data: contactsRaw },
    { data: collabsRaw },
  ] = await Promise.all([
    supabase
      .from("events")
      .select("id, title, event_date, mode")
      .eq("club_id", club.id)
      .is("deleted_at", null)
      .order("event_date", { ascending: true })
      .limit(10),
    supabase
      .from("club_members")
      .select("id, role, user:profiles(first_name, last_name)")
      .eq("club_id", club.id)
      .eq("status", "approved"),
    user
      ? supabase
          .from("club_members")
          .select("id, status")
          .eq("club_id", club.id)
          .eq("user_id", user.id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    supabase
      .from("club_contacts")
      .select("id, type, label, value")
      .eq("club_id", club.id)
      .order("created_at", { ascending: true }),
    supabase
      .from("club_collaborations")
      .select("id, partner_name, description, status, start_date, end_date")
      .eq("club_id", club.id)
      .order("created_at", { ascending: false }),
  ]);

  const events = (eventsRaw || []).map((e: any) => ({
    id: e.id,
    title: e.title,
    event_date: e.event_date,
    mode: e.mode,
  }));

  const members = (membersRaw || []).map((m: any) => ({
    id: m.id,
    role: m.role,
    user: Array.isArray(m.user) ? m.user[0] ?? null : m.user ?? null,
  }));

  const contacts = (contactsRaw || []).map((c: any) => ({
    id: c.id,
    type: c.type,
    label: c.label,
    value: c.value,
  }));

  const collabs = (collabsRaw || []).map((c: any) => ({
    id: c.id,
    partner_name: c.partner_name,
    description: c.description,
    status: c.status,
    start_date: c.start_date,
    end_date: c.end_date,
  }));

  const membershipStatus = membershipResult.data?.status ?? null;
  const isMember = membershipStatus === "approved";
  const isPendingMember = membershipStatus === "pending";

  const coverClass = getCoverClass(club.category);
  const logoUrl: string | null = (club as any).logo_url ?? null;
  const coverImageUrl: string | null = (club as any).cover_image_url ?? null;

  const statusIcon =
    club.verification_status === "approved" ? (
      <CheckCircle2 size={18} className="text-emerald-600" />
    ) : club.verification_status === "rejected" ? (
      <XCircle size={18} className="text-red-500" />
    ) : (
      <Clock size={18} className="text-amber-500" />
    );

  const statusLabel =
    club.verification_status === "approved"
      ? "Verified"
      : club.verification_status === "rejected"
      ? "Rejected"
      : "Pending";

  const stats = [
    { label: "Events", value: String(events.length), icon: <Calendar size={20} className="text-violet-600" /> },
    { label: "Members", value: String(members.length), icon: <Users size={20} className="text-blue-600" /> },
    { label: "Status", value: statusLabel, icon: statusIcon },
    {
      label: "University",
      value: universityName ?? "Not set",
      icon: <GraduationCap size={20} className="text-emerald-600" />,
    },
  ];

  return (
    <div className="min-h-screen">
      <SiteHeader />

      <main className="pb-16">
        {/* Cover */}
        <section className={`relative h-[220px] overflow-hidden md:h-[280px] bg-gradient-to-br ${coverClass}`}>
          {coverImageUrl ? (
            <img
              src={coverImageUrl}
              alt="Club cover"
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : (
            <>
              <div className="absolute inset-0 bg-black/10" />
              <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
              <div className="absolute bottom-0 right-20 h-56 w-56 rounded-full bg-white/5" />
            </>
          )}
          <div className="absolute bottom-0 left-0 right-0 h-20 bg-gradient-to-t from-black/40 to-transparent" />
        </section>

        <div className="container-app">
          {/* Club header */}
          <div className="-mt-14 mb-8 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div className="flex items-end gap-4">
              <div className="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-[1.75rem] border-4 border-[var(--background)] bg-white shadow-xl dark:bg-[var(--card)]">
                {logoUrl ? (
                  <img
                    src={logoUrl}
                    alt={`${club.name} logo`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Building2 size={40} className="text-[var(--muted-foreground)]" />
                )}
              </div>
              <div className="pb-1">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <h1 className="text-3xl font-extrabold md:text-4xl">{club.name}</h1>
                  {club.verification_status === "approved" && (
                    <span className="badge-ui flex items-center gap-1">
                      <CheckCircle2 size={12} className="text-emerald-600" /> Verified
                    </span>
                  )}
                </div>
                <p className="flex items-center gap-1.5 text-sm text-[var(--muted-foreground)]">
                  <GraduationCap size={14} className="shrink-0" />
                  {universityName ?? "University not set"}
                  {club.foundation_date ? ` · Founded ${club.foundation_date}` : ""}
                  {" · "}{club.category || "General"}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-start gap-3">
              <JoinButton
                clubId={club.id}
                slug={slug}
                isMember={isMember}
                isPendingMember={isPendingMember}
                isLoggedIn={!!user}
              />
              <ContactButton
                targetUserId={club.creator_id}
                isLoggedIn={!!user}
                label="Contact Club"
                variant="outline"
              />
              <ShareButton />
            </div>
          </div>

          {/* Short description */}
          <p className="mb-8 max-w-3xl text-base leading-7 text-[var(--muted-foreground)]">
            {club.short_description || "No short description yet."}
          </p>

          {/* Stats */}
          <section className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((item) => (
              <div key={item.label} className="card-ui flex items-center gap-4 p-5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--muted)]">
                  {item.icon}
                </div>
                <div className="min-w-0">
                  <div className="truncate text-xl font-extrabold">{item.value}</div>
                  <div className="text-xs text-[var(--muted-foreground)]">{item.label}</div>
                </div>
              </div>
            ))}
          </section>

          {/* Tabs + content */}
          <div className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
            <ClubTabs
              description={club.description}
              events={events}
              members={members}
              contacts={contacts}
              collabs={collabs}
            />

            {/* Sidebar summary */}
            <div className="space-y-6">
              <div className="card-ui p-6">
                <h2 className="mb-4 text-xl font-bold">Club Summary</h2>
                <div className="space-y-3">
                  {[
                    { label: "University", value: universityName ?? "Not set" },
                    { label: "Category", value: club.category || "General" },
                    { label: "Verification", value: statusLabel },
                    { label: "Members", value: `${members.length} member${members.length !== 1 ? "s" : ""}` },
                  ].map((item) => (
                    <div key={item.label} className="rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4">
                      <p className="text-sm font-semibold">{item.label}</p>
                      <p className="mt-1 text-sm text-[var(--muted-foreground)]">{item.value}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

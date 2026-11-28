import Link from "next/link";
import SiteHeader from "@/components/site-header";
import { createClient } from "@/lib/supabase/server";

type ClubRow = {
  id: string;
  name: string;
  slug: string | null;
  short_description: string | null;
  category: string | null;
  verification_status: string;
  university: Array<{ name: string }> | null;
};

function getEmoji(category: string | null) {
  const v = (category || "").toLowerCase();
  if (v.includes("tech")) return "🤖";
  if (v.includes("environment")) return "🌱";
  if (v.includes("biology")) return "🔬";
  if (v.includes("software")) return "💻";
  if (v.includes("astronomy")) return "🔭";
  if (v.includes("chem")) return "⚗️";
  if (v.includes("robotic")) return "🦾";
  if (v.includes("math")) return "📐";
  if (v.includes("physics")) return "⚛️";
  return "🏛️";
}

function getGradient(index: number) {
  const gradients = [
    "from-violet-700 to-blue-500",
    "from-emerald-600 to-cyan-500",
    "from-fuchsia-600 to-violet-500",
    "from-orange-500 to-rose-500",
    "from-blue-600 to-indigo-500",
    "from-teal-600 to-emerald-500",
  ];
  return gradients[index % gradients.length];
}

export default async function ClubsPage() {
  const supabase = await createClient();

  const { data: clubs, error } = await supabase
    .from("clubs")
    .select(`
      id,
      name,
      slug,
      short_description,
      category,
      verification_status,
      university:universities(name)
    `)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  const typedClubs: ClubRow[] = ((clubs || []) as any[]).map((club) => ({
    id: club.id,
    name: club.name,
    slug: club.slug,
    short_description: club.short_description,
    category: club.category,
    verification_status: club.verification_status,
    university: Array.isArray(club.university) ? club.university : [],
  }));

  return (
    <div className="min-h-screen">
      <SiteHeader />

      <main className="container-app py-10">
        {/* Page header */}
        <div className="mb-10">
          <div className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-4 py-1.5 text-sm font-semibold text-[var(--accent-foreground)] mb-4">
            <span>🏛️</span> Directory
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight">
            Discover{" "}
            <span className="bg-gradient-to-r from-violet-600 to-blue-600 bg-clip-text text-transparent">
              Clubs
            </span>
          </h1>
          <p className="mt-3 max-w-2xl text-[var(--muted-foreground)]">
            Find scientific clubs from Algerian universities and join communities
            that match your passion.
          </p>
        </div>

        {error ? (
          <div className="card-ui p-8 text-center">
            <p className="text-[var(--muted-foreground)]">Could not load clubs. Please try again later.</p>
          </div>
        ) : typedClubs.length === 0 ? (
          <div className="card-ui p-12 text-center">
            <div className="mb-4 text-5xl">📭</div>
            <h2 className="text-2xl font-bold">No clubs found</h2>
            <p className="mt-2 text-[var(--muted-foreground)]">
              Add seed data in Supabase, then refresh this page.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {typedClubs.map((club, index) => {
              const universityName = club.university?.[0]?.name || "Unknown university";

              return (
                <div
                  key={club.id}
                  className="card-ui group flex flex-col overflow-hidden transition hover:-translate-y-1 hover:shadow-lg"
                >
                  {/* Color banner */}
                  <div
                    className={`relative flex h-24 items-center justify-center bg-gradient-to-br text-5xl ${getGradient(index)}`}
                  >
                    <div className="absolute inset-0 bg-black/10" />
                    <div className="absolute -right-4 -top-4 h-20 w-20 rounded-full bg-white/10" />
                    <span className="relative">{getEmoji(club.category)}</span>

                    {/* Verified badge */}
                    {club.verification_status === "approved" && (
                      <span className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-sm shadow">
                        ✅
                      </span>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <div className="mb-3 flex flex-wrap gap-1.5">
                      <span className="badge-ui text-xs">
                        {club.category || "General"}
                      </span>
                    </div>

                    <h2 className="mb-1 text-lg font-bold leading-snug group-hover:text-violet-600 transition-colors">
                      {club.name}
                    </h2>

                    <p className="mb-3 text-xs font-medium text-[var(--muted-foreground)]">
                      🎓 {universityName}
                    </p>

                    <p className="mb-5 line-clamp-2 min-h-[40px] text-sm leading-relaxed text-[var(--muted-foreground)]">
                      {club.short_description || "No description yet."}
                    </p>

                    <Link
                      href={`/clubs/${club.slug || club.id}`}
                      className="btn-primary mt-auto block w-full text-center text-sm"
                    >
                      View Club
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

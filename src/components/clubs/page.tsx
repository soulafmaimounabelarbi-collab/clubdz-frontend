import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function ClubsPage() {
  const supabase = await createClient();

  const { data: clubs, error } = await supabase
    .from("clubs")
    .select(`
      id,
      name,
      short_description,
      description,
      logo,
      category,
      verification_status,
      slug,
      universities (
        id,
        name,
        city
      )
    `)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  if (error) {
    return (
      <main className="min-h-screen bg-[#f8f7ff] px-4 py-10">
        <div className="mx-auto max-w-6xl rounded-[24px] border border-red-200 bg-white p-6 text-red-500 shadow-sm">
          Error loading clubs: {error.message}
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f8f7ff] pb-16">
      <section className="mx-auto max-w-6xl px-4 py-8 md:px-6">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold tracking-tight text-[#0d0b1e] md:text-4xl">
            Discover Clubs
          </h1>
          <p className="mt-2 text-sm text-[#7b789a] md:text-base">
            Explore Algerian university scientific clubs and join their communities.
          </p>
        </div>

        {/* Empty state */}
        {!clubs || clubs.length === 0 ? (
          <div className="rounded-[24px] border border-[#eeedf6] bg-white p-10 text-center shadow-sm">
            <div className="mb-3 text-5xl">🏛</div>
            <h2 className="mb-2 text-2xl font-bold text-[#0d0b1e]">
              No clubs found
            </h2>
            <p className="text-sm text-[#7b789a]">
              There are no clubs available yet.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {clubs.map((club: any) => {
              const university = Array.isArray(club.universities)
                ? club.universities[0]
                : club.universities;

              return (
                <Link
                  key={club.id}
                  href={`/clubs/${club.id}`}
                  className="group block rounded-[24px] border border-[#eeedf6] bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                >
                  {/* Logo */}
                  <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-[20px] bg-gradient-to-br from-[#f0f0ff] to-[#e4e1ff] text-2xl shadow-sm">
                    {club.logo ? (
                      <img
                        src={club.logo}
                        alt={club.name}
                        className="h-12 w-12 rounded-2xl object-cover"
                      />
                    ) : (
                      <span>🏛</span>
                    )}
                  </div>

                  {/* Title */}
                  <div className="mb-2 flex items-center gap-2">
                    <h2 className="line-clamp-1 text-lg font-bold text-[#0d0b1e]">
                      {club.name}
                    </h2>

                    {club.verification_status === "verified" && (
                      <span className="rounded-full border border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-950/30 px-2 py-0.5 text-[10px] font-semibold text-green-700 dark:text-green-400">
                        Verified
                      </span>
                    )}
                  </div>

                  {/* University */}
                  <p className="mb-3 text-sm text-[#7b789a]">
                    🎓 {university?.name || "Unknown University"}
                  </p>

                  {/* Category */}
                  <div className="mb-4">
                    <span className="rounded-full border border-[#ccc8ff] bg-[#f0f0ff] px-3 py-1 text-xs font-semibold text-[#5e2dd1]">
                      {club.category || "Scientific Club"}
                    </span>
                  </div>

                  {/* Description */}
                  <p className="line-clamp-3 text-sm leading-6 text-[#4a4669]">
                    {club.short_description ||
                      club.description ||
                      "No description available for this club yet."}
                  </p>

                  {/* Footer */}
                  <div className="mt-5 border-t border-[#f1f0fe] pt-4 text-sm font-medium text-[#5e2dd1]">
                    View club →
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

async function updateVerification(clubId: string, status: string) {
  "use server";
  const supabase = await createClient();
  await supabase.from("clubs").update({ verification_status: status }).eq("id", clubId);
  revalidatePath("/admin/verifications");
  revalidatePath("/admin");
}

export default async function VerificationsPage() {
  const supabase = await createClient();

  const { data: clubs } = await supabase
    .from("clubs")
    .select(`id, name, category, created_at, verification_status, university:universities(name)`)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  const pending = (clubs || []).filter((c) => c.verification_status === "pending");
  const others = (clubs || []).filter((c) => c.verification_status !== "pending");

  const statusColors: Record<string, string> = {
    approved: "text-emerald-500 bg-emerald-500/10",
    verified: "text-emerald-500 bg-emerald-500/10",
    pending: "text-yellow-500 bg-yellow-500/10",
    rejected: "text-red-500 bg-red-500/10",
  };

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Verifications</h1>

      {pending.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-4 text-base font-bold text-yellow-500">
            Pending ({pending.length})
          </h2>
          <div className="space-y-3">
            {pending.map((club) => (
              <div key={club.id} className="card-ui flex items-center justify-between gap-4 p-4">
                <div>
                  <p className="font-bold">{club.name}</p>
                  <p className="text-xs text-[var(--muted-foreground)]">
                    {(club.university as any)?.[0]?.name || "Unknown university"} · {club.category || "General"}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <form action={updateVerification.bind(null, club.id, "approved")}>
                    <button
                      type="submit"
                      className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                    >
                      ✅ Approve
                    </button>
                  </form>
                  <form action={updateVerification.bind(null, club.id, "rejected")}>
                    <button
                      type="submit"
                      className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700"
                    >
                      ❌ Reject
                    </button>
                  </form>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-4 text-base font-bold">All Clubs</h2>
        <div className="space-y-3">
          {others.map((club) => (
            <div key={club.id} className="card-ui flex items-center justify-between gap-4 p-4">
              <div>
                <p className="font-bold">{club.name}</p>
                <p className="text-xs text-[var(--muted-foreground)]">
                  {(club.university as any)?.[0]?.name || "Unknown university"} · {club.category || "General"}
                </p>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusColors[club.verification_status] ?? "text-gray-400 bg-gray-400/10"}`}
              >
                ● {club.verification_status}
              </span>
            </div>
          ))}
          {others.length === 0 && pending.length === 0 && (
            <p className="text-[var(--muted-foreground)] text-sm">No clubs found.</p>
          )}
        </div>
      </section>
    </div>
  );
}

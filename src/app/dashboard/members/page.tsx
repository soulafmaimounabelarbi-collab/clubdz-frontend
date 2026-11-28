import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

function getInitials(first: string, last: string) {
  return `${first?.[0] ?? ""}${last?.[0] ?? ""}`.toUpperCase();
}

const ROLE_COLORS: Record<string, string> = {
  president: "text-violet-500 bg-violet-500/10",
  treasurer: "text-blue-500 bg-blue-500/10",
  secretary: "text-teal-500 bg-teal-500/10",
  member: "text-[var(--muted-foreground)] bg-[var(--accent)]",
};

async function approveMember(memberId: string) {
  "use server";
  const supabase = await createClient();
  await supabase.from("club_members").update({ status: "approved" }).eq("id", memberId);
  revalidatePath("/dashboard/members");
}

async function rejectMember(memberId: string) {
  "use server";
  const supabase = await createClient();
  await supabase.from("club_members").delete().eq("id", memberId);
  revalidatePath("/dashboard/members");
}

export default async function DashboardMembersPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: club } = await supabase
    .from("clubs")
    .select("id")
    .eq("creator_id", user.id)
    .is("deleted_at", null)
    .single();

  const { data: members } = club
    ? await supabase
        .from("club_members")
        .select(`id, role, status, joined_at, user:profiles(first_name, last_name, email, profile_picture)`)
        .eq("club_id", club.id)
        .order("joined_at", { ascending: false })
    : { data: [] };

  const pendingCount = (members || []).filter((m: any) => m.status === "pending").length;

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold">Members</h1>
          {pendingCount > 0 && (
            <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-xs font-bold text-amber-600">
              {pendingCount} pending
            </span>
          )}
        </div>
        <span className="badge-ui">{(members || []).length} total</span>
      </div>
      <div className="space-y-3">
        {(members || []).map((m: any) => {
          const p = Array.isArray(m.user) ? m.user[0] : m.user;
          const role = (m.role || "member").toLowerCase();
          const isPending = m.status === "pending";
          return (
            <div key={m.id} className={`card-ui flex items-center justify-between gap-4 p-4 ${isPending ? "border-amber-300/50 dark:border-amber-700/50" : ""}`}>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-blue-600 text-sm font-bold text-white">
                  {getInitials(p?.first_name ?? "?", p?.last_name ?? "")}
                </div>
                <div>
                  <p className="font-bold">{p?.first_name} {p?.last_name}</p>
                  <p className="text-xs text-[var(--muted-foreground)]">{p?.email || "—"}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {isPending ? (
                  <>
                    <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-700 capitalize dark:bg-amber-900/30 dark:text-amber-400">
                      pending
                    </span>
                    <form action={approveMember.bind(null, m.id)}>
                      <button
                        type="submit"
                        className="rounded-lg bg-emerald-500/10 border border-emerald-400/30 px-3 py-1 text-xs font-semibold text-emerald-600 transition hover:bg-emerald-500/20"
                      >
                        Approve
                      </button>
                    </form>
                    <form action={rejectMember.bind(null, m.id)}>
                      <button
                        type="submit"
                        className="rounded-lg bg-red-500/10 border border-red-400/30 px-3 py-1 text-xs font-semibold text-red-500 transition hover:bg-red-500/20"
                      >
                        Reject
                      </button>
                    </form>
                  </>
                ) : (
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${ROLE_COLORS[role] ?? ROLE_COLORS.member}`}>
                    {m.role}
                  </span>
                )}
              </div>
            </div>
          );
        })}
        {(members || []).length === 0 && (
          <div className="card-ui p-10 text-center">
            <p className="text-4xl mb-3">👥</p>
            <p className="text-[var(--muted-foreground)] text-sm">No members yet.</p>
          </div>
        )}
      </div>
    </div>
  );
}

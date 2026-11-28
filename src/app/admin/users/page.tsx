import { createClient } from "@/lib/supabase/server";

export default async function AdminUsersPage() {
  const supabase = await createClient();
  const { data: users } = await supabase
    .from("profiles")
    .select(`id, first_name, last_name, email, role, created_at, university:universities(name)`)
    .order("created_at", { ascending: false })
    .limit(50);

  const roleColors: Record<string, string> = {
    super_admin: "text-violet-500 bg-violet-500/10",
    club_admin: "text-blue-500 bg-blue-500/10",
    student: "text-emerald-500 bg-emerald-500/10",
  };

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Users</h1>
      <div className="space-y-3">
        {(users || []).map((u) => (
          <div key={u.id} className="card-ui flex items-center justify-between gap-4 p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-blue-600 text-sm font-bold text-white">
                {u.first_name?.[0]?.toUpperCase() ?? "?"}{u.last_name?.[0]?.toUpperCase() ?? ""}
              </div>
              <div>
                <p className="font-bold">{u.first_name} {u.last_name}</p>
                <p className="text-xs text-[var(--muted-foreground)]">
                  {u.email || "—"} · {(u.university as any)?.[0]?.name || "No university"}
                </p>
              </div>
            </div>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${roleColors[u.role] ?? "text-gray-400 bg-gray-400/10"}`}>
              {u.role.replace("_", " ")}
            </span>
          </div>
        ))}
        {(users || []).length === 0 && (
          <p className="text-[var(--muted-foreground)] text-sm">No users found.</p>
        )}
      </div>
    </div>
  );
}

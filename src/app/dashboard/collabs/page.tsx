"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Collab = {
  id: string;
  partner_name: string;
  description: string | null;
  status: string;
  start_date: string | null;
  end_date: string | null;
  created_at: string;
};

const STATUS_CONFIG: Record<string, { label: string; bg: string; text: string }> = {
  active:   { label: "Active",    bg: "bg-emerald-500/20", text: "text-emerald-600" },
  past:     { label: "Past",      bg: "bg-gray-500/20",    text: "text-gray-500"    },
  upcoming: { label: "Upcoming",  bg: "bg-blue-500/20",    text: "text-blue-600"    },
};

export default function DashboardCollabsPage() {
  const router = useRouter();
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [clubId, setClubId] = useState<string | null>(null);
  const [collabs, setCollabs] = useState<Collab[]>([]);
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    partner_name: "",
    description: "",
    status: "active",
    start_date: "",
    end_date: "",
  });

  function setF(key: keyof typeof form, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function load() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.push("/login"); return; }

    const { data: club } = await supabase
      .from("clubs").select("id").eq("creator_id", user.id).is("deleted_at", null).maybeSingle();

    if (!club) { setLoading(false); return; }
    setClubId(club.id);

    const { data } = await supabase
      .from("club_collaborations")
      .select("id, partner_name, description, status, start_date, end_date, created_at")
      .eq("club_id", club.id)
      .order("created_at", { ascending: false });

    setCollabs(data ?? []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!form.partner_name.trim()) return;
    setSaving(true);
    setError("");

    const { data: { user } } = await supabase.auth.getUser();
    if (!user || !clubId) { setSaving(false); return; }

    const { error: err } = await supabase.from("club_collaborations").insert({
      club_id: clubId,
      partner_name: form.partner_name.trim(),
      description: form.description.trim() || null,
      status: form.status,
      start_date: form.start_date || null,
      end_date: form.end_date || null,
    });

    setSaving(false);
    if (err) { setError(err.message); return; }

    setForm({ partner_name: "", description: "", status: "active", start_date: "", end_date: "" });
    setAdding(false);
    load();
  }

  async function handleDelete(id: string) {
    await supabase.from("club_collaborations").delete().eq("id", id);
    setCollabs((c) => c.filter((x) => x.id !== id));
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-[var(--muted-foreground)]">
        Loading…
      </div>
    );
  }

  if (!clubId) {
    return (
      <div className="card-ui p-10 text-center">
        <p className="text-4xl mb-3">🏛️</p>
        <p className="text-[var(--muted-foreground)] text-sm">
          Create your club first before adding collaborations.
        </p>
        <a
          href="/dashboard/info"
          className="mt-4 inline-block rounded-full bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2 text-sm font-semibold text-white"
        >
          Create Club
        </a>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Collaborations</h1>
        <button
          onClick={() => setAdding((v) => !v)}
          className="rounded-full bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90"
        >
          {adding ? "Cancel" : "+ Add Collab"}
        </button>
      </div>

      {adding && (
        <form onSubmit={handleAdd} className="card-ui mb-6 space-y-4 p-5">
          <h2 className="font-bold text-sm">New Collaboration</h2>
          {error && <p className="text-xs text-red-500">{error}</p>}

          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="mb-1 block text-xs font-medium">Partner Name *</label>
              <input
                value={form.partner_name}
                onChange={(e) => setF("partner_name", e.target.value)}
                required
                placeholder="AI Research Lab"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--muted)] px-4 py-2.5 text-sm outline-none focus:border-violet-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Status</label>
              <select
                value={form.status}
                onChange={(e) => setF("status", e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--muted)] px-4 py-2.5 text-sm outline-none focus:border-violet-500"
              >
                <option value="active">Active</option>
                <option value="upcoming">Upcoming</option>
                <option value="past">Past</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Start Date</label>
              <input
                type="date"
                value={form.start_date}
                onChange={(e) => setF("start_date", e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--muted)] px-4 py-2.5 text-sm outline-none focus:border-violet-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">End Date</label>
              <input
                type="date"
                value={form.end_date}
                onChange={(e) => setF("end_date", e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--muted)] px-4 py-2.5 text-sm outline-none focus:border-violet-500"
              />
            </div>
            <div className="col-span-2">
              <label className="mb-1 block text-xs font-medium">Description</label>
              <input
                value={form.description}
                onChange={(e) => setF("description", e.target.value)}
                placeholder="Brief description of the collaboration"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--muted)] px-4 py-2.5 text-sm outline-none focus:border-violet-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
          >
            {saving ? "Saving…" : "Add Collaboration"}
          </button>
        </form>
      )}

      {collabs.length === 0 ? (
        <div className="card-ui p-10 text-center">
          <p className="text-4xl mb-3">🤝</p>
          <p className="text-[var(--muted-foreground)] text-sm">
            No collaborations yet. Add your first one!
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {collabs.map((c) => {
            const st = STATUS_CONFIG[c.status] ?? STATUS_CONFIG.active;
            return (
              <div key={c.id} className="card-ui flex items-center gap-4 p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-blue-600 text-lg text-white">
                  🤝
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-sm">{c.partner_name}</p>
                  {c.description && (
                    <p className="truncate text-xs text-[var(--muted-foreground)]">
                      {c.description}
                    </p>
                  )}
                  {(c.start_date || c.end_date) && (
                    <p className="text-xs text-[var(--muted-foreground)]">
                      {c.start_date ?? "?"} → {c.end_date ?? "ongoing"}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${st.bg} ${st.text}`}
                  >
                    {st.label}
                  </span>
                  <button
                    onClick={() => handleDelete(c.id)}
                    className="rounded-lg border border-red-400/30 px-3 py-1 text-xs font-semibold text-red-500 transition hover:bg-red-500/10"
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

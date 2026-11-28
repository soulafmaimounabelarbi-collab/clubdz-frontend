"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Resource = {
  id: string;
  title: string;
  description: string | null;
  type: string;
  url: string | null;
  created_at: string;
};

const TYPE_CONFIG: Record<string, { icon: string; bg: string }> = {
  pdf:   { icon: "📄", bg: "bg-red-600" },
  pptx:  { icon: "📊", bg: "bg-orange-500" },
  video: { icon: "🎬", bg: "bg-blue-600" },
  link:  { icon: "🔗", bg: "bg-green-600" },
};

function cfg(type: string) {
  return TYPE_CONFIG[type?.toLowerCase()] ?? { icon: "📁", bg: "bg-violet-600" };
}

export default function DashboardResourcesPage() {
  const router = useRouter();
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [clubId, setClubId] = useState<string | null>(null);
  const [resources, setResources] = useState<Resource[]>([]);
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({ title: "", description: "", type: "pdf", url: "" });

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
      .from("resources")
      .select("id, title, description, type, url, created_at")
      .eq("club_id", club.id)
      .order("created_at", { ascending: false });

    setResources(data ?? []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSaving(true);
    setError("");

    const { data: { user } } = await supabase.auth.getUser();
    if (!user || !clubId) { setSaving(false); return; }

    const { error: err } = await supabase.from("resources").insert({
      club_id: clubId,
      title: form.title.trim(),
      description: form.description.trim() || null,
      type: form.type,
      url: form.url.trim() || null,
    });

    setSaving(false);
    if (err) { setError(err.message); return; }

    setForm({ title: "", description: "", type: "pdf", url: "" });
    setAdding(false);
    load();
  }

  async function handleDelete(id: string) {
    await supabase.from("resources").delete().eq("id", id);
    setResources((r) => r.filter((x) => x.id !== id));
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-[var(--muted-foreground)]">Loading…</div>
    );
  }

  if (!clubId) {
    return (
      <div className="card-ui p-10 text-center">
        <p className="text-4xl mb-3">🏛️</p>
        <p className="text-[var(--muted-foreground)] text-sm">
          Create your club first before adding resources.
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
        <h1 className="text-2xl font-bold">Resources</h1>
        <button
          onClick={() => setAdding((v) => !v)}
          className="rounded-full bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90"
        >
          {adding ? "Cancel" : "+ Add Resource"}
        </button>
      </div>

      {/* Add form */}
      {adding && (
        <form onSubmit={handleAdd} className="card-ui mb-6 space-y-4 p-5">
          <h2 className="font-bold text-sm">New Resource</h2>
          {error && <p className="text-xs text-red-500">{error}</p>}

          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="mb-1 block text-xs font-medium">Title *</label>
              <input
                value={form.title}
                onChange={(e) => setF("title", e.target.value)}
                required
                placeholder="Intro to Machine Learning"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--muted)] px-4 py-2.5 text-sm outline-none focus:border-violet-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Type</label>
              <select
                value={form.type}
                onChange={(e) => setF("type", e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--muted)] px-4 py-2.5 text-sm outline-none focus:border-violet-500"
              >
                <option value="pdf">PDF</option>
                <option value="pptx">PPTX</option>
                <option value="video">Video</option>
                <option value="link">Link</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">URL</label>
              <input
                value={form.url}
                onChange={(e) => setF("url", e.target.value)}
                placeholder="https://..."
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--muted)] px-4 py-2.5 text-sm outline-none focus:border-violet-500"
              />
            </div>
            <div className="col-span-2">
              <label className="mb-1 block text-xs font-medium">Description</label>
              <input
                value={form.description}
                onChange={(e) => setF("description", e.target.value)}
                placeholder="Short description (optional)"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--muted)] px-4 py-2.5 text-sm outline-none focus:border-violet-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
          >
            {saving ? "Saving…" : "Add Resource"}
          </button>
        </form>
      )}

      {/* Resources list */}
      {resources.length === 0 ? (
        <div className="card-ui p-10 text-center">
          <p className="text-4xl mb-3">📁</p>
          <p className="text-[var(--muted-foreground)] text-sm">No resources yet. Add your first one!</p>
        </div>
      ) : (
        <div className="space-y-3">
          {resources.map((r) => {
            const { icon, bg } = cfg(r.type);
            return (
              <div key={r.id} className="card-ui flex items-center gap-4 p-4">
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg text-white ${bg}`}>
                  {icon}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-sm">{r.title}</p>
                  {r.description && (
                    <p className="truncate text-xs text-[var(--muted-foreground)]">{r.description}</p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase text-white ${bg}`}>
                    {r.type}
                  </span>
                  {r.url && (
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg border border-[var(--border)] px-3 py-1 text-xs font-semibold transition hover:bg-[var(--muted)]"
                    >
                      Open
                    </a>
                  )}
                  <button
                    onClick={() => handleDelete(r.id)}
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

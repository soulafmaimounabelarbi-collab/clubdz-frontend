"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Contact = {
  id: string;
  type: string;
  label: string | null;
  value: string;
  created_at: string;
};

const TYPE_OPTIONS = ["email", "phone", "instagram", "facebook", "linkedin", "website", "other"];

const TYPE_CONFIG: Record<string, { icon: string; bg: string }> = {
  email:     { icon: "✉️", bg: "bg-blue-600" },
  phone:     { icon: "📞", bg: "bg-green-600" },
  instagram: { icon: "📸", bg: "bg-pink-600" },
  facebook:  { icon: "📘", bg: "bg-blue-700" },
  linkedin:  { icon: "💼", bg: "bg-sky-700" },
  website:   { icon: "🌐", bg: "bg-violet-600" },
  other:     { icon: "📌", bg: "bg-gray-600" },
};

function cfg(type: string) {
  return TYPE_CONFIG[type?.toLowerCase()] ?? { icon: "📌", bg: "bg-gray-600" };
}

function contactHref(type: string, value: string) {
  if (type === "email") return `mailto:${value}`;
  if (type === "phone") return `tel:${value}`;
  return value.startsWith("http") ? value : `https://${value}`;
}

export default function DashboardContactsPage() {
  const router = useRouter();
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [clubId, setClubId] = useState<string | null>(null);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({ type: "email", label: "", value: "" });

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
      .from("club_contacts")
      .select("id, type, label, value, created_at")
      .eq("club_id", club.id)
      .order("created_at", { ascending: true });

    setContacts(data ?? []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!form.value.trim()) return;
    setSaving(true);
    setError("");

    const { data: { user } } = await supabase.auth.getUser();
    if (!user || !clubId) { setSaving(false); return; }

    const { error: err } = await supabase.from("club_contacts").insert({
      club_id: clubId,
      type: form.type,
      label: form.label.trim() || null,
      value: form.value.trim(),
    });

    setSaving(false);
    if (err) { setError(err.message); return; }

    setForm({ type: "email", label: "", value: "" });
    setAdding(false);
    load();
  }

  async function handleDelete(id: string) {
    await supabase.from("club_contacts").delete().eq("id", id);
    setContacts((c) => c.filter((x) => x.id !== id));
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
          Create your club first before adding contacts.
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
        <h1 className="text-2xl font-bold">Contacts</h1>
        <button
          onClick={() => setAdding((v) => !v)}
          className="rounded-full bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90"
        >
          {adding ? "Cancel" : "+ Add Contact"}
        </button>
      </div>

      {adding && (
        <form onSubmit={handleAdd} className="card-ui mb-6 space-y-4 p-5">
          <h2 className="font-bold text-sm">New Contact</h2>
          {error && <p className="text-xs text-red-500">{error}</p>}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium">Type</label>
              <select
                value={form.type}
                onChange={(e) => setF("type", e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--muted)] px-4 py-2.5 text-sm outline-none focus:border-violet-500"
              >
                {TYPE_OPTIONS.map((t) => (
                  <option key={t} value={t} className="capitalize">
                    {t.charAt(0).toUpperCase() + t.slice(1)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">
                Label <span className="text-[var(--muted-foreground)]">(optional)</span>
              </label>
              <input
                value={form.label}
                onChange={(e) => setF("label", e.target.value)}
                placeholder="e.g. Main email"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--muted)] px-4 py-2.5 text-sm outline-none focus:border-violet-500"
              />
            </div>
            <div className="col-span-2">
              <label className="mb-1 block text-xs font-medium">Value *</label>
              <input
                value={form.value}
                onChange={(e) => setF("value", e.target.value)}
                required
                placeholder={
                  form.type === "email" ? "contact@myclub.dz" :
                  form.type === "phone" ? "+213 555 000 000" :
                  "https://..."
                }
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--muted)] px-4 py-2.5 text-sm outline-none focus:border-violet-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
          >
            {saving ? "Saving…" : "Add Contact"}
          </button>
        </form>
      )}

      {contacts.length === 0 ? (
        <div className="card-ui p-10 text-center">
          <p className="text-4xl mb-3">📇</p>
          <p className="text-[var(--muted-foreground)] text-sm">
            No contacts yet. Add your first one!
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {contacts.map((c) => {
            const { icon, bg } = cfg(c.type);
            return (
              <div key={c.id} className="card-ui flex items-center gap-4 p-4">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg text-white ${bg}`}
                >
                  {icon}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-sm capitalize">{c.type}</p>
                  {c.label && (
                    <p className="truncate text-xs text-[var(--muted-foreground)]">
                      {c.label}
                    </p>
                  )}
                  <p className="truncate text-xs text-[var(--muted-foreground)]">{c.value}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <a
                    href={contactHref(c.type, c.value)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg border border-[var(--border)] px-3 py-1 text-xs font-semibold transition hover:bg-[var(--muted)]"
                  >
                    Open
                  </a>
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

"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const FALLBACK_CATEGORIES = [
  "Technology", "Robotics", "Software", "Biology", "Chemistry",
  "Astronomy", "Mathematics", "Environment", "Arts", "Sports", "Other",
];

function toSlug(name: string) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

type ClubRow = {
  id: string;
  name: string;
  slug: string | null;
  short_description: string | null;
  description: string | null;
  category: string | null;
  foundation_date: string | null;
  university_id: string;
};

export default function DashboardInfoPage() {
  const router = useRouter();
  const supabase = createClient();

  const [loading,      setLoading]      = useState(true);
  const [saving,       setSaving]       = useState(false);
  const [error,        setError]        = useState("");
  const [success,      setSuccess]      = useState("");
  const [existing,     setExisting]     = useState<ClubRow | null>(null);
  const [universities, setUniversities] = useState<{ id: string; name: string }[]>([]);
  const [categories,   setCategories]   = useState<string[]>(FALLBACK_CATEGORIES);

  const [form, setForm] = useState({
    name:              "",
    slug:              "",
    short_description: "",
    description:       "",
    category:          "Technology",
    foundation_date:   "",
    university_id:     "",
  });

  function set(key: keyof typeof form, value: string) {
    setForm((f) => {
      const next = { ...f, [key]: value };
      if (key === "name" && !existing) next.slug = toSlug(value);
      return next;
    });
  }

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push("/login"); return; }

      const [{ data: club }, { data: unis }, { data: cats }] = await Promise.all([
        supabase
          .from("clubs")
          .select("id,name,slug,short_description,description,category,foundation_date,university_id")
          .eq("creator_id", user.id)
          .is("deleted_at", null)
          .maybeSingle(),
        supabase.from("universities").select("id, name").order("name"),
        supabase.from("club_categories").select("name").order("name"),
      ]);

      if (cats && cats.length > 0) {
        setCategories(cats.map((c: { name: string }) => c.name));
      }

      setUniversities(unis ?? []);

      if (club) {
        setExisting(club as ClubRow);
        setForm({
          name:              club.name ?? "",
          slug:              club.slug ?? "",
          short_description: club.short_description ?? "",
          description:       club.description ?? "",
          category:          club.category ?? "Technology",
          foundation_date:   club.foundation_date ?? "",
          university_id:     club.university_id ?? "",
        });
      }
      setLoading(false);
    }
    load();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!form.name.trim())        { setError("Club name is required.");         return; }
    if (!form.university_id)      { setError("Please select a university.");    return; }

    setSaving(true);
    setError("");
    setSuccess("");

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.push("/login"); return; }

    const payload = {
      name:              form.name.trim(),
      slug:              form.slug.trim() || toSlug(form.name),
      short_description: form.short_description.trim() || null,
      description:       form.description.trim()       || null,
      category:          form.category                 || null,
      foundation_date:   form.foundation_date           || null,
      university_id:     form.university_id,
    };

    let err;
    if (existing) {
      ({ error: err } = await supabase.from("clubs").update(payload).eq("id", existing.id));
    } else {
      ({ error: err } = await supabase.from("clubs").insert({
        ...payload,
        creator_id:          user.id,
        verification_status: "pending",
      }));
    }

    setSaving(false);
    if (err) { setError(err.message); return; }

    setSuccess(existing ? "Club profile updated!" : "Club created! 🎉 Pending verification.");
    if (!existing) {
      setTimeout(() => router.push("/dashboard"), 1500);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-[var(--muted-foreground)]">
        Loading…
      </div>
    );
  }

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">
        {existing ? "Club Info" : "Create Club Profile"}
      </h1>

      <form onSubmit={handleSubmit} className="max-w-2xl space-y-5">
        {error && (
          <div className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-500">{error}</div>
        )}
        {success && (
          <div className="rounded-xl bg-emerald-500/10 px-4 py-3 text-sm text-emerald-600">{success}</div>
        )}

        {/* Basic info */}
        <div className="card-ui space-y-4 p-5">
          <h2 className="font-bold">Basic Info</h2>

          <div>
            <label className="mb-1.5 block text-sm font-medium">Club Name *</label>
            <input
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              required
              placeholder="AI &amp; Robotics Club"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--muted)] px-4 py-2.5 text-sm outline-none focus:border-violet-500"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">
              Slug{" "}
              <span className="text-[var(--muted-foreground)] font-normal">(used in URL — auto-generated)</span>
            </label>
            <input
              value={form.slug}
              onChange={(e) => set("slug", toSlug(e.target.value))}
              placeholder="ai-robotics-club"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--muted)] px-4 py-2.5 text-sm outline-none focus:border-violet-500"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">Short Description</label>
            <input
              value={form.short_description}
              onChange={(e) => set("short_description", e.target.value)}
              placeholder="One-line summary shown on club cards"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--muted)] px-4 py-2.5 text-sm outline-none focus:border-violet-500"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">Full Description</label>
            <textarea
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              rows={4}
              placeholder="Tell students what your club is about…"
              className="w-full resize-none rounded-xl border border-[var(--border)] bg-[var(--muted)] px-4 py-2.5 text-sm outline-none focus:border-violet-500"
            />
          </div>
        </div>

        {/* Details */}
        <div className="card-ui space-y-4 p-5">
          <h2 className="font-bold">Details</h2>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium">Category</label>
              <select
                value={form.category}
                onChange={(e) => set("category", e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--muted)] px-4 py-2.5 text-sm outline-none focus:border-violet-500"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">Foundation Date</label>
              <input
                type="date"
                value={form.foundation_date}
                onChange={(e) => set("foundation_date", e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--muted)] px-4 py-2.5 text-sm outline-none focus:border-violet-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">University *</label>
            <select
              value={form.university_id}
              onChange={(e) => set("university_id", e.target.value)}
              required
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--muted)] px-4 py-2.5 text-sm outline-none focus:border-violet-500"
            >
              <option value="">Select university…</option>
              {universities.map((u) => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
        >
          {saving ? "Saving…" : existing ? "Save Changes" : "Create Club"}
        </button>
      </form>
    </div>
  );
}

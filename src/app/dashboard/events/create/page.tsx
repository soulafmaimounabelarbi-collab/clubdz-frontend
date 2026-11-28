"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";

const EVENT_TYPES = ["Hackathon", "Workshop", "Conference", "Competition", "Seminar", "Other"];
const MODES = ["Offline", "Online", "Hybrid"];

export default function CreateEventPage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    title: "",
    description: "",
    event_type: "Workshop",
    mode: "Offline",
    location: "",
    event_date: "",
    start_time: "",
    end_time: "",
    max_capacity: "",
    registration_deadline: "",
  });

  function set(key: keyof typeof form, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title || !form.event_date) {
      setError("Title and event date are required.");
      return;
    }

    setSaving(true);
    setError("");

    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.push("/login"); return; }

    // Get the club managed by this user
    const { data: club } = await supabase
      .from("clubs")
      .select("id")
      .eq("creator_id", user.id)
      .is("deleted_at", null)
      .single();

    if (!club) {
      setError("No club found. You must be a club admin to create events.");
      setSaving(false);
      return;
    }

    const payload: Record<string, any> = {
      club_id: club.id,
      title: form.title,
      description: form.description || null,
      event_type: form.event_type,
      mode: form.mode,
      location: form.location || null,
      event_date: form.event_date,
      start_time: form.start_time || null,
      end_time: form.end_time || null,
      max_capacity: form.max_capacity ? parseInt(form.max_capacity) : null,
      registration_deadline: form.registration_deadline || null,
      status: "upcoming",
    };

    const { error: insertError } = await supabase.from("events").insert(payload);

    if (insertError) {
      setError("Could not create event: " + insertError.message);
      setSaving(false);
      return;
    }

    router.push("/dashboard/events");
    router.refresh();
  }

  return (
    <div>
      <div className="mb-6 flex items-center gap-3">
        <Link
          href="/dashboard/events"
          className="rounded-full border border-[var(--border)] px-3 py-1.5 text-sm font-medium transition hover:bg-[var(--muted)]"
        >
          ← Back
        </Link>
        <h1 className="text-2xl font-bold">Create Event</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5 max-w-2xl">
        {error && (
          <div className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-500">{error}</div>
        )}

        {/* Title */}
        <div className="card-ui p-5 space-y-4">
          <h2 className="font-bold">Basic Info</h2>

          <div>
            <label className="mb-1.5 block text-sm font-medium">Title *</label>
            <input
              value={form.title}
              onChange={(e) => set("title", e.target.value)}
              placeholder="Hackathon DZ 2025"
              required
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--muted)] px-4 py-2.5 text-sm outline-none focus:border-violet-500"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">Description</label>
            <textarea
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              placeholder="Tell attendees what this event is about..."
              rows={4}
              className="w-full resize-none rounded-xl border border-[var(--border)] bg-[var(--muted)] px-4 py-2.5 text-sm outline-none focus:border-violet-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium">Event Type</label>
              <select
                value={form.event_type}
                onChange={(e) => set("event_type", e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--muted)] px-4 py-2.5 text-sm outline-none focus:border-violet-500"
              >
                {EVENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Mode</label>
              <select
                value={form.mode}
                onChange={(e) => set("mode", e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--muted)] px-4 py-2.5 text-sm outline-none focus:border-violet-500"
              >
                {MODES.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* Date & Location */}
        <div className="card-ui p-5 space-y-4">
          <h2 className="font-bold">Date & Location</h2>

          <div>
            <label className="mb-1.5 block text-sm font-medium">Event Date *</label>
            <input
              type="date"
              value={form.event_date}
              onChange={(e) => set("event_date", e.target.value)}
              required
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--muted)] px-4 py-2.5 text-sm outline-none focus:border-violet-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium">Start Time</label>
              <input
                type="time"
                value={form.start_time}
                onChange={(e) => set("start_time", e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--muted)] px-4 py-2.5 text-sm outline-none focus:border-violet-500"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">End Time</label>
              <input
                type="time"
                value={form.end_time}
                onChange={(e) => set("end_time", e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--muted)] px-4 py-2.5 text-sm outline-none focus:border-violet-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">Location</label>
            <input
              value={form.location}
              onChange={(e) => set("location", e.target.value)}
              placeholder="Amphitheatre A, USTHB"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--muted)] px-4 py-2.5 text-sm outline-none focus:border-violet-500"
            />
          </div>
        </div>

        {/* Capacity & Deadline */}
        <div className="card-ui p-5 space-y-4">
          <h2 className="font-bold">Registration</h2>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium">Max Capacity</label>
              <input
                type="number"
                min={1}
                value={form.max_capacity}
                onChange={(e) => set("max_capacity", e.target.value)}
                placeholder="100"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--muted)] px-4 py-2.5 text-sm outline-none focus:border-violet-500"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Registration Deadline</label>
              <input
                type="date"
                value={form.registration_deadline}
                onChange={(e) => set("registration_deadline", e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--muted)] px-4 py-2.5 text-sm outline-none focus:border-violet-500"
              />
            </div>
          </div>
        </div>

        {/* Submit */}
        <div className="flex gap-3">
          <Link
            href="/dashboard/events"
            className="flex-1 rounded-xl border border-[var(--border)] py-2.5 text-center text-sm font-semibold transition hover:bg-[var(--muted)]"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="flex-1 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
          >
            {saving ? "Creating..." : "Create Event ✓"}
          </button>
        </div>
      </form>
    </div>
  );
}

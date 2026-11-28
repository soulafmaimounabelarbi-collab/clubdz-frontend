"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import ThemeToggle from "@/components/theme-toggle";
import { createClient } from "@/lib/supabase/client";

type ProfileData = {
  id: string;
  first_name: string;
  last_name: string;
  email: string | null;
  username: string | null;
  bio: string | null;
  faculty: string | null;
  study_year: string | null;
  phone: string | null;
  linkedin_url: string | null;
  github_url: string | null;
  instagram_url: string | null;
  facebook_url: string | null;
};

const studyYearOptions = ["1L", "2L", "3L", "M1", "M2", "Doctorat"];

export default function EditProfilePage() {
  const router = useRouter();
  const supabase = createClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Photo state (separate from text form)
  const [currentPhoto, setCurrentPhoto] = useState<string | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>("");

  const [form, setForm] = useState<ProfileData>({
    id: "",
    first_name: "",
    last_name: "",
    email: "",
    username: "",
    bio: "",
    faculty: "",
    study_year: "",
    phone: "",
    linkedin_url: "",
    github_url: "",
    instagram_url: "",
    facebook_url: "",
  });

  useEffect(() => {
    const loadProfile = async () => {
      setLoading(true);
      setErrorMessage("");

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }

      const { data, error } = await supabase
        .from("profiles")
        .select(`
          id,
          first_name,
          last_name,
          email,
          username,
          bio,
          faculty,
          study_year,
          phone,
          profile_picture,
          linkedin_url,
          github_url,
          instagram_url,
          facebook_url
        `)
        .eq("id", user.id)
        .single();

      if (error || !data) {
        setErrorMessage("Could not load your profile.");
        setLoading(false);
        return;
      }

      setCurrentPhoto((data as any).profile_picture ?? null);
      setForm({
        id: data.id,
        first_name: data.first_name || "",
        last_name: data.last_name || "",
        email: data.email || "",
        username: data.username || "",
        bio: data.bio || "",
        faculty: data.faculty || "",
        study_year: data.study_year || "",
        phone: data.phone || "",
        linkedin_url: data.linkedin_url || "",
        github_url: data.github_url || "",
        instagram_url: data.instagram_url || "",
        facebook_url: data.facebook_url || "",
      });

      setLoading(false);
    };

    loadProfile();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  function handlePhotoSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage("Photo must be under 5 MB.");
      return;
    }
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
    setErrorMessage("");
  }

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    setErrorMessage("");
    setSuccessMessage("");

    let profilePictureUrl: string | null = currentPhoto;

    // Upload new photo if selected
    if (photoFile) {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const ext = photoFile.name.split(".").pop() ?? "jpg";
        const path = `${user.id}/avatar.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from("avatars")
          .upload(path, photoFile, { upsert: true });
        if (uploadError) {
          setErrorMessage(`Photo upload failed: ${uploadError.message}`);
          setSaving(false);
          return;
        }
        const { data: urlData } = supabase.storage.from("avatars").getPublicUrl(path);
        profilePictureUrl = urlData.publicUrl;
      }
    }

    const { error } = await supabase
      .from("profiles")
      .update({
        first_name: form.first_name,
        last_name: form.last_name,
        username: form.username || null,
        bio: form.bio || null,
        faculty: form.faculty || null,
        study_year: form.study_year || null,
        phone: form.phone || null,
        profile_picture: profilePictureUrl,
        linkedin_url: form.linkedin_url || null,
        github_url: form.github_url || null,
        instagram_url: form.instagram_url || null,
        facebook_url: form.facebook_url || null,
      })
      .eq("id", form.id);

    if (error) {
      setErrorMessage(error.message);
      setSaving(false);
      return;
    }

    setSuccessMessage("Profile updated successfully.");
    setSaving(false);

    setTimeout(() => {
      router.push("/profile");
      router.refresh();
    }, 1000);
  };

  const avatarSrc = photoPreview || currentPhoto;

  if (loading) {
    return (
      <div className="min-h-screen">
        <header className="sticky top-0 z-50 border-b border-[var(--border)] bg-[color:rgba(255,255,255,0.75)] backdrop-blur-xl dark:bg-[color:rgba(15,23,42,0.75)]">
          <div className="container-app flex h-16 items-center justify-between">
            <Link href="/" className="text-xl font-extrabold tracking-tight">
              <span className="bg-gradient-to-r from-violet-600 to-blue-600 bg-clip-text text-transparent">ClubDZ</span>
            </Link>
            <ThemeToggle />
          </div>
        </header>
        <main className="container-app py-10">
          <div className="card-ui p-6">Loading profile...</div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-50 border-b border-[var(--border)] bg-[color:rgba(255,255,255,0.75)] backdrop-blur-xl dark:bg-[color:rgba(15,23,42,0.75)]">
        <div className="container-app flex h-16 items-center justify-between">
          <Link href="/" className="text-xl font-extrabold tracking-tight">
            <span className="bg-gradient-to-r from-violet-600 to-blue-600 bg-clip-text text-transparent">ClubDZ</span>
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="container-app py-10">
        <div className="mb-8 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-4xl font-extrabold">Edit Profile</h1>
            <p className="mt-2 text-[var(--muted-foreground)]">Update your personal information.</p>
          </div>
          <Link href="/profile" className="btn-secondary text-sm">Back</Link>
        </div>

        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handlePhotoSelect}
        />

        <form onSubmit={handleSave} className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-6">

            {/* Profile Photo */}
            <section className="card-ui p-6">
              <h2 className="mb-4 text-2xl font-bold">Profile Photo</h2>
              <div className="flex items-center gap-5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-[1.25rem] border-2 border-dashed border-[var(--border)] bg-[var(--muted)] transition hover:border-violet-500"
                >
                  {avatarSrc ? (
                    <img src={avatarSrc} alt="avatar" className="h-full w-full object-cover" />
                  ) : (
                    <span className="text-3xl">📷</span>
                  )}
                </button>
                <div>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="btn-secondary text-sm"
                  >
                    {avatarSrc ? "Change photo" : "Upload photo"}
                  </button>
                  {photoFile && (
                    <p className="mt-1.5 text-xs text-emerald-600 dark:text-emerald-400">
                      New photo selected
                    </p>
                  )}
                  <p className="mt-1 text-xs text-[var(--muted-foreground)]">JPG, PNG or WebP · max 5 MB</p>
                </div>
              </div>
            </section>

            {/* Basic Info */}
            <section className="card-ui p-6">
              <h2 className="mb-4 text-2xl font-bold">Basic Info</h2>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold">First Name</label>
                  <input
                    name="first_name"
                    value={form.first_name}
                    onChange={handleChange}
                    className="w-full rounded-2xl border border-[var(--border)] bg-transparent px-4 py-3 outline-none"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-semibold">Last Name</label>
                  <input
                    name="last_name"
                    value={form.last_name}
                    onChange={handleChange}
                    className="w-full rounded-2xl border border-[var(--border)] bg-transparent px-4 py-3 outline-none"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-semibold">Username</label>
                  <input
                    name="username"
                    value={form.username ?? ""}
                    onChange={handleChange}
                    className="w-full rounded-2xl border border-[var(--border)] bg-transparent px-4 py-3 outline-none"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-semibold">Phone</label>
                  <input
                    name="phone"
                    value={form.phone ?? ""}
                    onChange={handleChange}
                    className="w-full rounded-2xl border border-[var(--border)] bg-transparent px-4 py-3 outline-none"
                  />
                </div>
              </div>

              <div className="mt-4">
                <label className="mb-2 block text-sm font-semibold">Bio</label>
                <textarea
                  name="bio"
                  value={form.bio ?? ""}
                  onChange={handleChange}
                  rows={5}
                  className="w-full rounded-2xl border border-[var(--border)] bg-transparent px-4 py-3 outline-none"
                />
              </div>
            </section>

            {/* Academic Info */}
            <section className="card-ui p-6">
              <h2 className="mb-4 text-2xl font-bold">Academic Info</h2>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold">Faculty</label>
                  <input
                    name="faculty"
                    value={form.faculty ?? ""}
                    onChange={handleChange}
                    className="w-full rounded-2xl border border-[var(--border)] bg-transparent px-4 py-3 outline-none"
                    placeholder="Informatique"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-semibold">Study Year</label>
                  <select
                    name="study_year"
                    value={form.study_year || ""}
                    onChange={handleChange}
                    className="w-full rounded-2xl border border-[var(--border)] bg-transparent px-4 py-3 outline-none"
                  >
                    <option value="">Select your year</option>
                    {studyYearOptions.map((year) => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>
                </div>
              </div>
            </section>
          </div>

          <div className="space-y-6">
            {/* Social Links */}
            <section className="card-ui p-6">
              <h2 className="mb-4 text-xl font-bold">Social Links</h2>
              <div className="space-y-4">
                {[
                  { name: "linkedin_url", label: "LinkedIn" },
                  { name: "github_url", label: "GitHub" },
                  { name: "instagram_url", label: "Instagram" },
                  { name: "facebook_url", label: "Facebook" },
                ].map(({ name, label }) => (
                  <div key={name}>
                    <label className="mb-2 block text-sm font-semibold">{label}</label>
                    <input
                      name={name}
                      value={(form as any)[name] ?? ""}
                      onChange={handleChange}
                      className="w-full rounded-2xl border border-[var(--border)] bg-transparent px-4 py-3 outline-none"
                    />
                  </div>
                ))}
              </div>
            </section>

            {/* Save */}
            <section className="card-ui p-6">
              {errorMessage && (
                <div className="mb-4 rounded-2xl border border-red-300 bg-red-50 dark:border-red-800 dark:bg-red-950/30 px-4 py-3 text-sm text-red-600 dark:text-red-400">
                  {errorMessage}
                </div>
              )}
              {successMessage && (
                <div className="mb-4 rounded-2xl border border-green-300 bg-green-50 dark:border-green-800 dark:bg-green-950/30 px-4 py-3 text-sm text-green-700 dark:text-green-400">
                  {successMessage}
                </div>
              )}
              <button
                type="submit"
                disabled={saving}
                className="btn-primary w-full text-sm disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </section>
          </div>
        </form>
      </main>
    </div>
  );
}

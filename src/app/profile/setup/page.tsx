"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  Camera, Phone, Check, ChevronLeft, ChevronRight,
  Link2, Code2, ImageIcon, Users, User, Building2, Gem,
} from "lucide-react";

type AppRole = "student" | "club_admin" | "sponsor" | "super_admin";

const STUDENT_YEARS = ["1L", "2L", "3L", "M1", "M2", "Doctorat"];
const SPONSOR_TYPES = ["Corporate", "NGO", "Startup", "Government", "University", "Individual", "Other"];

const INTEREST_OPTIONS = [
  "Artificial Intelligence", "Robotics", "Web Development", "Mobile Apps",
  "Cybersecurity", "Data Science", "Electronics", "Astronomy",
  "Biology", "Chemistry", "Physics", "Mathematics",
  "Entrepreneurship", "Design", "Music", "Sports",
];

type FormData = {
  photo: File | null;
  photoPreview: string;
  firstName: string;
  lastName: string;
  bio: string;
  phone: string;
  universityId: string;
  faculty: string;
  studyYear: string;
  username: string;
  interests: string[];
  linkedin: string;
  github: string;
  instagram: string;
  facebook: string;
};

function getSteps(role: AppRole | null) {
  const step2Label = role === "sponsor" ? "Company" : "Academic";
  return [
    { number: 1, label: "Basic" },
    { number: 2, label: step2Label },
    { number: 3, label: "Interests" },
    { number: 4, label: "Social" },
  ];
}

export default function ProfileSetupPage() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [userRole, setUserRole] = useState<AppRole | null>(null);

  const [form, setForm] = useState<FormData>({
    photo: null,
    photoPreview: "",
    firstName: "",
    lastName: "",
    bio: "",
    phone: "",
    universityId: "",
    faculty: "",
    studyYear: "",
    username: "",
    interests: [],
    linkedin: "",
    github: "",
    instagram: "",
    facebook: "",
  });

  // Pre-fill form with existing profile data and load role
  useEffect(() => {
    async function loadExisting() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push("/login"); return; }

      const { data } = await supabase
        .from("profiles")
        .select("role, first_name, last_name, bio, phone, faculty, study_year, username, linkedin_url, github_url, instagram_url, facebook_url, university_id, profile_picture")
        .eq("id", user.id)
        .single();

      if (data) {
        setUserRole((data.role as AppRole) ?? "student");
        setForm((f) => ({
          ...f,
          firstName:    data.first_name    || "",
          lastName:     data.last_name     || "",
          bio:          data.bio           || "",
          phone:        data.phone         || "",
          faculty:      data.faculty       || "",
          studyYear:    data.study_year    || "",
          username:     data.username      || "",
          linkedin:     data.linkedin_url  || "",
          github:       data.github_url    || "",
          instagram:    data.instagram_url || "",
          facebook:     data.facebook_url  || "",
          universityId: data.university_id || "",
          photoPreview: data.profile_picture || "",
        }));
      }
    }
    loadExisting();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function set<K extends keyof FormData>(key: K, value: FormData[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function handlePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) { setError("Please select an image file."); return; }
    if (file.size > 5 * 1024 * 1024) { setError("Photo must be under 5 MB."); return; }
    set("photo", file);
    set("photoPreview", URL.createObjectURL(file));
    setError("");
  }

  function toggleInterest(interest: string) {
    setForm((f) => ({
      ...f,
      interests: f.interests.includes(interest)
        ? f.interests.filter((i) => i !== interest)
        : [...f.interests, interest],
    }));
  }

  async function handleFinish() {
    if (!form.firstName.trim() || !form.lastName.trim()) {
      setError("First name and last name are required.");
      return;
    }

    setSaving(true);
    setError("");
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.push("/login"); return; }

    try {
      let profilePictureUrl: string | null = null;

      if (form.photo) {
        const ext = form.photo.name.split(".").pop() ?? "jpg";
        const path = `avatars/${user.id}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from("avatars")
          .upload(path, form.photo, { upsert: true });
        if (!uploadError) {
          const { data: urlData } = supabase.storage.from("avatars").getPublicUrl(path);
          profilePictureUrl = urlData.publicUrl;
        }
      }

      const updates: Record<string, unknown> = {
        first_name:    form.firstName.trim(),
        last_name:     form.lastName.trim(),
        bio:           form.bio.trim()       || null,
        phone:         form.phone.trim()     || null,
        faculty:       form.faculty.trim()   || null,
        study_year:    form.studyYear        || null,
        username:      form.username.trim()  || null,
        linkedin_url:  form.linkedin.trim()  || null,
        github_url:    form.github.trim()    || null,
        instagram_url: form.instagram.trim() || null,
        facebook_url:  form.facebook.trim()  || null,
        updated_at:    new Date().toISOString(),
      };
      if (profilePictureUrl) updates.profile_picture = profilePictureUrl;
      if (form.universityId) updates.university_id = form.universityId;

      const { error: updateError } = await supabase
        .from("profiles")
        .update(updates)
        .eq("id", user.id);

      if (updateError) throw updateError;

      // Redirect to the correct hub based on role
      const { data: updatedProfile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      router.refresh();
      if (updatedProfile?.role === "sponsor") router.push("/sponsor");
      else if (updatedProfile?.role === "club_admin") router.push("/dashboard");
      else router.push("/student");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Something went wrong.";
      setError(msg);
      setSaving(false);
    }
  }

  function nextStep() {
    if (step === 1 && (!form.firstName.trim() || !form.lastName.trim())) {
      setError("Please enter your first and last name.");
      return;
    }
    setError("");
    if (step < 4) setStep((s) => s + 1);
    else handleFinish();
  }

  function prevStep() {
    setError("");
    if (step > 1) setStep((s) => s - 1);
  }

  const isSponsor = userRole === "sponsor";
  const steps = getSteps(userRole);

  const SOCIAL_FIELDS: {
    key: keyof FormData;
    label: string;
    Icon: React.ComponentType<{ size?: number; className?: string }>;
    placeholder: string;
  }[] = isSponsor
    ? [
        { key: "linkedin",  label: "Website",   Icon: Link2,     placeholder: "https://acmecorp.com" },
        { key: "github",    label: "LinkedIn",   Icon: Code2,     placeholder: "linkedin.com/company/acme" },
        { key: "instagram", label: "Instagram",  Icon: ImageIcon, placeholder: "instagram.com/acmecorp" },
        { key: "facebook",  label: "Facebook",   Icon: Users,     placeholder: "facebook.com/acmecorp" },
      ]
    : [
        { key: "linkedin",  label: "LinkedIn",  Icon: Link2,     placeholder: "linkedin.com/in/username" },
        { key: "github",    label: "GitHub",    Icon: Code2,     placeholder: "github.com/username" },
        { key: "instagram", label: "Instagram", Icon: ImageIcon, placeholder: "instagram.com/username" },
        { key: "facebook",  label: "Facebook",  Icon: Users,     placeholder: "facebook.com/username" },
      ];

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className="mb-2 flex items-center gap-2">
        {isSponsor ? (
          <Gem size={22} className="text-amber-600" />
        ) : (
          <Building2 size={22} className="text-violet-600" />
        )}
        <h1 className="text-2xl font-extrabold">Complete your profile</h1>
      </div>
      <p className="mb-8 text-sm text-[var(--muted-foreground)]">
        {isSponsor
          ? "Tell clubs about your organization"
          : "Help the community get to know you"}
      </p>

      {/* Steps indicator */}
      <div className="mb-8 flex items-center gap-4">
        {steps.map((s, i) => (
          <div key={s.number} className="flex items-center gap-4">
            <div className="flex flex-col items-center gap-1">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold transition ${
                  step === s.number
                    ? "bg-gradient-to-br from-violet-600 to-blue-600 text-white"
                    : step > s.number
                    ? "bg-violet-600/30 text-violet-400"
                    : "border-2 border-[var(--border)] text-[var(--muted-foreground)]"
                }`}
              >
                {step > s.number ? <Check size={14} /> : s.number}
              </div>
              <span className={`text-[10px] font-medium ${step === s.number ? "text-[var(--foreground)]" : "text-[var(--muted-foreground)]"}`}>
                {s.label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div className={`mb-4 h-0.5 w-8 ${step > s.number ? "bg-violet-600" : "bg-[var(--border)]"}`} />
            )}
          </div>
        ))}
      </div>

      {/* Card */}
      <div className="card-ui w-full max-w-md p-7">
        {error && (
          <div className="mb-4 rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-500">{error}</div>
        )}

        {/* ── Step 1: Basic ── */}
        {step === 1 && (
          <div className="space-y-5">
            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-[var(--border)] bg-[var(--muted)] transition hover:border-violet-500"
              >
                {form.photoPreview ? (
                  <img src={form.photoPreview} alt="avatar" className="h-full w-full object-cover" />
                ) : (
                  <Camera size={28} className="text-[var(--muted-foreground)]" />
                )}
              </button>
              <span className="text-xs text-[var(--muted-foreground)]">Click to upload photo</span>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handlePhoto} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  {isSponsor ? "Company name" : "First name"} <span className="text-red-500">*</span>
                </label>
                <input
                  value={form.firstName}
                  onChange={(e) => set("firstName", e.target.value)}
                  placeholder={isSponsor ? "Acme Corp" : "Ahmed"}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--muted)] px-4 py-2.5 text-sm outline-none focus:border-violet-500"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  {isSponsor ? "Contact name" : "Last name"} <span className="text-red-500">*</span>
                </label>
                <input
                  value={form.lastName}
                  onChange={(e) => set("lastName", e.target.value)}
                  placeholder={isSponsor ? "Marketing" : "Benali"}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--muted)] px-4 py-2.5 text-sm outline-none focus:border-violet-500"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                {isSponsor ? "Description" : "Bio"}
              </label>
              <textarea
                value={form.bio}
                onChange={(e) => set("bio", e.target.value)}
                placeholder={
                  isSponsor
                    ? "Tell clubs about your organization and what you support..."
                    : "Tell the community about yourself..."
                }
                rows={3}
                className="w-full resize-none rounded-xl border border-[var(--border)] bg-[var(--muted)] px-4 py-2.5 text-sm outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">Phone (optional)</label>
              <div className="relative">
                <Phone size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]" />
                <input
                  value={form.phone}
                  onChange={(e) => set("phone", e.target.value)}
                  placeholder="+213 555 123 456"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--muted)] py-2.5 pl-10 pr-4 text-sm outline-none focus:border-violet-500"
                />
              </div>
            </div>
          </div>
        )}

        {/* ── Step 2: Academic (students/club_admin) ── */}
        {step === 2 && !isSponsor && (
          <div className="space-y-5">
            <div>
              <label className="mb-1.5 block text-sm font-medium">Faculty / Department</label>
              <input
                value={form.faculty}
                onChange={(e) => set("faculty", e.target.value)}
                placeholder="Computer Science"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--muted)] px-4 py-2.5 text-sm outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">Study Year</label>
              <select
                value={form.studyYear}
                onChange={(e) => set("studyYear", e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--muted)] px-4 py-2.5 text-sm outline-none focus:border-violet-500"
              >
                <option value="">Select year</option>
                {STUDENT_YEARS.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">Username</label>
              <div className="relative">
                <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]" />
                <input
                  value={form.username}
                  onChange={(e) => set("username", e.target.value)}
                  placeholder="@username"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--muted)] py-2.5 pl-10 pr-4 text-sm outline-none focus:border-violet-500"
                />
              </div>
            </div>
          </div>
        )}

        {/* ── Step 2: Company (sponsors) ── */}
        {step === 2 && isSponsor && (
          <div className="space-y-5">
            <div>
              <label className="mb-1.5 block text-sm font-medium">Organization name</label>
              <div className="relative">
                <Building2 size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]" />
                <input
                  value={form.faculty}
                  onChange={(e) => set("faculty", e.target.value)}
                  placeholder="Acme Corporation"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--muted)] py-2.5 pl-10 pr-4 text-sm outline-none focus:border-violet-500"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">Sponsor type</label>
              <select
                value={form.studyYear}
                onChange={(e) => set("studyYear", e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--muted)] px-4 py-2.5 text-sm outline-none focus:border-violet-500"
              >
                <option value="">Select type</option>
                {SPONSOR_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">Contact / handle (optional)</label>
              <div className="relative">
                <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]" />
                <input
                  value={form.username}
                  onChange={(e) => set("username", e.target.value)}
                  placeholder="@acmecorp"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--muted)] py-2.5 pl-10 pr-4 text-sm outline-none focus:border-violet-500"
                />
              </div>
            </div>
          </div>
        )}

        {/* ── Step 3: Interests ── */}
        {step === 3 && (
          <div>
            <p className="mb-4 text-sm text-[var(--muted-foreground)]">
              {isSponsor
                ? "Select the areas your organization is interested in sponsoring."
                : "Pick topics you're interested in. We'll use this to personalize your feed."}
            </p>
            <div className="flex flex-wrap gap-2">
              {INTEREST_OPTIONS.map((interest) => {
                const selected = form.interests.includes(interest);
                return (
                  <button
                    key={interest}
                    type="button"
                    onClick={() => toggleInterest(interest)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                      selected
                        ? "border-violet-600 bg-violet-600 text-white"
                        : "border-[var(--border)] text-[var(--muted-foreground)] hover:border-violet-400 hover:text-violet-400"
                    }`}
                  >
                    {interest}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ── Step 4: Social / Links ── */}
        {step === 4 && (
          <div className="space-y-4">
            {SOCIAL_FIELDS.map(({ key, label, Icon, placeholder }) => (
              <div key={key}>
                <label className="mb-1.5 block text-sm font-medium">{label}</label>
                <div className="relative">
                  <Icon size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]" />
                  <input
                    value={(form as Record<string, unknown>)[key] as string}
                    onChange={(e) => set(key, e.target.value as FormData[typeof key])}
                    placeholder={placeholder}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--muted)] py-2.5 pl-10 pr-4 text-sm outline-none focus:border-violet-500"
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Navigation buttons */}
        <div className="mt-7 flex items-center gap-3">
          {step > 1 && (
            <button
              type="button"
              onClick={prevStep}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-[var(--border)] py-2.5 text-sm font-semibold transition hover:bg-[var(--muted)]"
            >
              <ChevronLeft size={16} /> Back
            </button>
          )}
          <button
            type="button"
            onClick={nextStep}
            disabled={saving}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
          >
            {saving ? "Saving..." : step === 4 ? (
              <><Check size={16} /> Finish</>
            ) : (
              <>Next <ChevronRight size={16} /></>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

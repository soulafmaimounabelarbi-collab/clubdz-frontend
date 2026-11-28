import { redirect } from "next/navigation";
import SiteHeader from "@/components/site-header";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

type ProfileRow = {
  id: string;
  first_name: string;
  last_name: string;
  email: string | null;
  phone: string | null;
  profile_picture: string | null;
  role: string;
  username: string | null;
  bio: string | null;
  faculty: string | null;
  study_year: string | null;
  linkedin_url: string | null;
  github_url: string | null;
  instagram_url: string | null;
  facebook_url: string | null;
  university: Array<{
    name: string;
  }> | null;
};

export default async function ProfilePage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select(`
      id,
      first_name,
      last_name,
      email,
      phone,
      profile_picture,
      role,
      username,
      bio,
      faculty,
      study_year,
      linkedin_url,
      github_url,
      instagram_url,
      facebook_url,
      university:universities(name)
    `)
    .eq("id", user.id)
    .single();

  const typedProfile = profile as ProfileRow | null;
  const universityName = typedProfile?.university?.[0]?.name || "No university yet";

  return (
    <div className="min-h-screen">
      <SiteHeader />

      <main className="container-app py-10">
        <div className="mb-8 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-4xl font-extrabold">My Profile</h1>
            <p className="mt-3 text-[var(--muted-foreground)]">
              Manage your personal information and account details.
            </p>
          </div>

          <Link href="/profile/edit" className="btn-secondary text-sm">
            Edit Profile
          </Link>
        </div>

        {error || !typedProfile ? (
          <div className="card-ui p-6">
            <h2 className="text-xl font-bold">Profile not found</h2>
            <p className="mt-2 text-[var(--muted-foreground)]">
              We could not load your profile data.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="space-y-6">
              <section className="card-ui p-6">
                <div className="flex flex-col gap-5 md:flex-row md:items-center">
                  {typedProfile.profile_picture ? (
                    <img
                      src={typedProfile.profile_picture}
                      alt="Profile photo"
                      className="h-24 w-24 rounded-[1.75rem] object-cover shadow"
                    />
                  ) : (
                    <div className="flex h-24 w-24 items-center justify-center rounded-[1.75rem] bg-gradient-to-br from-violet-600 to-blue-600 text-3xl font-bold text-white">
                      {typedProfile.first_name?.[0]}
                      {typedProfile.last_name?.[0]}
                    </div>
                  )}

                  <div>
                    <h2 className="text-3xl font-extrabold">
                      {typedProfile.first_name} {typedProfile.last_name}
                    </h2>
                    <p className="mt-2 text-[var(--muted-foreground)]">
                      {typedProfile.email || "No email"}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <span className="badge-ui capitalize">{typedProfile.role}</span>
                      <span className="badge-ui">{universityName}</span>
                    </div>
                  </div>
                </div>
              </section>

              <section className="card-ui p-6">
                <h2 className="mb-4 text-2xl font-bold">About</h2>
                <p className="leading-7 text-[var(--muted-foreground)]">
                  {typedProfile.bio || "No bio yet."}
                </p>
              </section>

              <section className="card-ui p-6">
                <h2 className="mb-4 text-2xl font-bold">Academic Info</h2>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4">
                    <p className="text-sm font-semibold">University</p>
                    <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                      {universityName}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4">
                    <p className="text-sm font-semibold">Faculty</p>
                    <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                      {typedProfile.faculty || "Not set"}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4">
                    <p className="text-sm font-semibold">Study Year</p>
                    <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                      {typedProfile.study_year || "Not set"}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4">
                    <p className="text-sm font-semibold">Username</p>
                    <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                      {typedProfile.username || "Not set"}
                    </p>
                  </div>
                </div>
              </section>
            </div>

            <div className="space-y-6">
              <section className="card-ui p-6">
                <h2 className="mb-4 text-xl font-bold">Contact</h2>

                <div className="space-y-3">
                  <div className="rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4">
                    <p className="text-sm font-semibold">Email</p>
                    <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                      {typedProfile.email || "No email"}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4">
                    <p className="text-sm font-semibold">Phone</p>
                    <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                      {typedProfile.phone || "Not set"}
                    </p>
                  </div>
                </div>
              </section>

              <section className="card-ui p-6">
                <h2 className="mb-4 text-xl font-bold">Social Links</h2>

                <div className="space-y-3">
                  <div className="rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4">
                    <p className="text-sm font-semibold">LinkedIn</p>
                    <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                      {typedProfile.linkedin_url || "Not set"}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4">
                    <p className="text-sm font-semibold">GitHub</p>
                    <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                      {typedProfile.github_url || "Not set"}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4">
                    <p className="text-sm font-semibold">Instagram</p>
                    <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                      {typedProfile.instagram_url || "Not set"}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4">
                    <p className="text-sm font-semibold">Facebook</p>
                    <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                      {typedProfile.facebook_url || "Not set"}
                    </p>
                  </div>
                </div>
              </section>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
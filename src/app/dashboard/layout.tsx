import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import SiteHeader from "@/components/site-header";
import DashboardSidebar from "@/components/admin/dashboard-sidebar";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!profile || (profile.role !== "club_admin" && profile.role !== "super_admin")) {
    redirect("/");
  }

  // super_admin manages the platform via /admin, not a specific club
  if (profile.role === "super_admin") {
    redirect("/admin");
  }

  const { data: club } = await supabase
    .from("clubs")
    .select("id, name")
    .eq("creator_id", user.id)
    .is("deleted_at", null)
    .maybeSingle();

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="container-app py-8">
        <div className="flex gap-6">
          <DashboardSidebar clubName={club?.name ?? "My Club"} />
          <div className="min-w-0 flex-1">
            {/* Soft banner when club_admin has no club yet */}
            {!club && (
              <div className="mb-5 rounded-2xl border border-yellow-400 bg-yellow-400/10 px-5 py-3 text-sm font-medium text-yellow-700 dark:text-yellow-300">
                ⚠️ You don&apos;t have a club yet.{" "}
                <a href="/dashboard/info" className="underline font-semibold">
                  Create your club profile →
                </a>
              </div>
            )}
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}

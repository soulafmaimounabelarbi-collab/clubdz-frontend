import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import SiteHeader from "@/components/site-header";
import AdminSidebar from "@/components/admin/admin-sidebar";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!profile || profile.role !== "super_admin") redirect("/");

  // Count pending verifications for badge
  const { count: pendingCount } = await supabase
    .from("clubs")
    .select("id", { count: "exact", head: true })
    .eq("verification_status", "pending")
    .is("deleted_at", null);

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="container-app py-8">
        <div className="flex gap-6">
          <AdminSidebar pendingCount={pendingCount ?? 0} />
          <div className="min-w-0 flex-1">{children}</div>
        </div>
      </main>
    </div>
  );
}

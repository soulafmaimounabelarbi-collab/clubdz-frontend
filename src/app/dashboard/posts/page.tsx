import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

async function deletePost(postId: string) {
  "use server";
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  await supabase
    .from("posts")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", postId)
    .eq("author_id", user.id);
  revalidatePath("/dashboard/posts");
}

export default async function DashboardPostsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: club } = await supabase
    .from("clubs")
    .select("id")
    .eq("creator_id", user.id)
    .is("deleted_at", null)
    .maybeSingle();

  const { data: posts } = club
    ? await supabase
        .from("posts")
        .select("id, title, content, image, created_at")
        .eq("club_id", club.id)
        .is("deleted_at", null)
        .order("created_at", { ascending: false })
    : { data: [] };

  // Fetch like + comment counts
  const postIds = (posts || []).map((p) => p.id);
  let likeCounts: Record<string, number> = {};
  let commentCounts: Record<string, number> = {};

  if (postIds.length > 0) {
    const [{ data: likes }, { data: comments }] = await Promise.all([
      supabase.from("post_likes").select("post_id").in("post_id", postIds),
      supabase.from("post_comments").select("post_id").in("post_id", postIds).is("deleted_at", null),
    ]);
    for (const l of likes ?? []) likeCounts[l.post_id] = (likeCounts[l.post_id] ?? 0) + 1;
    for (const c of comments ?? []) commentCounts[c.post_id] = (commentCounts[c.post_id] ?? 0) + 1;
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Posts</h1>
        <Link
          href="/feed"
          className="rounded-full bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90"
        >
          + New Post
        </Link>
      </div>

      {!club && (
        <div className="card-ui p-10 text-center">
          <p className="text-4xl mb-3">🏛️</p>
          <p className="text-[var(--muted-foreground)] text-sm">Create your club first before posting.</p>
          <a href="/dashboard/info" className="mt-4 inline-block rounded-full bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2 text-sm font-semibold text-white">
            Create Club
          </a>
        </div>
      )}

      {club && (posts || []).length === 0 && (
        <div className="card-ui p-10 text-center">
          <p className="text-4xl mb-3">📝</p>
          <p className="text-[var(--muted-foreground)] text-sm">No posts yet. Head to the Feed to share something.</p>
          <Link href="/feed" className="mt-4 inline-block rounded-full bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2 text-sm font-semibold text-white">
            Go to Feed
          </Link>
        </div>
      )}

      {club && (posts || []).length > 0 && (
        <div className="space-y-3">
          {(posts || []).map((p) => (
            <div key={p.id} className="card-ui flex items-start justify-between gap-4 p-4">
              <div className="min-w-0 flex-1">
                {p.title && (
                  <p className="font-bold truncate">{p.title}</p>
                )}
                <p className={`text-sm text-[var(--muted-foreground)] line-clamp-2 ${p.title ? "mt-0.5" : ""}`}>
                  {p.content}
                </p>
                <div className="mt-2 flex items-center gap-3 text-xs text-[var(--muted-foreground)]">
                  <span>📅 {formatDate(p.created_at)}</span>
                  <span>❤️ {likeCounts[p.id] ?? 0}</span>
                  <span>💬 {commentCounts[p.id] ?? 0}</span>
                  {p.image && <span>🖼 Photo</span>}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Link
                  href="/feed"
                  className="rounded-lg border border-[var(--border)] px-3 py-1 text-xs font-semibold transition hover:bg-[var(--muted)]"
                >
                  View
                </Link>
                <form action={deletePost.bind(null, p.id)}>
                  <button
                    type="submit"
                    className="rounded-lg border border-red-400/30 px-3 py-1 text-xs font-semibold text-red-500 transition hover:bg-red-500/10"
                  >
                    Delete
                  </button>
                </form>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

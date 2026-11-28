import SiteHeader from "@/components/site-header";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { Inbox, Rss, Building2, Users } from "lucide-react";
import PostComposer from "./post-composer";
import FeedCard, { type FeedItem, type FeedComment } from "./feed-card";
import FeedTabs from "./feed-tabs";

export default async function FeedPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const params = await searchParams;
  const view = params.view ?? "all"; // "all" | "club"

  // Fetch profile + club for the post composer
  let initials = "?";
  let clubId: string | null = null;
  let profileRole: string | null = null;

  if (user) {
    const [{ data: profile }, { data: createdClub }, { data: membership }] = await Promise.all([
      supabase.from("profiles").select("first_name, last_name, role").eq("id", user.id).single(),
      supabase.from("clubs").select("id").eq("creator_id", user.id).is("deleted_at", null).maybeSingle(),
      supabase.from("club_members").select("club_id").eq("user_id", user.id).eq("status", "approved").limit(1).maybeSingle(),
    ]);
    if (profile) {
      initials = `${profile.first_name?.[0] ?? ""}${profile.last_name?.[0] ?? ""}`.toUpperCase() || "?";
      profileRole = profile.role;
    }
    clubId = createdClub?.id ?? membership?.club_id ?? null;
  }

  const isClubAdmin = profileRole === "club_admin";
  const showClubView = view === "club" && isClubAdmin && clubId;

  // ── Build club-specific member list for the filtered view ──
  let clubMemberIds: string[] = [];
  let clubName: string | null = null;

  if (showClubView && clubId) {
    const [{ data: membersRaw }, { data: clubData }] = await Promise.all([
      supabase
        .from("club_members")
        .select("user_id")
        .eq("club_id", clubId)
        .eq("status", "approved"),
      supabase
        .from("clubs")
        .select("name")
        .eq("id", clubId)
        .maybeSingle(),
    ]);
    clubMemberIds = (membersRaw ?? []).map((m: any) => m.user_id as string);
    clubName = clubData?.name ?? null;
  }

  // ── Fetch posts ──
  let postsQuery = supabase
    .from("posts")
    .select(`
      id, title, content, media_url, media_type,
      created_at, club_id, author_id,
      author:profiles(first_name, last_name),
      club:clubs(name, slug)
    `)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(30);

  if (showClubView && clubId) {
    // In Club Feed view: show posts belonging to this club
    postsQuery = postsQuery.eq("club_id", clubId);
  }

  const { data: postsRaw } = await postsQuery;

  // Fetch recent events
  let eventsQuery = supabase
    .from("events")
    .select(`id, title, description, event_date, club_id, club:clubs(name, slug)`)
    .is("deleted_at", null)
    .order("event_date", { ascending: false })
    .limit(10);

  if (showClubView && clubId) {
    eventsQuery = eventsQuery.eq("club_id", clubId);
  }

  const { data: eventsRaw } = await eventsQuery;

  const postIds = (postsRaw ?? []).map((p: any) => p.id as string);

  // Batch-fetch likes + comments
  let likeCounts: Record<string, number> = {};
  let userLikedSet = new Set<string>();
  let commentsMap: Record<string, FeedComment[]> = {};

  if (postIds.length > 0) {
    const [{ data: allLikes }, { data: userLikes }, { data: allComments }] = await Promise.all([
      supabase.from("post_likes").select("post_id").in("post_id", postIds),
      user
        ? supabase.from("post_likes").select("post_id").in("post_id", postIds).eq("user_id", user.id)
        : Promise.resolve({ data: [] as { post_id: string }[] }),
      supabase
        .from("post_comments")
        .select("id, post_id, content, created_at, author:profiles(first_name, last_name)")
        .in("post_id", postIds)
        .is("deleted_at", null)
        .order("created_at", { ascending: true }),
    ]);

    for (const l of allLikes ?? []) {
      likeCounts[l.post_id] = (likeCounts[l.post_id] ?? 0) + 1;
    }
    for (const l of userLikes ?? []) {
      userLikedSet.add(l.post_id);
    }
    for (const c of (allComments ?? []) as any[]) {
      const author = Array.isArray(c.author) ? c.author[0] : c.author;
      const comment: FeedComment = {
        id: c.id,
        content: c.content,
        date: c.created_at,
        authorName: author ? `${author.first_name} ${author.last_name}`.trim() : "Member",
      };
      commentsMap[c.post_id] ??= [];
      commentsMap[c.post_id].push(comment);
    }
  }

  // Normalize posts
  const postItems: FeedItem[] = (postsRaw ?? []).map((p: any) => {
    const author = Array.isArray(p.author) ? p.author[0] : p.author;
    const club = Array.isArray(p.club) ? p.club[0] : p.club;
    const rawType = (p.media_type as string | null)?.toLowerCase();
    return {
      id: `post-${p.id}`,
      postId: p.id,
      kind: "post",
      title: p.title ?? null,
      content: p.content ?? "",
      authorName: author ? `${author.first_name} ${author.last_name}`.trim() : "Member",
      clubName: club?.name ?? null,
      clubSlug: club?.slug ?? null,
      date: p.created_at,
      eventId: null,
      mediaUrl: p.media_url ?? null,
      mediaType: rawType === "image" || rawType === "video" ? rawType : null,
      likeCount: likeCounts[p.id] ?? 0,
      commentCount: (commentsMap[p.id] ?? []).length,
      userLiked: userLikedSet.has(p.id),
      comments: commentsMap[p.id] ?? [],
    };
  });

  // Normalize events
  const eventItems: FeedItem[] = (eventsRaw ?? []).map((e: any) => {
    const club = Array.isArray(e.club) ? e.club[0] : e.club;
    return {
      id: `event-${e.id}`,
      postId: null,
      kind: "event",
      title: e.title,
      content: e.description || "No description provided.",
      authorName: "ClubDZ",
      clubName: club?.name ?? "ClubDZ",
      clubSlug: club?.slug ?? null,
      date: e.event_date,
      eventId: e.id,
      mediaUrl: null,
      mediaType: null,
      likeCount: 0,
      commentCount: 0,
      userLiked: false,
      comments: [],
    };
  });

  const feed: FeedItem[] = [...postItems, ...eventItems].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  // Count unique interacting users for club view
  const interactingUserCount = showClubView ? clubMemberIds.length : 0;

  return (
    <div className="min-h-screen bg-[var(--background)]">
      <SiteHeader />

      <main className="container-app py-8 pb-24 md:pb-8">
        {/* Page heading */}
        <div className="mx-auto mb-6 flex max-w-[680px] items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-blue-600 text-white">
              {showClubView ? <Building2 size={18} /> : <Rss size={18} />}
            </div>
            <div>
              <h1 className="text-xl font-extrabold leading-tight">
                {showClubView ? "My Club Feed" : "Community Feed"}
              </h1>
              <p className="text-xs text-[var(--muted-foreground)]">
                {showClubView
                  ? `Activity from ${clubName ?? "your club"}'s community`
                  : "Posts & events from clubs across Algeria"}
              </p>
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-[680px] space-y-4">
          {/* Tab switcher for club admins */}
          {isClubAdmin && clubId && (
            <FeedTabs currentView={view} />
          )}

          {/* Club feed stats banner */}
          {showClubView && (
            <div
              className="card-ui flex items-center gap-4 px-5 py-4"
              style={{
                background: "linear-gradient(135deg, rgba(124,92,255,0.08), rgba(59,130,246,0.06))",
                border: "1px solid rgba(124,92,255,0.15)",
              }}
            >
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
                style={{ background: "rgba(124,92,255,0.15)" }}
              >
                <Users size={18} className="text-violet-500" />
              </div>
              <div>
                <p className="text-sm font-semibold">
                  {interactingUserCount} active member{interactingUserCount !== 1 ? "s" : ""}
                </p>
                <p className="text-xs text-[var(--muted-foreground)]">
                  Showing {feed.length} post{feed.length !== 1 ? "s" : ""} & event{feed.length !== 1 ? "s" : ""} from your club
                </p>
              </div>
            </div>
          )}

          {/* Composer */}
          {user ? (
            <PostComposer initials={initials} clubId={clubId} />
          ) : (
            <div className="card-ui flex items-center justify-between gap-4 px-5 py-4">
              <p className="text-sm text-[var(--muted-foreground)]">
                📝 Join the conversation — share posts with your club community.
              </p>
              <Link
                href="/login"
                className="shrink-0 rounded-full bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-1.5 text-xs font-semibold text-white transition hover:opacity-90"
              >
                Log in
              </Link>
            </div>
          )}

          {/* Feed */}
          {feed.length === 0 ? (
            <div className="card-ui p-12 text-center">
              <Inbox size={40} className="mx-auto mb-3 text-[var(--muted-foreground)]" />
              <p className="font-semibold">
                {showClubView ? "No activity for your club yet" : "Nothing here yet"}
              </p>
              <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                {showClubView
                  ? "Posts and events from your club's members will appear here."
                  : "Be the first to post something!"}
              </p>
            </div>
          ) : (
            feed.map((item) => (
              <FeedCard key={item.id} item={item} isLoggedIn={!!user} />
            ))
          )}
        </div>
      </main>
    </div>
  );
}

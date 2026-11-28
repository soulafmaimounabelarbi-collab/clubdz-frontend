import { redirect } from "next/navigation";
import Link from "next/link";
import { MessageSquarePlus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import SiteHeader from "@/components/site-header";

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
}

function Avatar({ name, src }: { name: string; src: string | null }) {
  if (src) {
    return (
      <img src={src} alt={name} className="h-12 w-12 rounded-full object-cover shrink-0" />
    );
  }
  return (
    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-blue-600 text-sm font-bold text-white">
      {name[0]?.toUpperCase() ?? "?"}
    </div>
  );
}

export default async function MessagesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Step 1: Get all conversation IDs + their updated_at in one query
  const { data: participations } = await supabase
    .from("conversation_participants")
    .select("conversation_id, conversations(id, updated_at)")
    .eq("user_id", user.id);

  const convIds = (participations ?? []).map((p: any) => p.conversation_id as string);

  type ConvItem = {
    id: string;
    updatedAt: string;
    otherName: string;
    otherAvatar: string | null;
    lastMessage: string;
  };

  if (convIds.length === 0) {
    return (
      <div className="min-h-screen">
        <SiteHeader />
        <main className="container-app max-w-2xl py-8">
          <div className="mb-6 flex items-center justify-between">
            <h1 className="text-2xl font-bold">Messages</h1>
            <Link
              href="/messages/new"
              className="flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90"
            >
              <MessageSquarePlus size={16} />
              New Chat
            </Link>
          </div>
          <div className="card-ui p-12 text-center">
            <p className="mb-2 text-4xl">💬</p>
            <p className="text-sm text-[var(--muted-foreground)]">No conversations yet.</p>
            <Link
              href="/messages/new"
              className="mt-4 inline-block rounded-full bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2 text-sm font-semibold text-white"
            >
              Start a conversation
            </Link>
          </div>
        </main>
      </div>
    );
  }

  // Step 2: Batch-fetch other participants + last messages in parallel (3 queries total)
  const [{ data: otherParticipants }, { data: allMessages }] = await Promise.all([
    supabase
      .from("conversation_participants")
      .select("conversation_id, user_id, profiles(first_name, last_name, profile_picture)")
      .in("conversation_id", convIds)
      .neq("user_id", user.id),
    supabase
      .from("messages")
      .select("conversation_id, content, media_url, created_at")
      .in("conversation_id", convIds)
      .order("created_at", { ascending: false }),
  ]);

  // Build lookup maps
  const otherByConv = new Map<string, { name: string; avatar: string | null }>();
  for (const row of otherParticipants ?? []) {
    const r = row as any;
    if (otherByConv.has(r.conversation_id)) continue; // take first
    const p = Array.isArray(r.profiles) ? r.profiles[0] : r.profiles;
    otherByConv.set(r.conversation_id, {
      name: p ? `${p.first_name} ${p.last_name}`.trim() : "Unknown",
      avatar: p?.profile_picture ?? null,
    });
  }

  const lastMsgByConv = new Map<string, string>();
  for (const msg of allMessages ?? []) {
    const m = msg as any;
    if (!lastMsgByConv.has(m.conversation_id)) {
      lastMsgByConv.set(
        m.conversation_id,
        m.content ?? (m.media_url ? "📎 Media" : "No messages yet")
      );
    }
  }

  // Assemble and sort
  const convItems: ConvItem[] = convIds.map((id) => {
    const participation = (participations ?? []).find((p: any) => p.conversation_id === id);
    const conv = (participation as any)?.conversations;
    const updatedAt =
      (Array.isArray(conv) ? conv[0]?.updated_at : conv?.updated_at) ?? new Date().toISOString();
    const other = otherByConv.get(id) ?? { name: "Unknown", avatar: null };

    return {
      id,
      updatedAt,
      otherName: other.name,
      otherAvatar: other.avatar,
      lastMessage: lastMsgByConv.get(id) ?? "No messages yet",
    };
  });

  convItems.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="container-app max-w-2xl py-8">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-2xl font-bold">Messages</h1>
          <Link
            href="/messages/new"
            className="flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90"
          >
            <MessageSquarePlus size={16} />
            New Chat
          </Link>
        </div>

        <div className="space-y-2">
          {convItems.map((c) => (
            <Link key={c.id} href={`/messages/${c.id}`}>
              <div className="card-ui flex items-center gap-4 p-4 transition hover:border-violet-400/40">
                <Avatar name={c.otherName} src={c.otherAvatar} />
                <div className="min-w-0 flex-1">
                  <p className="font-bold truncate">{c.otherName}</p>
                  <p className="truncate text-sm text-[var(--muted-foreground)]">
                    {c.lastMessage}
                  </p>
                </div>
                <span className="shrink-0 text-xs text-[var(--muted-foreground)]">
                  {timeAgo(c.updatedAt)}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}

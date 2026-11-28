import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Message } from "@/hooks/useMessages";
import ChatBox from "@/components/ChatBox";

export default async function ConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Verify participant
  const { data: participation } = await supabase
    .from("conversation_participants")
    .select("conversation_id")
    .eq("conversation_id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!participation) redirect("/messages");

  // Fetch other participant profile
  const { data: otherParticipants } = await supabase
    .from("conversation_participants")
    .select("user_id, profiles(first_name, last_name, profile_picture)")
    .eq("conversation_id", id)
    .neq("user_id", user.id);

  const other = otherParticipants?.[0];
  const otherProfile = Array.isArray(other?.profiles) ? other.profiles[0] : other?.profiles;
  const otherName = otherProfile
    ? `${otherProfile.first_name} ${otherProfile.last_name}`.trim()
    : "Unknown";

  // Initial messages
  const { data: rawMessages } = await supabase
    .from("messages")
    .select("id, conversation_id, sender_id, content, media_url, created_at, sender:profiles(first_name, last_name, profile_picture)")
    .eq("conversation_id", id)
    .order("created_at", { ascending: true });

  const initialMessages: Message[] = (rawMessages || []).map((m: any) => ({
    id: m.id,
    conversation_id: m.conversation_id,
    sender_id: m.sender_id,
    content: m.content,
    media_url: m.media_url,
    created_at: m.created_at,
    sender: Array.isArray(m.sender) ? m.sender[0] ?? null : m.sender ?? null,
  }));

  return (
    <ChatBox
      conversationId={id}
      currentUserId={user.id}
      otherName={otherName}
      otherAvatar={(otherProfile as any)?.profile_picture ?? null}
      initialMessages={initialMessages}
    />
  );
}

"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function sendMessage(
  conversationId: string,
  content: string,
  mediaUrl?: string
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not logged in" };

  const trimmed = content.trim();
  if (!trimmed && !mediaUrl) return { error: "Message cannot be empty" };

  // Verify caller is actually a participant (prevents spoofed conversation IDs)
  const { data: participation } = await supabase
    .from("conversation_participants")
    .select("conversation_id")
    .eq("conversation_id", conversationId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!participation) return { error: "You are not part of this conversation" };

  const { error } = await supabase.from("messages").insert({
    conversation_id: conversationId,
    sender_id: user.id,
    content: trimmed || null,
    media_url: mediaUrl || null,
  });

  if (error) {
    console.error("[sendMessage] insert error:", error);
    return { error: error.message };
  }

  // Notify other participant(s)
  const { data: others } = await supabase
    .from("conversation_participants")
    .select("user_id")
    .eq("conversation_id", conversationId)
    .neq("user_id", user.id);

  if (others && others.length > 0) {
    const { data: senderProfile } = await supabase
      .from("profiles")
      .select("first_name, last_name")
      .eq("id", user.id)
      .maybeSingle();

    const senderName = senderProfile
      ? `${senderProfile.first_name} ${senderProfile.last_name}`.trim()
      : "Someone";

    const { error: notifErr } = await supabase.from("notifications").insert(
      others.map((p) => ({
        user_id: p.user_id,
        type: "message",
        title: "New message 💬",
        message: `${senderName} sent you a message`,
        link: `/messages/${conversationId}`,
        is_read: false,
      }))
    );
    if (notifErr) console.error("[sendMessage] notification error:", notifErr);
  }

  revalidatePath(`/messages/${conversationId}`);
  return { success: true };
}

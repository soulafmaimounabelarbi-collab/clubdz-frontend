"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

/**
 * Start (or resume) a 1-to-1 conversation with another user.
 * Called from "Contact" buttons on Club / Sponsor profiles.
 * Returns the conversation ID so the caller can redirect.
 */
export async function startConversation(otherUserId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // 1. Check if a conversation already exists between the two users
  const { data: myConvs } = await supabase
    .from("conversation_participants")
    .select("conversation_id")
    .eq("user_id", user.id);

  const myIds = (myConvs ?? []).map((r: any) => r.conversation_id as string);

  if (myIds.length > 0) {
    const { data: shared } = await supabase
      .from("conversation_participants")
      .select("conversation_id")
      .eq("user_id", otherUserId)
      .in("conversation_id", myIds)
      .limit(1);

    if (shared && shared.length > 0) {
      return { conversationId: shared[0].conversation_id };
    }
  }

  // 2. Create a new conversation
  const { data: conv, error: convErr } = await supabase
    .from("conversations")
    .insert({})
    .select("id")
    .single();

  if (convErr || !conv) {
    return { error: convErr?.message ?? "Could not create conversation" };
  }

  // 3. Insert both participants
  const { error: partErr } = await supabase
    .from("conversation_participants")
    .insert([
      { conversation_id: conv.id, user_id: user.id },
      { conversation_id: conv.id, user_id: otherUserId },
    ]);

  if (partErr) {
    return { error: `Could not add participants: ${partErr.message}` };
  }

  return { conversationId: conv.id };
}

"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function joinClub(clubId: string, slug: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "You must be logged in to join a club." };

  const { error } = await supabase.from("club_members").insert({
    club_id: clubId,
    user_id: user.id,
    role: "member",
    status: "pending",
  });

  if (error) {
    console.error("[joinClub] insert error:", error);
    if (error.code === "23505") return { error: "You are already a member of this club." };
    return { error: error.message };
  }

  await supabase.from("notifications").insert({
    user_id: user.id,
    title: "Club joined!",
    message: "You have successfully joined the club.",
    type: "club",
    is_read: false,
  });

  revalidatePath(`/clubs/${slug}`);
  return { success: true };
}

export async function leaveClub(clubId: string, slug: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "You must be logged in." };

  await supabase.from("club_members").delete().eq("club_id", clubId).eq("user_id", user.id);

  revalidatePath(`/clubs/${slug}`);
  return { success: true };
}

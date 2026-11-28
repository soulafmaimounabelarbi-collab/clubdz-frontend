"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function createPost(formData: FormData) {
  const content = (formData.get("content") as string | null)?.trim();
  const clubId = (formData.get("club_id") as string | null)?.trim() || null;
  const mediaUrl = (formData.get("media_url") as string | null)?.trim() || null;
  const mediaType = (formData.get("media_type") as string | null)?.trim() || null;

  if (!content) return { error: "Post content cannot be empty." };
  if (!clubId) return { error: "No club linked to your account." };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "You must be logged in to post." };

  const { error } = await supabase.from("posts").insert({
    author_id: user.id,
    content,
    club_id: clubId,
    media_url: mediaUrl,
    media_type: mediaType,
  });

  if (error) {
    console.error("[createPost] insert error:", error);
    return { error: error.message };
  }

  revalidatePath("/feed");
  return { success: true };
}

export async function likePost(postId: string) {
  if (!postId) return;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  const { error } = await supabase
    .from("post_likes")
    .insert({ post_id: postId, user_id: user.id });

  if (error?.code === "23505") {
    // Already liked — toggle off
    await supabase
      .from("post_likes")
      .delete()
      .eq("post_id", postId)
      .eq("user_id", user.id);
    revalidatePath("/feed");
    return;
  }

  if (!error) {
    // Notify post author (skip self-likes)
    const { data: post } = await supabase
      .from("posts")
      .select("author_id")
      .eq("id", postId)
      .maybeSingle();

    if (post && post.author_id !== user.id) {
      const { data: liker } = await supabase
        .from("profiles")
        .select("first_name, last_name")
        .eq("id", user.id)
        .maybeSingle();

      const likerName = liker
        ? `${liker.first_name} ${liker.last_name}`.trim()
        : "Someone";

      const { error: notifErr } = await supabase.from("notifications").insert({
        user_id: post.author_id,
        type: "like",
        title: "New like ❤️",
        message: `${likerName} liked your post`,
        link: `/feed#${postId}`,
        is_read: false,
      });
      if (notifErr) console.error("[likePost] notification error:", notifErr);
    }
  }

  revalidatePath("/feed");
}

export async function addComment(postId: string, content: string) {
  if (!postId || !content.trim()) return { error: "Invalid input" };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not logged in" };

  const { error } = await supabase.from("post_comments").insert({
    post_id: postId,
    author_id: user.id,
    content: content.trim(),
  });

  if (error) return { error: error.message };

  // Notify post author (skip self-comments)
  const { data: post } = await supabase
    .from("posts")
    .select("author_id")
    .eq("id", postId)
    .maybeSingle();

  if (post && post.author_id !== user.id) {
    const { data: commenter } = await supabase
      .from("profiles")
      .select("first_name, last_name")
      .eq("id", user.id)
      .maybeSingle();

    const name = commenter
      ? `${commenter.first_name} ${commenter.last_name}`.trim()
      : "Someone";

    const { error: notifErr } = await supabase.from("notifications").insert({
      user_id: post.author_id,
      type: "comment",
      title: "New comment 💬",
      message: `${name} commented on your post`,
      link: `/feed#${postId}`,
      is_read: false,
    });
    if (notifErr) console.error("[addComment] notification error:", notifErr);
  }

  revalidatePath("/feed");
  return { success: true };
}

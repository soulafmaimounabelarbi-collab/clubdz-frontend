"use client";

import { useState, useTransition } from "react";
import { likePost, addComment } from "@/app/feed/actions";

export function usePosts(postId: string, initialLiked: boolean, initialLikeCount: number) {
  const [liked, setLiked] = useState(initialLiked);
  const [likeCount, setLikeCount] = useState(initialLikeCount);
  const [isPending, startTransition] = useTransition();

  function toggleLike() {
    const wasLiked = liked;
    setLiked(!wasLiked);
    setLikeCount((c) => (wasLiked ? c - 1 : c + 1));
    startTransition(async () => {
      await likePost(postId);
    });
  }

  function submitComment(content: string) {
    startTransition(async () => {
      await addComment(postId, content);
    });
  }

  return { liked, likeCount, isPending, toggleLike, submitComment };
}

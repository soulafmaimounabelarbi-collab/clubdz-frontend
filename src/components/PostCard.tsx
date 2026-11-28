"use client";

import { useState } from "react";
import Link from "next/link";
import { Heart, MessageCircle, Share2, Check, Calendar } from "lucide-react";
import { usePosts } from "@/hooks/usePosts";

export type PostCardComment = {
  id: string;
  content: string;
  date: string;
  authorName: string;
};

export type PostCardItem = {
  id: string;
  postId: string | null;
  kind: "post" | "event";
  title: string | null;
  content: string;
  authorName: string;
  clubName: string | null;
  clubSlug: string | null;
  date: string;
  eventId: string | null;
  mediaUrl: string | null;
  mediaType: "image" | "video" | null;
  likeCount: number;
  commentCount: number;
  userLiked: boolean;
  comments: PostCardComment[];
  isLoggedIn: boolean;
};

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function ClubAvatar({ name, size = "md" }: { name: string | null; size?: "sm" | "md" }) {
  const sz = size === "sm" ? "h-7 w-7 text-[10px]" : "h-11 w-11 text-sm";
  return (
    <div className={`flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-blue-600 font-bold text-white ${sz}`}>
      {name?.[0]?.toUpperCase() ?? "🏛"}
    </div>
  );
}

// Only mounted when item.postId is a real string — keeps hook calls unconditional
function PostInteractions({
  postId,
  initialLiked,
  initialLikeCount,
  initialComments,
  isLoggedIn,
}: {
  postId: string;
  initialLiked: boolean;
  initialLikeCount: number;
  initialComments: PostCardComment[];
  isLoggedIn: boolean;
}) {
  const { liked, likeCount, isPending, toggleLike, submitComment } = usePosts(
    postId,
    initialLiked,
    initialLikeCount
  );
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<PostCardComment[]>(initialComments);
  const [commentText, setCommentText] = useState("");
  const [copied, setCopied] = useState(false);

  function handleComment(e: React.FormEvent) {
    e.preventDefault();
    const text = commentText.trim();
    if (!text) return;
    setCommentText("");
    setComments((c) => [
      ...c,
      { id: `tmp-${Date.now()}`, content: text, date: new Date().toISOString(), authorName: "You" },
    ]);
    submitComment(text);
  }

  async function handleShare() {
    const url = `${window.location.origin}/feed#${postId}`;
    if (navigator.share) {
      try { await navigator.share({ url }); return; } catch {}
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  }

  return (
    <>
      <div className="mt-4 flex items-center gap-1 border-t border-[var(--border)] pt-3">
        <button
          onClick={() => isLoggedIn && toggleLike()}
          disabled={!isLoggedIn || isPending}
          className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition disabled:cursor-default ${
            liked ? "bg-rose-500/10 text-rose-500" : "text-[var(--muted-foreground)] hover:bg-rose-500/10 hover:text-rose-500"
          }`}
        >
          <Heart size={15} fill={liked ? "currentColor" : "none"} />
          {likeCount > 0 && <span className="text-xs">{likeCount}</span>}
        </button>

        <button
          onClick={() => setShowComments((v) => !v)}
          className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition ${
            showComments ? "bg-blue-500/10 text-blue-500" : "text-[var(--muted-foreground)] hover:bg-blue-500/10 hover:text-blue-500"
          }`}
        >
          <MessageCircle size={15} />
          {comments.length > 0 && <span className="text-xs">{comments.length}</span>}
        </button>

        <button
          onClick={handleShare}
          className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition ${
            copied ? "bg-emerald-500/10 text-emerald-600" : "text-[var(--muted-foreground)] hover:bg-violet-500/10 hover:text-violet-600"
          }`}
        >
          {copied ? <Check size={15} /> : <Share2 size={15} />}
          <span className="text-xs hidden sm:inline">{copied ? "Copied!" : "Share"}</span>
        </button>
      </div>

      {showComments && (
        <div className="mt-3 border-t border-[var(--border)] pt-3 space-y-2.5">
          {comments.length === 0 ? (
            <p className="py-2 text-center text-xs text-[var(--muted-foreground)]">
              💬 No comments yet — be the first!
            </p>
          ) : (
            comments.map((c) => (
              <div key={c.id} className="flex gap-2">
                <ClubAvatar name={c.authorName} size="sm" />
                <div className="flex-1 rounded-2xl bg-[var(--muted)] px-3 py-2 text-xs">
                  <span className="font-semibold">{c.authorName} </span>
                  <span className="text-[var(--muted-foreground)]">{c.content}</span>
                </div>
              </div>
            ))
          )}
          {isLoggedIn ? (
            <form onSubmit={handleComment} className="flex gap-2">
              <input
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a comment…"
                className="flex-1 rounded-full border border-[var(--border)] bg-[var(--muted)] px-4 py-2 text-xs outline-none focus:border-violet-500"
              />
              <button
                type="submit"
                disabled={!commentText.trim() || isPending}
                className="rounded-full bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
              >
                Post
              </button>
            </form>
          ) : (
            <p className="text-center text-xs text-[var(--muted-foreground)]">
              <Link href="/login" className="font-semibold text-violet-600">Log in</Link> to comment.
            </p>
          )}
        </div>
      )}
    </>
  );
}

export default function PostCard({ item }: { item: PostCardItem }) {
  return (
    <div className="card-ui overflow-hidden p-5">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          {item.clubSlug ? (
            <Link href={`/clubs/${item.clubSlug}`}><ClubAvatar name={item.clubName} /></Link>
          ) : (
            <ClubAvatar name={item.clubName} />
          )}
          <div>
            <p className="font-bold leading-tight">{item.clubName ?? item.authorName}</p>
            <p className="text-xs text-[var(--muted-foreground)]">
              {item.clubName ? `by ${item.authorName} · ` : "Community · "}
              {new Date(item.date).toLocaleDateString("en-GB")}
            </p>
          </div>
        </div>
        {item.kind === "event" && (
          <span className="flex items-center gap-1 rounded-full bg-violet-500/10 px-2.5 py-1 text-xs font-semibold text-violet-600">
            <Calendar size={11} /> Event
          </span>
        )}
      </div>

      {/* Body */}
      <div className="mt-4">
        {item.kind === "event" && item.eventId ? (
          <Link href={`/events/${item.eventId}`}>
            <h3 className="font-bold leading-snug hover:text-violet-600 transition-colors">{item.title}</h3>
          </Link>
        ) : (
          item.title && <h3 className="font-bold leading-snug">{item.title}</h3>
        )}
        <p className="mt-2 text-sm leading-relaxed text-[var(--muted-foreground)] line-clamp-3">
          {item.content}
        </p>

        {item.mediaType === "image" && item.mediaUrl && (
          <img src={item.mediaUrl} alt="Post image" className="mt-3 w-full rounded-2xl object-cover max-h-72" />
        )}
        {item.mediaType === "video" && item.mediaUrl && (
          <video src={item.mediaUrl} controls className="mt-3 w-full rounded-2xl max-h-72 bg-black" />
        )}
      </div>

      {/* Interactions */}
      {item.kind === "post" && item.postId ? (
        <PostInteractions
          postId={item.postId}
          initialLiked={item.userLiked}
          initialLikeCount={item.likeCount}
          initialComments={item.comments}
          isLoggedIn={item.isLoggedIn}
        />
      ) : item.kind === "event" && item.eventId ? (
        <div className="mt-4 border-t border-[var(--border)] pt-3">
          <Link
            href={`/events/${item.eventId}`}
            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-1.5 text-xs font-semibold text-white transition hover:opacity-90"
          >
            <Calendar size={12} /> View Event →
          </Link>
        </div>
      ) : null}
    </div>
  );
}

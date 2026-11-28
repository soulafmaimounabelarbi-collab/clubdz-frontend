"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  Heart, MessageCircle, Share2, Check, Calendar,
  Image as ImageIcon, Video, MoreHorizontal,
} from "lucide-react";
import { likePost, addComment } from "./actions";

export type FeedComment = {
  id: string;
  content: string;
  date: string;
  authorName: string;
};

export type FeedItem = {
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
  comments: FeedComment[];
};

function formatDate(date: string) {
  const d = new Date(date);
  const now = Date.now();
  const diff = now - d.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function ClubAvatar({ name, size = "md" }: { name: string | null; size?: "sm" | "md" }) {
  const sz = size === "sm" ? "h-7 w-7 text-[10px]" : "h-11 w-11 text-sm";
  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-blue-600 font-bold text-white ${sz}`}
    >
      {name?.[0]?.toUpperCase() ?? "🏛"}
    </div>
  );
}

export default function FeedCard({
  item,
  isLoggedIn,
}: {
  item: FeedItem;
  isLoggedIn: boolean;
}) {
  const [liked, setLiked] = useState(item.userLiked);
  const [likeCount, setLikeCount] = useState(item.likeCount);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<FeedComment[]>(item.comments);
  const [commentText, setCommentText] = useState("");
  const [copied, setCopied] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleLike() {
    if (!isLoggedIn || !item.postId) return;
    const wasLiked = liked;
    setLiked(!wasLiked);
    setLikeCount((c) => (wasLiked ? c - 1 : c + 1));
    startTransition(async () => { await likePost(item.postId!); });
  }

  function handleComment(e: React.FormEvent) {
    e.preventDefault();
    const text = commentText.trim();
    if (!text || !item.postId) return;
    setCommentText("");
    setComments((c) => [
      ...c,
      { id: `tmp-${Date.now()}`, content: text, date: new Date().toISOString(), authorName: "You" },
    ]);
    startTransition(async () => { await addComment(item.postId!, text); });
  }

  async function handleShare() {
    const url = item.postId
      ? `${window.location.origin}/feed#${item.postId}`
      : window.location.href;
    if (navigator.share) {
      try { await navigator.share({ title: item.title ?? "ClubDZ", url }); return; } catch {}
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  }

  const isPost = item.kind === "post" && !!item.postId;

  return (
    <article className="card-ui overflow-hidden" id={item.postId ?? undefined}>
      {/* ── Header ── */}
      <div className="flex items-start justify-between px-5 pt-5">
        <div className="flex items-center gap-3">
          {item.clubSlug ? (
            <Link href={`/clubs/${item.clubSlug}`}>
              <ClubAvatar name={item.clubName} />
            </Link>
          ) : (
            <ClubAvatar name={item.clubName} />
          )}
          <div>
            <p className="font-bold leading-tight text-[var(--foreground)]">
              {item.clubName ?? item.authorName}
            </p>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-[var(--muted-foreground)]">
              {item.clubName && (
                <>
                  <span>by {item.authorName}</span>
                  <span>·</span>
                </>
              )}
              <span>{formatDate(item.date)}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {item.kind === "event" && (
            <span className="flex items-center gap-1 rounded-full bg-violet-500/10 px-2.5 py-1 text-xs font-semibold text-violet-600">
              <Calendar size={11} />
              Event
            </span>
          )}
          {item.mediaType === "image" && (
            <span className="flex items-center gap-1 rounded-full bg-blue-500/10 px-2 py-1 text-[10px] font-semibold text-blue-500">
              <ImageIcon size={10} /> Photo
            </span>
          )}
          {item.mediaType === "video" && (
            <span className="flex items-center gap-1 rounded-full bg-rose-500/10 px-2 py-1 text-[10px] font-semibold text-rose-500">
              <Video size={10} /> Video
            </span>
          )}
        </div>
      </div>

      {/* ── Body ── */}
      <div className="px-5 pt-3">
        {item.kind === "event" && item.eventId ? (
          <Link href={`/events/${item.eventId}`}>
            <h3 className="font-bold leading-snug hover:text-violet-600 transition-colors">
              {item.title}
            </h3>
          </Link>
        ) : (
          item.title && (
            <h3 className="font-bold leading-snug text-[var(--foreground)]">{item.title}</h3>
          )
        )}
        <p className="mt-2 text-sm leading-relaxed text-[var(--muted-foreground)] line-clamp-4">
          {item.content}
        </p>
      </div>

      {/* ── Media ── */}
      {item.mediaType === "image" && item.mediaUrl && (
        <div className="mt-3 px-5">
          <img
            src={item.mediaUrl}
            alt="Post image"
            className="w-full rounded-2xl object-cover max-h-80"
            loading="lazy"
          />
        </div>
      )}
      {item.mediaType === "video" && item.mediaUrl && (
        <div className="mt-3 px-5">
          <video
            src={item.mediaUrl}
            controls
            className="w-full rounded-2xl max-h-80 bg-black"
          />
        </div>
      )}

      {/* ── Action bar ── */}
      <div className="mt-4 flex items-center gap-1 border-t border-[var(--border)] px-4 py-2.5">
        {isPost ? (
          <>
            {/* Like */}
            <button
              onClick={handleLike}
              disabled={!isLoggedIn || isPending}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition disabled:cursor-default ${
                liked
                  ? "text-rose-500 bg-rose-500/10"
                  : "text-[var(--muted-foreground)] hover:bg-rose-500/10 hover:text-rose-500"
              }`}
              title={isLoggedIn ? (liked ? "Unlike" : "Like") : "Log in to like"}
            >
              <Heart size={15} fill={liked ? "currentColor" : "none"} />
              {likeCount > 0 && <span className="text-xs">{likeCount}</span>}
            </button>

            {/* Comment */}
            <button
              onClick={() => setShowComments((v) => !v)}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition ${
                showComments
                  ? "bg-blue-500/10 text-blue-500"
                  : "text-[var(--muted-foreground)] hover:bg-blue-500/10 hover:text-blue-500"
              }`}
              title="Comments"
            >
              <MessageCircle size={15} />
              {comments.length > 0 && <span className="text-xs">{comments.length}</span>}
            </button>

            {/* Share */}
            <button
              onClick={handleShare}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition ${
                copied
                  ? "bg-emerald-500/10 text-emerald-600"
                  : "text-[var(--muted-foreground)] hover:bg-violet-500/10 hover:text-violet-600"
              }`}
              title="Share"
            >
              {copied ? <Check size={15} /> : <Share2 size={15} />}
              <span className="text-xs hidden sm:inline">{copied ? "Copied!" : "Share"}</span>
            </button>
          </>
        ) : (
          /* Placeholder actions for events */
          <>
            <button className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-[var(--muted-foreground)] hover:bg-rose-500/10 hover:text-rose-500 transition">
              <Heart size={15} />
            </button>
            <button className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-[var(--muted-foreground)] hover:bg-blue-500/10 hover:text-blue-500 transition">
              <MessageCircle size={15} />
            </button>
          </>
        )}

        {/* Event CTA */}
        {item.kind === "event" && item.eventId && (
          <Link
            href={`/events/${item.eventId}`}
            className="ml-auto flex items-center gap-1.5 rounded-full bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-1.5 text-xs font-semibold text-white transition hover:opacity-90"
          >
            <Calendar size={12} />
            Register
          </Link>
        )}
      </div>

      {/* ── Comments section ── */}
      {isPost && showComments && (
        <div className="border-t border-[var(--border)] px-5 pb-4 pt-3 space-y-3">
          {comments.length === 0 ? (
            <p className="py-2 text-center text-xs text-[var(--muted-foreground)]">
              💬 No comments yet — be the first!
            </p>
          ) : (
            <div className="space-y-2.5">
              {comments.map((c) => (
                <div key={c.id} className="flex gap-2.5">
                  <ClubAvatar name={c.authorName} size="sm" />
                  <div className="flex-1 rounded-2xl bg-[var(--muted)] px-3.5 py-2.5 text-xs">
                    <span className="font-semibold text-[var(--foreground)]">{c.authorName} </span>
                    <span className="text-[var(--muted-foreground)]">{c.content}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {isLoggedIn ? (
            <form onSubmit={handleComment} className="flex gap-2 pt-1">
              <input
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a comment…"
                className="flex-1 rounded-full border border-[var(--border)] bg-[var(--muted)] px-4 py-2 text-xs outline-none focus:border-violet-500 transition"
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
            <p className="pt-1 text-center text-xs text-[var(--muted-foreground)]">
              <Link href="/login" className="font-semibold text-violet-600 hover:underline">
                Log in
              </Link>{" "}
              to comment.
            </p>
          )}
        </div>
      )}
    </article>
  );
}

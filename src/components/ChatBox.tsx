"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { ChevronLeft, ImageIcon, Send, X, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useMessages } from "@/hooks/useMessages";
import type { Message } from "@/hooks/useMessages";
import { sendMessage } from "@/app/messages/[id]/actions";
import MessageBubble from "./MessageBubble";

export default function ChatBox({
  conversationId,
  currentUserId,
  otherName,
  otherAvatar,
  initialMessages,
}: {
  conversationId: string;
  currentUserId: string;
  otherName: string;
  otherAvatar: string | null;
  initialMessages: Message[];
}) {
  const messages = useMessages(conversationId, initialMessages);
  const [text, setText] = useState("");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const bottomRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const supabase = useRef(createClient()).current;

  // Scroll to latest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Only image attachments are supported.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be under 5 MB.");
      return;
    }

    setUploading(true);
    setError(null);
    const ext = file.name.split(".").pop() ?? "jpg";
    const path = `${currentUserId}/${Date.now()}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("message-media")
      .upload(path, file, { upsert: true });

    if (uploadError) {
      setError(uploadError.message);
      setUploading(false);
      return;
    }

    const { data } = supabase.storage.from("message-media").getPublicUrl(path);
    setUploadedUrl(data.publicUrl);
    setPreviewUrl(URL.createObjectURL(file));
    setUploading(false);
  }

  function clearMedia() {
    setPreviewUrl(null);
    setUploadedUrl(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if ((!text.trim() && !uploadedUrl) || isPending || uploading) return;

    const content = text.trim();
    const media = uploadedUrl ?? undefined;
    setText("");
    clearMedia();
    setError(null);

    startTransition(async () => {
      const result = await sendMessage(conversationId, content, media);
      if (result?.error) setError(result.error);
    });
  }

  // Group messages: show avatar only for the first in a consecutive sequence from same sender
  function showAvatar(index: number): boolean {
    if (index === messages.length - 1) return true;
    return messages[index].sender_id !== messages[index + 1].sender_id;
  }

  const isLoading = isPending || uploading;

  return (
    <div className="flex h-[100dvh] flex-col bg-[var(--background)]">
      {/* ── Header ── */}
      <div className="flex shrink-0 items-center gap-3 border-b border-[var(--border)] bg-[var(--card)] px-4 py-3">
        <Link
          href="/messages"
          className="rounded-full p-1.5 text-[var(--muted-foreground)] hover:bg-[var(--muted)] transition"
        >
          <ChevronLeft size={20} />
        </Link>

        {otherAvatar ? (
          <div className="relative">
            <img src={otherAvatar} alt={otherName} className="h-9 w-9 rounded-full object-cover" />
            <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-[var(--card)]" title="Online" />
          </div>
        ) : (
          <div className="relative">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-blue-600 text-sm font-bold text-white">
              {otherName[0]?.toUpperCase() ?? "?"}
            </div>
            <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-[var(--card)]" />
          </div>
        )}

        <div>
          <p className="font-bold leading-tight">{otherName}</p>
          <p className="flex items-center gap-1 text-[11px] text-emerald-500 font-medium">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Active now
          </p>
        </div>
      </div>

      {/* ── Messages ── */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <p className="mb-2 text-5xl">👋</p>
            <p className="font-semibold text-[var(--foreground)]">Say hello to {otherName}!</p>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">
              This is the beginning of your conversation.
            </p>
          </div>
        ) : (
          <div className="space-y-1">
            {messages.map((m, i) => (
              <MessageBubble
                key={m.id}
                message={m}
                isMine={m.sender_id === currentUserId}
                showAvatar={showAvatar(i)}
              />
            ))}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* ── Image preview ── */}
      {previewUrl && (
        <div className="shrink-0 px-4 pb-2">
          <div className="relative inline-block">
            <img src={previewUrl} alt="Attachment preview" className="h-20 rounded-2xl object-cover border border-[var(--border)]" />
            <button
              onClick={clearMedia}
              className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-white shadow hover:bg-red-600 transition"
            >
              <X size={11} />
            </button>
          </div>
        </div>
      )}

      {/* ── Error ── */}
      {error && (
        <p className="shrink-0 px-4 pb-1 text-xs text-red-500">⚠️ {error}</p>
      )}

      {/* ── Input bar ── */}
      <form
        onSubmit={handleSubmit}
        className="flex shrink-0 items-center gap-2 border-t border-[var(--border)] bg-[var(--card)] px-4 py-3"
      >
        {/* Hidden file input */}
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileChange}
        />

        {/* Attach button */}
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={isLoading}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--muted-foreground)] hover:bg-[var(--muted)] transition disabled:opacity-50"
          title="Attach image"
        >
          {uploading ? <Loader2 size={18} className="animate-spin" /> : <ImageIcon size={18} />}
        </button>

        {/* Text input */}
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSubmit(e as any);
            }
          }}
          placeholder={uploading ? "Uploading image…" : "Type a message…"}
          disabled={uploading}
          className="flex-1 rounded-full border border-[var(--border)] bg-[var(--muted)] px-4 py-2.5 text-sm outline-none focus:border-violet-500 transition disabled:opacity-60"
        />

        {/* Send button */}
        <button
          type="submit"
          disabled={(!text.trim() && !uploadedUrl) || isLoading}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-blue-600 text-white shadow transition hover:opacity-90 disabled:opacity-50"
          title="Send"
        >
          {isPending ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
        </button>
      </form>
    </div>
  );
}

"use client";

import type { Message } from "@/hooks/useMessages";

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function Avatar({ name, src }: { name: string; src: string | null }) {
  if (src) {
    return <img src={src} alt={name} className="h-8 w-8 rounded-full object-cover shrink-0" />;
  }
  return (
    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-blue-600 text-[11px] font-bold text-white">
      {name[0]?.toUpperCase() ?? "?"}
    </div>
  );
}

export default function MessageBubble({
  message,
  isMine,
  showAvatar = true,
}: {
  message: Message;
  isMine: boolean;
  showAvatar?: boolean;
}) {
  const senderName = message.sender
    ? `${message.sender.first_name} ${message.sender.last_name}`.trim()
    : "Unknown";

  return (
    <div className={`flex items-end gap-2 ${isMine ? "flex-row-reverse" : "flex-row"}`}>
      {/* Avatar — only for received messages */}
      {!isMine ? (
        showAvatar ? (
          <Avatar name={senderName} src={message.sender?.profile_picture ?? null} />
        ) : (
          <div className="w-8 shrink-0" /> // spacer to align consecutive messages
        )
      ) : null}

      <div className={`flex flex-col gap-1 max-w-[72%] sm:max-w-[60%] ${isMine ? "items-end" : "items-start"}`}>
        {/* Bubble */}
        {message.content && (
          <div
            className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed break-words ${
              isMine
                ? "bg-gradient-to-br from-violet-600 to-blue-600 text-white rounded-br-sm"
                : "bg-[var(--muted)] text-[var(--foreground)] rounded-bl-sm border border-[var(--border)]"
            }`}
          >
            {message.content}
          </div>
        )}

        {/* Image attachment */}
        {message.media_url && (
          <img
            src={message.media_url}
            alt="Attachment"
            className="max-w-[220px] rounded-2xl object-cover cursor-pointer shadow-md hover:opacity-90 transition"
            onClick={() => window.open(message.media_url!, "_blank")}
          />
        )}

        {/* Timestamp */}
        <span className={`text-[10px] text-[var(--muted-foreground)] px-1 ${isMine ? "text-right" : "text-left"}`}>
          {formatTime(message.created_at)}
        </span>
      </div>
    </div>
  );
}

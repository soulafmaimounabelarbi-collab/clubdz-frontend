"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, X } from "lucide-react";
import { useNotifications } from "@/hooks/useNotifications";
import type { Notification } from "@/hooks/useNotifications";
import { createClient } from "@/lib/supabase/client";

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function NotificationBell({
  userId,
  initialNotifications,
}: {
  userId: string;
  initialNotifications: Notification[];
}) {
  const { notifications, unreadCount, markAllRead, removeLocal } = useNotifications(
    userId,
    initialNotifications
  );
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const supabase = useRef(createClient()).current;

  // Close on outside click
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  function handleToggle() {
    const next = !open;
    setOpen(next);
    // Mark all read when opening the panel
    if (next && unreadCount > 0) markAllRead();
  }

  async function dismissOne(id: string) {
    // Optimistic local removal first
    removeLocal(id);
    await supabase.from("notifications").delete().eq("id", id).eq("user_id", userId);
  }

  return (
    <div className="relative" ref={panelRef}>
      <button
        onClick={handleToggle}
        className="relative rounded-full p-2 hover:bg-[var(--muted)] transition"
        aria-label="Notifications"
      >
        <Bell size={20} />
        {unreadCount > 0 && (
          <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white leading-none">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-80 rounded-2xl border border-[var(--border)] bg-[var(--card)] shadow-xl animate-scale-in">
          <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
            <h3 className="font-bold text-sm">Notifications</h3>
            {notifications.length > 0 && (
              <button
                onClick={markAllRead}
                className="text-xs text-violet-500 hover:underline"
              >
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto">
            {notifications.length === 0 ? (
              <p className="py-8 text-center text-sm text-[var(--muted-foreground)]">
                All caught up!
              </p>
            ) : (
              notifications.slice(0, 20).map((n) => (
                <div
                  key={n.id}
                  className={`flex items-start gap-3 border-b border-[var(--border)] px-4 py-3 last:border-0 ${
                    !n.is_read ? "bg-violet-500/5" : ""
                  }`}
                >
                  <div className="flex-1 min-w-0">
                    {n.link ? (
                      <Link
                        href={n.link}
                        onClick={() => setOpen(false)}
                        className="block"
                      >
                        {n.title && (
                          <p className="text-xs font-bold text-[var(--foreground)] truncate">
                            {n.title}
                          </p>
                        )}
                        <p className="text-sm leading-snug hover:text-violet-600 transition-colors">
                          {n.message}
                        </p>
                      </Link>
                    ) : (
                      <>
                        {n.title && (
                          <p className="text-xs font-bold text-[var(--foreground)] truncate">
                            {n.title}
                          </p>
                        )}
                        <p className="text-sm leading-snug">{n.message}</p>
                      </>
                    )}
                    <p className="mt-0.5 text-[11px] text-[var(--muted-foreground)]">
                      {timeAgo(n.created_at)}
                    </p>
                  </div>
                  <button
                    onClick={() => dismissOne(n.id)}
                    className="shrink-0 rounded-full p-0.5 text-[var(--muted-foreground)] hover:bg-[var(--muted)] transition"
                    aria-label="Dismiss"
                  >
                    <X size={12} />
                  </button>
                </div>
              ))
            )}
          </div>

          {notifications.length > 0 && (
            <div className="border-t border-[var(--border)] px-4 py-2.5 text-center">
              <Link
                href="/notifications"
                onClick={() => setOpen(false)}
                className="text-xs font-semibold text-violet-500 hover:underline"
              >
                View all notifications
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export type Notification = {
  id: string;
  user_id: string;
  type: string;
  title: string | null;
  message: string;
  is_read: boolean;
  created_at: string;
  link: string | null;
};

export function useNotifications(userId: string, initial: Notification[]) {
  const [notifications, setNotifications] = useState<Notification[]>(initial);
  const seen = useRef<Set<string>>(new Set(initial.map((n) => n.id)));
  const supabase = useRef(createClient()).current;

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  async function markAllRead() {
    await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", userId)
      .eq("is_read", false);
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  }

  function removeLocal(id: string) {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    seen.current.delete(id);
  }

  useEffect(() => {
    const channel = supabase
      .channel(`notifications:user:${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const n = payload.new as Notification;
          if (seen.current.has(n.id)) return;
          seen.current.add(n.id);
          setNotifications((prev) => [n, ...prev]);
        }
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const deleted = payload.old as { id: string };
          setNotifications((prev) => prev.filter((n) => n.id !== deleted.id));
          seen.current.delete(deleted.id);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, supabase]);

  return { notifications, unreadCount, markAllRead, removeLocal };
}

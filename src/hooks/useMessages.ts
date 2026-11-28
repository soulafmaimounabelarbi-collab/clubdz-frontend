"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export type Message = {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string | null;
  media_url: string | null;
  created_at: string;
  sender: {
    first_name: string;
    last_name: string;
    profile_picture: string | null;
  } | null;
};

export function useMessages(conversationId: string, initialMessages: Message[]) {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const seen = useRef<Set<string>>(new Set(initialMessages.map((m) => m.id)));
  // Stable supabase reference — createBrowserClient is cached internally but useRef
  // ensures the same object identity across renders for cleanup correctness.
  const supabase = useRef(createClient()).current;

  useEffect(() => {
    const channel = supabase
      .channel(`messages:conv:${conversationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        async (payload) => {
          const row = payload.new as {
            id: string;
            conversation_id: string;
            sender_id: string;
            content: string | null;
            media_url: string | null;
            created_at: string;
          };

          if (seen.current.has(row.id)) return;
          seen.current.add(row.id);

          const { data: profile } = await supabase
            .from("profiles")
            .select("first_name, last_name, profile_picture")
            .eq("id", row.sender_id)
            .maybeSingle();

          setMessages((prev) => [
            ...prev,
            { ...row, sender: profile ?? null },
          ]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [conversationId, supabase]);

  return messages;
}

"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Search, Loader2, MessageSquarePlus } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Profile = {
  id: string;
  first_name: string;
  last_name: string;
  profile_picture: string | null;
};

function Avatar({ name, src }: { name: string; src: string | null }) {
  if (src) {
    return <img src={src} alt={name} className="h-11 w-11 rounded-full object-cover shrink-0" />;
  }
  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-blue-600 text-sm font-bold text-white">
      {name[0]?.toUpperCase() ?? "?"}
    </div>
  );
}

export default function NewChatClient({ currentUserId }: { currentUserId: string }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Profile[]>([]);
  const [searching, setSearching] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const supabase = useRef(createClient()).current;

  async function handleSearch(q: string) {
    setQuery(q);
    if (q.trim().length < 2) { setResults([]); return; }
    setSearching(true);
    const { data } = await supabase
      .from("profiles")
      .select("id, first_name, last_name, profile_picture")
      .neq("id", currentUserId)
      .or(`first_name.ilike.%${q}%,last_name.ilike.%${q}%`)
      .limit(12);
    setResults(data ?? []);
    setSearching(false);
  }

  function startChat(otherUserId: string) {
    setStartError(null);
    startTransition(async () => {
      // Check for an existing 1-to-1 conversation first
      const { data: myRows } = await supabase
        .from("conversation_participants")
        .select("conversation_id")
        .eq("user_id", currentUserId);

      const myIds = (myRows ?? []).map((r: any) => r.conversation_id as string);

      if (myIds.length > 0) {
        const { data: shared } = await supabase
          .from("conversation_participants")
          .select("conversation_id")
          .eq("user_id", otherUserId)
          .in("conversation_id", myIds)
          .limit(1);

        if (shared && shared.length > 0) {
          router.push(`/messages/${shared[0].conversation_id}`);
          return;
        }
      }

      // Create new conversation + insert both participants
      // Requires the fix_conversation_participants_rls.sql migration to be applied.
      const { data: conv, error: convErr } = await supabase
        .from("conversations")
        .insert({})
        .select("id")
        .single();

      if (convErr || !conv) {
        setStartError(convErr?.message ?? "Could not create conversation");
        return;
      }

      const { error: partErr } = await supabase
        .from("conversation_participants")
        .insert([
          { conversation_id: conv.id, user_id: currentUserId },
          { conversation_id: conv.id, user_id: otherUserId },
        ]);

      if (partErr) {
        setStartError(`Could not add participants: ${partErr.message}`);
        return;
      }

      router.push(`/messages/${conv.id}`);
    });
  }

  return (
    <div className="space-y-4">
      {/* Search bar */}
      <div className="relative">
        <Search
          size={16}
          className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]"
        />
        <input
          type="text"
          value={query}
          onChange={(e) => handleSearch(e.target.value)}
          placeholder="Search by name…"
          autoFocus
          className="w-full rounded-full border border-[var(--border)] bg-[var(--muted)] py-3 pl-11 pr-4 text-sm outline-none focus:border-violet-500 transition"
        />
        {searching && (
          <Loader2 size={14} className="absolute right-4 top-1/2 -translate-y-1/2 animate-spin text-[var(--muted-foreground)]" />
        )}
      </div>

      {/* Error */}
      {startError && (
        <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-600 dark:bg-red-950/30">
          ⚠️ {startError}
        </p>
      )}

      {/* No results */}
      {!searching && query.trim().length >= 2 && results.length === 0 && (
        <div className="py-8 text-center">
          <p className="text-3xl mb-2">🔍</p>
          <p className="text-sm text-[var(--muted-foreground)]">No users found for &quot;{query}&quot;</p>
        </div>
      )}

      {/* Empty state */}
      {query.trim().length < 2 && (
        <div className="py-8 text-center">
          <p className="text-4xl mb-3">💬</p>
          <p className="text-sm text-[var(--muted-foreground)]">
            Search for a user to start chatting
          </p>
        </div>
      )}

      {/* Results */}
      <div className="space-y-2">
        {results.map((p) => {
          const name = `${p.first_name} ${p.last_name}`.trim();
          return (
            <button
              key={p.id}
              onClick={() => startChat(p.id)}
              disabled={isPending}
              className="card-ui flex w-full items-center gap-4 p-4 text-left transition hover:border-violet-400/40 disabled:opacity-60"
            >
              <Avatar name={name} src={p.profile_picture} />
              <div className="flex-1 min-w-0">
                <p className="font-semibold truncate">{name}</p>
                <p className="text-xs text-[var(--muted-foreground)]">Click to start chatting</p>
              </div>
              {isPending ? (
                <Loader2 size={16} className="animate-spin text-violet-500 shrink-0" />
              ) : (
                <MessageSquarePlus size={16} className="shrink-0 text-[var(--muted-foreground)]" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

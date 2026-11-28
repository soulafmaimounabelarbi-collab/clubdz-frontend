"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { MessageSquare, Loader2 } from "lucide-react";
import { startConversation } from "@/app/messages/actions";

/**
 * Reusable "Contact" / "Send Message" button.
 * Used on Club detail and Sponsor cards to initiate messaging.
 *
 * If the user isn't logged in, it redirects to /login.
 * Otherwise it creates or finds an existing conversation, then navigates there.
 */
export default function ContactButton({
  targetUserId,
  isLoggedIn,
  label = "Send Message",
  variant = "primary",
  className = "",
}: {
  /** The user_id of the club admin or sponsor to contact */
  targetUserId: string;
  isLoggedIn: boolean;
  label?: string;
  variant?: "primary" | "outline";
  className?: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleContact() {
    if (!isLoggedIn) {
      router.push("/login");
      return;
    }

    setError(null);
    startTransition(async () => {
      const result = await startConversation(targetUserId);
      if (result?.error) {
        setError(result.error);
        return;
      }
      if (result?.conversationId) {
        router.push(`/messages/${result.conversationId}`);
      }
    });
  }

  const baseClasses =
    variant === "primary"
      ? "flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
      : "flex items-center justify-center gap-2 rounded-full border border-[var(--border)] px-5 py-2.5 text-sm font-semibold transition hover:bg-[var(--muted)] disabled:opacity-50";

  const bgStyle =
    variant === "primary"
      ? {
          background: "linear-gradient(135deg, #7c5cff, #9f7cff, #ff4ecd)",
          boxShadow:
            "0 0 20px rgba(124,92,255,0.4), 0 0 40px rgba(255,78,205,0.2)",
        }
      : {};

  return (
    <div className={className}>
      <button
        onClick={handleContact}
        disabled={isPending}
        className={baseClasses}
        style={bgStyle}
      >
        {isPending ? (
          <Loader2 size={15} className="animate-spin" />
        ) : (
          <MessageSquare size={15} />
        )}
        {isPending ? "Connecting…" : label}
      </button>
      {error && (
        <p className="mt-2 text-center text-xs text-red-500">⚠️ {error}</p>
      )}
    </div>
  );
}

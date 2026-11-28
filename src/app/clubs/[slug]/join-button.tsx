"use client";

import { useState, useTransition } from "react";
import { UserPlus, UserCheck, Clock, UserMinus } from "lucide-react";
import { joinClub, leaveClub } from "./actions";

export default function JoinButton({
  clubId,
  slug,
  isMember,
  isPendingMember,
  isLoggedIn,
}: {
  clubId: string;
  slug: string;
  isMember: boolean;
  isPendingMember: boolean;
  isLoggedIn: boolean;
}) {
  const [status, setStatus] = useState<"none" | "pending" | "member">(
    isMember ? "member" : isPendingMember ? "pending" : "none"
  );
  const [msg, setMsg] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleClick() {
    if (!isLoggedIn) {
      window.location.href = "/login";
      return;
    }
    setMsg("");

    if (status === "none") {
      startTransition(async () => {
        const result = await joinClub(clubId, slug);
        if ("error" in result && result.error) {
          setMsg(result.error);
        } else {
          setStatus("pending");
          setMsg("Request sent! Waiting for approval.");
        }
      });
    } else if (status === "member" || status === "pending") {
      startTransition(async () => {
        const result = await leaveClub(clubId, slug);
        if ("error" in result && result.error) {
          setMsg(result.error);
        } else {
          setStatus("none");
          setMsg(status === "member" ? "You left the club." : "Request cancelled.");
        }
      });
    }
  }

  const buttonProps = {
    none: {
      label: "Join Club",
      icon: <UserPlus size={15} />,
      className: "btn-primary",
    },
    pending: {
      label: "Cancel Request",
      icon: <Clock size={15} />,
      className: "btn-secondary",
    },
    member: {
      label: "Leave Club",
      icon: <UserMinus size={15} />,
      className: "btn-secondary",
    },
  }[status];

  return (
    <div className="flex flex-col items-start gap-1">
      {status === "pending" && !isPending && (
        <p className="mb-1 flex items-center gap-1.5 text-xs font-medium text-amber-600">
          <UserCheck size={13} /> Request pending approval
        </p>
      )}
      <button
        onClick={handleClick}
        disabled={isPending}
        className={`flex items-center gap-1.5 text-sm disabled:opacity-60 ${buttonProps.className}`}
      >
        {isPending ? (
          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
        ) : (
          buttonProps.icon
        )}
        {isPending ? "..." : buttonProps.label}
      </button>
      {msg && <p className="text-xs text-[var(--muted-foreground)]">{msg}</p>}
    </div>
  );
}

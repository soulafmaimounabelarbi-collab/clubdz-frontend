"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { registerToEvent } from "@/app/events/[id]/actions";

export default function RegisterButton({ eventId }: { eventId: string }) {
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function handleRegister() {
    setMessage("");
    setSuccess(false);

    startTransition(async () => {
      const result = await registerToEvent(eventId);

      if (result?.redirectTo) {
        router.push(result.redirectTo);
        return;
      }

      if (result?.success) {
        setSuccess(true);
        setMessage(result.message ?? "You are registered!");
      } else {
        setMessage(result?.message ?? "Something went wrong.");
      }
    });
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleRegister}
        disabled={isPending || success}
        className="btn-primary w-full text-sm disabled:opacity-60"
      >
        {isPending ? "Registering…" : success ? "✅ Registered!" : "Register Now"}
      </button>

      {message && (
        <p
          className={`mt-3 text-center text-sm ${
            success ? "text-emerald-600" : "text-[var(--muted-foreground)]"
          }`}
        >
          {message}
        </p>
      )}
    </div>
  );
}

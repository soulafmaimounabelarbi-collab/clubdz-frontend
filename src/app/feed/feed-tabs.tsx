"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Rss, Building2 } from "lucide-react";

/**
 * Tabs to toggle between "All" (community) and "My Club" (filtered) feed views.
 * Only shown to club_admin users who have an active club.
 */
export default function FeedTabs({ currentView }: { currentView: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  function switchView(view: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (view === "all") {
      params.delete("view");
    } else {
      params.set("view", view);
    }
    const qs = params.toString();
    router.push(`/feed${qs ? `?${qs}` : ""}`);
  }

  const tabs = [
    { key: "all", label: "All Posts", icon: <Rss size={14} /> },
    { key: "club", label: "My Club Feed", icon: <Building2 size={14} /> },
  ];

  return (
    <div
      className="flex gap-2 rounded-2xl p-1.5"
      style={{
        background: "var(--muted)",
        border: "1px solid var(--border)",
      }}
    >
      {tabs.map((tab) => {
        const isActive = currentView === tab.key;
        return (
          <button
            key={tab.key}
            onClick={() => switchView(tab.key)}
            className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
              isActive
                ? "text-white shadow-sm"
                : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            }`}
            style={
              isActive
                ? {
                    background: "linear-gradient(135deg, #7c5cff, #9f7cff, #ff4ecd)",
                    boxShadow:
                      "0 0 15px rgba(124,92,255,0.3), 0 0 30px rgba(255,78,205,0.15)",
                  }
                : {}
            }
          >
            {tab.icon}
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

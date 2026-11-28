"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

type NavPage = {
  href: string;
  icon: string;
  label: string;
  emoji?: string;
};

const PAGES: NavPage[] = [
  { href: "/",                    icon: "🏠", label: "Home" },
  { href: "/clubs",                    icon: "🏛️", label: "Clubs" },
  { href: "/dashboard/info",           icon: "🏛️+", label: "New Club", emoji: "+" },
  { href: "/events",                   icon: "📅", label: "Events" },
  { href: "/dashboard/events/create",  icon: "📅+", label: "New Event", emoji: "+" },
  { href: "/feed",                icon: "📰", label: "Feed" },
  { href: "/profile",             icon: "👤", label: "Profile" },
  { href: "/notifications",       icon: "🔔", label: "Notifications" },
  { href: "/resources",           icon: "📁", label: "Resources" },
  { href: "/sponsors",            icon: "💎", label: "Sponsors" },
  { href: "/dashboard",           icon: "⚙️", label: "Dashboard" },
  { href: "/admin",               icon: "👑", label: "Admin" },
  { href: "/profile/setup",       icon: "✏️", label: "Profile Setup" },
  { href: "/my-registrations",    icon: "📋", label: "My Registrations" },
];

// Icon box for each page — uses a coloured emoji styled consistently
function PageIcon({ page, isActive }: { page: NavPage; isActive: boolean }) {
  const iconMap: Record<string, { bg: string; display: string }> = {
    "/":                 { bg: "bg-amber-500",   display: "🏠" },
    "/clubs":            { bg: "bg-violet-600",  display: "🏛️" },
    "/dashboard/info":   { bg: "bg-violet-400",  display: "🏛" },
    "/events":           { bg: "bg-blue-600",    display: "📅" },
    "/dashboard/events/create": { bg: "bg-blue-400", display: "📅" },
    "/feed":             { bg: "bg-indigo-600",  display: "📰" },
    "/profile":          { bg: "bg-rose-500",    display: "👤" },
    "/notifications":    { bg: "bg-yellow-500",  display: "🔔" },
    "/resources":        { bg: "bg-orange-500",  display: "📁" },
    "/sponsors":         { bg: "bg-teal-600",    display: "💎" },
    "/dashboard":        { bg: "bg-gray-600",    display: "⚙️" },
    "/admin":            { bg: "bg-purple-700",  display: "👑" },
    "/profile/setup":    { bg: "bg-pink-600",    display: "✏️" },
    "/my-registrations": { bg: "bg-emerald-600", display: "📋" },
  };

  const cfg = iconMap[page.href] ?? { bg: "bg-slate-600", display: page.icon };

  return (
    <div
      className={`relative flex h-8 w-8 items-center justify-center rounded-xl text-sm transition ${cfg.bg} ${
        isActive ? "ring-2 ring-white ring-offset-1 ring-offset-transparent" : ""
      }`}
      title={page.label}
    >
      {cfg.display}
      {page.emoji && (
        <span className="absolute -right-1 -top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-green-500 text-[8px] font-bold text-white">
          {page.emoji}
        </span>
      )}
    </div>
  );
}

export default function QuickNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <div className="fixed right-3 top-1/3 z-50 flex flex-col items-end gap-2">
      {/* Toggle button */}
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-blue-600 text-xl text-white shadow-lg transition hover:opacity-90 active:scale-95"
        title="Quick navigation"
      >
        {open ? "✕" : "⚡"}
      </button>

      {/* Panel */}
      {open && (
        <div className="flex flex-col items-center gap-1 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-2 shadow-xl">
          <span className="mb-1 text-[8px] font-bold uppercase tracking-widest text-[var(--muted-foreground)]">
            PAGES
          </span>
          {PAGES.map((page) => (
            <Link
              key={page.href}
              href={page.href}
              onClick={() => setOpen(false)}
              title={page.label}
              className="transition active:scale-90"
            >
              <PageIcon
                page={page}
                isActive={
                  page.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(page.href)
                }
              />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

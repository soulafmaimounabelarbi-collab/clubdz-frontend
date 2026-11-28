"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, GraduationCap, Building2,
  ShieldCheck, Gem, Users, Calendar, Crown,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
  badge?: boolean;
};

const ITEMS: NavItem[] = [
  { href: "/admin",                label: "Overview",      icon: LayoutDashboard, exact: true },
  { href: "/admin/universities",   label: "Universities",  icon: GraduationCap },
  { href: "/admin/clubs",          label: "All Clubs",     icon: Building2 },
  { href: "/admin/verifications",  label: "Verifications", icon: ShieldCheck, badge: true },
  { href: "/admin/sponsors",       label: "Sponsors",      icon: Gem },
  { href: "/admin/users",          label: "Users",         icon: Users },
  { href: "/admin/events",         label: "Events",        icon: Calendar },
];

export default function AdminSidebar({ pendingCount = 0 }: { pendingCount?: number }) {
  const pathname = usePathname();

  function isActive(href: string, exact?: boolean) {
    return exact ? pathname === href : pathname.startsWith(href);
  }

  return (
    <aside className="flex w-56 shrink-0 flex-col rounded-2xl border border-[var(--border)] bg-[var(--card)] p-3">
      {/* Panel title */}
      <div className="mb-4 px-3 py-2">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600">
            <Crown size={18} className="text-white" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold leading-tight">Super Admin</p>
            <p className="truncate text-[10px] text-[var(--muted-foreground)]">Full platform control</p>
          </div>
        </div>
      </div>

      <nav className="flex flex-col gap-1">
        {ITEMS.map((item) => {
          const active = isActive(item.href, item.exact);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                active
                  ? "bg-gradient-to-r from-violet-600 to-blue-600 text-white"
                  : "text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <item.icon size={15} />
                {item.label}
              </span>
              {item.badge && pendingCount > 0 && (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                  {pendingCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}

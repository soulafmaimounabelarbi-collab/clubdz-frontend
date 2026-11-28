"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Building2, Users, Calendar,
  ClipboardCheck, FileText, FolderOpen, Phone,
  Handshake, Gem, ShieldCheck,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
};

const ITEMS: NavItem[] = [
  { href: "/dashboard",              label: "Overview",     icon: LayoutDashboard, exact: true },
  { href: "/dashboard/info",         label: "Club Info",    icon: Building2 },
  { href: "/dashboard/members",      label: "Members",      icon: Users },
  { href: "/dashboard/events",       label: "Events",       icon: Calendar },
  { href: "/dashboard/attendance",   label: "Attendance",   icon: ClipboardCheck },
  { href: "/dashboard/posts",        label: "Posts",        icon: FileText },
  { href: "/dashboard/resources",    label: "Resources",    icon: FolderOpen },
  { href: "/dashboard/contacts",     label: "Contacts",     icon: Phone },
  { href: "/dashboard/collabs",      label: "Collabs",      icon: Handshake },
  { href: "/dashboard/sponsors",     label: "Sponsors",     icon: Gem },
  { href: "/dashboard/verification", label: "Verification", icon: ShieldCheck },
];

export default function DashboardSidebar({ clubName = "My Club" }: { clubName?: string }) {
  const pathname = usePathname();

  return (
    <aside className="flex w-52 shrink-0 flex-col rounded-2xl border border-[var(--border)] bg-[var(--card)] p-3">
      {/* Panel title */}
      <div className="mb-4 px-3 py-2">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-blue-600">
            <Building2 size={18} className="text-white" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold leading-tight">Admin Panel</p>
            <p className="truncate text-[10px] text-[var(--muted-foreground)]">{clubName}</p>
          </div>
        </div>
      </div>

      <nav className="flex flex-col gap-0.5">
        {ITEMS.map((item) => {
          const active = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition ${
                active
                  ? "bg-gradient-to-r from-violet-600 to-blue-600 text-white"
                  : "text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
              }`}
            >
              <item.icon size={15} />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}

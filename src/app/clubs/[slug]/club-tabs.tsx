"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Mail, Phone, Globe, MapPin,
  ExternalLink, ArrowRight,
} from "lucide-react";

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="18" height="18" className={className}>
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18" className={className}>
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}

function LinkedInIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18" className={className}>
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect x="2" y="9" width="4" height="12" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  );
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18" className={className}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

type ClubEvent = { id: string; title: string; event_date: string; mode: string };
type ClubMember = {
  id: string;
  role: string;
  user: { first_name: string; last_name: string } | null;
};
type ClubContact = { id: string; type: string; label: string | null; value: string };
type ClubCollab = {
  id: string;
  partner_name: string;
  description: string | null;
  status: string;
  start_date: string | null;
  end_date: string | null;
};

const TABS = ["About", "Events", "Members", "Contacts", "Collabs"] as const;
type Tab = (typeof TABS)[number];

const STATUS_STYLE: Record<string, string> = {
  active:   "bg-emerald-500/20 text-emerald-600",
  past:     "bg-gray-500/20 text-gray-500",
  upcoming: "bg-blue-500/20 text-blue-600",
};

function ContactIcon({ type }: { type: string }) {
  const cls = "shrink-0 text-[var(--muted-foreground)]";
  switch (type) {
    case "email":     return <Mail size={18} className={cls} />;
    case "phone":     return <Phone size={18} className={cls} />;
    case "instagram": return <InstagramIcon className={cls} />;
    case "facebook":  return <FacebookIcon className={cls} />;
    case "linkedin":  return <LinkedInIcon className={cls} />;
    case "twitter":
    case "x":         return <XIcon className={cls} />;
    case "website":   return <Globe size={18} className={cls} />;
    default:          return <MapPin size={18} className={cls} />;
  }
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

function getInitials(first: string, last: string) {
  return `${first?.[0] ?? ""}${last?.[0] ?? ""}`.toUpperCase();
}

function contactHref(type: string, value: string) {
  if (type === "email") return `mailto:${value}`;
  if (type === "phone") return `tel:${value}`;
  return value.startsWith("http") ? value : `https://${value}`;
}

export default function ClubTabs({
  description,
  events,
  members,
  contacts,
  collabs,
}: {
  description: string | null;
  events: ClubEvent[];
  members: ClubMember[];
  contacts: ClubContact[];
  collabs: ClubCollab[];
}) {
  const [active, setActive] = useState<Tab>("About");

  return (
    <div>
      {/* Tab nav */}
      <section className="mb-8 flex gap-3 overflow-x-auto pb-2">
        {TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => setActive(tab)}
            className={`rounded-full px-4 py-2 text-sm font-medium whitespace-nowrap transition ${
              active === tab
                ? "bg-[var(--accent)] text-[var(--accent-foreground)]"
                : "border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--muted)]"
            }`}
          >
            {tab}
            {tab === "Events" && events.length > 0 && (
              <span className="ml-1.5 rounded-full bg-violet-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                {events.length}
              </span>
            )}
            {tab === "Members" && members.length > 0 && (
              <span className="ml-1.5 rounded-full bg-blue-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                {members.length}
              </span>
            )}
            {tab === "Contacts" && contacts.length > 0 && (
              <span className="ml-1.5 rounded-full bg-green-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                {contacts.length}
              </span>
            )}
            {tab === "Collabs" && collabs.length > 0 && (
              <span className="ml-1.5 rounded-full bg-orange-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                {collabs.length}
              </span>
            )}
          </button>
        ))}
      </section>

      {/* About */}
      {active === "About" && (
        <div className="card-ui p-6">
          <h2 className="mb-4 text-2xl font-bold">About the club</h2>
          <p className="leading-7 text-[var(--muted-foreground)]">
            {description || "No description yet."}
          </p>
        </div>
      )}

      {/* Events */}
      {active === "Events" && (
        <div className="card-ui p-6">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-2xl font-bold">Upcoming Events</h2>
            <Link href="/events" className="text-sm font-semibold text-violet-600">
              View all
            </Link>
          </div>
          {events.length === 0 ? (
            <p className="text-sm text-[var(--muted-foreground)]">No events yet for this club.</p>
          ) : (
            <div className="space-y-3">
              {events.map((event) => (
                <Link
                  key={event.id}
                  href={`/events/${event.id}`}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4 transition hover:bg-[var(--muted)]"
                >
                  <div>
                    <p className="font-bold">{event.title}</p>
                    <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">{formatDate(event.event_date)}</p>
                  </div>
                  <span className="badge-ui shrink-0">{event.mode}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Members */}
      {active === "Members" && (
        <div className="card-ui p-6">
          <h2 className="mb-5 text-2xl font-bold">Members</h2>
          {members.length === 0 ? (
            <p className="text-sm text-[var(--muted-foreground)]">No members yet.</p>
          ) : (
            <div className="space-y-3">
              {members.map((m) => {
                const first = m.user?.first_name ?? "?";
                const last = m.user?.last_name ?? "";
                return (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--background)] p-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-blue-600 text-xs font-bold text-white">
                        {getInitials(first, last)}
                      </div>
                      <span className="font-medium">{first} {last}</span>
                    </div>
                    <span className="badge-ui text-xs capitalize">{m.role}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Contacts */}
      {active === "Contacts" && (
        <div className="card-ui p-6">
          <h2 className="mb-5 text-2xl font-bold">Contact Us</h2>
          {contacts.length === 0 ? (
            <p className="text-sm text-[var(--muted-foreground)]">No contact info yet.</p>
          ) : (
            <div className="space-y-3">
              {contacts.map((c) => (
                <a
                  key={c.id}
                  href={contactHref(c.type, c.value)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4 transition hover:bg-[var(--muted)]"
                >
                  <ContactIcon type={c.type} />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold capitalize text-sm">{c.label || c.type}</p>
                    <p className="truncate text-xs text-[var(--muted-foreground)]">{c.value}</p>
                  </div>
                  <ExternalLink size={14} className="shrink-0 text-violet-600" />
                </a>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Collabs */}
      {active === "Collabs" && (
        <div className="card-ui p-6">
          <h2 className="mb-5 text-2xl font-bold">Collaborations</h2>
          {collabs.length === 0 ? (
            <p className="text-sm text-[var(--muted-foreground)]">No collaborations yet.</p>
          ) : (
            <div className="space-y-3">
              {collabs.map((c) => {
                const st = STATUS_STYLE[c.status] ?? STATUS_STYLE.active;
                return (
                  <div
                    key={c.id}
                    className="rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-bold">{c.partner_name}</p>
                      <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${st}`}>
                        {c.status}
                      </span>
                    </div>
                    {c.description && (
                      <p className="mt-1 text-sm text-[var(--muted-foreground)]">{c.description}</p>
                    )}
                    {(c.start_date || c.end_date) && (
                      <p className="mt-1 flex items-center gap-1 text-xs text-[var(--muted-foreground)]">
                        {c.start_date ?? "?"} <ArrowRight size={10} /> {c.end_date ?? "ongoing"}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

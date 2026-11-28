"use client";

import { useState, useMemo } from "react";
import { ExternalLink, Download, Search } from "lucide-react";

type Resource = {
  id: string;
  title: string;
  description: string | null;
  type: string;
  url: string | null;
  club_name: string;
};

const FILTERS = ["All", "PDF", "PPTX", "Video", "Link"] as const;

const TYPE_CONFIG: Record<string, { icon: string; bg: string; label: string }> = {
  pdf:      { icon: "📄", bg: "bg-red-600",    label: "PDF" },
  pptx:     { icon: "📊", bg: "bg-orange-500", label: "PPTX" },
  video:    { icon: "🎬", bg: "bg-blue-600",   label: "Video" },
  link:     { icon: "🔗", bg: "bg-green-600",  label: "Link" },
  document: { icon: "📄", bg: "bg-violet-600", label: "Doc" },
};

function getTypeConfig(type: string) {
  return TYPE_CONFIG[type?.toLowerCase()] ?? TYPE_CONFIG.document;
}

export default function ResourcesClient({ resources }: { resources: Resource[] }) {
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState<(typeof FILTERS)[number]>("All");

  const filtered = useMemo(() => {
    return resources.filter((r) => {
      const matchSearch =
        !search ||
        r.title.toLowerCase().includes(search.toLowerCase()) ||
        (r.description ?? "").toLowerCase().includes(search.toLowerCase()) ||
        r.club_name.toLowerCase().includes(search.toLowerCase());

      const matchFilter =
        activeFilter === "All" ||
        r.type?.toLowerCase() === activeFilter.toLowerCase();

      return matchSearch && matchFilter;
    });
  }, [resources, search, activeFilter]);

  return (
    <div>
      {/* Search + Filter row */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center">
        {/* Search */}
        <div className="relative flex-1">
          <Search
            size={16}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search resources..."
            className="w-full rounded-full border border-[var(--border)] bg-[var(--card)] py-2.5 pl-10 pr-5 text-sm outline-none transition focus:border-violet-500"
          />
        </div>

        {/* Type filters */}
        <div className="flex items-center gap-2 flex-wrap">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setActiveFilter(f)}
              className={`rounded-full border px-4 py-1.5 text-sm font-medium transition ${
                activeFilter === f
                  ? "border-violet-600 bg-violet-600 text-white"
                  : "border-[var(--border)] text-[var(--muted-foreground)] hover:border-violet-400 hover:text-violet-400"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="py-16 text-center">
          <p className="mb-3 text-5xl">📭</p>
          <p className="text-[var(--muted-foreground)]">No resources found.</p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((r) => {
            const cfg = getTypeConfig(r.type);
            const isLink = r.type?.toLowerCase() === "link";
            const hasUrl = !!r.url && r.url !== "#";

            return (
              <div
                key={r.id}
                className="card-ui flex flex-col gap-3 p-5 transition hover:-translate-y-0.5 hover:shadow-lg"
              >
                {/* Header */}
                <div className="flex items-start gap-3">
                  {/* Type icon */}
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xl text-white ${cfg.bg}`}
                  >
                    {cfg.icon}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-bold leading-snug">{r.title}</p>
                    <p className="truncate text-xs text-[var(--muted-foreground)]">
                      {r.club_name}
                    </p>
                    {/* Type badge */}
                    <span
                      className={`mt-1.5 inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white ${cfg.bg}`}
                    >
                      {cfg.label}
                    </span>
                  </div>
                </div>

                {/* Description */}
                {r.description && (
                  <p className="text-sm leading-relaxed text-[var(--muted-foreground)] line-clamp-2">
                    {r.description}
                  </p>
                )}

                {/* ── Action Buttons ── */}
                <div className="mt-auto flex gap-2">
                  {/* Visit Link button */}
                  <a
                    href={hasUrl ? r.url! : "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`flex flex-1 items-center justify-center gap-2 rounded-full py-2.5 text-sm font-semibold transition ${
                      hasUrl
                        ? "text-white hover:opacity-90"
                        : "cursor-not-allowed bg-gray-500/20 text-gray-400"
                    }`}
                    style={
                      hasUrl
                        ? {
                            background: "linear-gradient(135deg, #7c5cff, #9f7cff, #ff4ecd)",
                            boxShadow:
                              "0 0 20px rgba(124,92,255,0.4), 0 0 40px rgba(255,78,205,0.2)",
                          }
                        : {}
                    }
                    onClick={(e) => {
                      if (!hasUrl) e.preventDefault();
                    }}
                  >
                    <ExternalLink size={14} />
                    Visit Link
                  </a>

                  {/* Download button — shown for non-link types */}
                  {!isLink && (
                    <a
                      href={hasUrl ? r.url! : "#"}
                      download
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`flex flex-1 items-center justify-center gap-2 rounded-full border py-2.5 text-sm font-semibold transition ${
                        hasUrl
                          ? "border-[var(--border)] hover:bg-[var(--muted)] hover:border-violet-400"
                          : "cursor-not-allowed border-[var(--border)] bg-gray-500/10 text-gray-400"
                      }`}
                      onClick={(e) => {
                        if (!hasUrl) e.preventDefault();
                      }}
                    >
                      <Download size={14} />
                      Download
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import SiteHeader from "@/components/site-header";
import { createClient } from "@/lib/supabase/server";

type NotificationRow = {
  id: string;
  title: string | null;
  message: string;
  type: string;
  is_read: boolean;
  created_at: string;
  link: string | null;
};

async function markAllRead() {
  "use server";
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  await supabase.from("notifications").update({ is_read: true }).eq("user_id", user.id);
  revalidatePath("/notifications");
}

async function markOneRead(id: string) {
  "use server";
  const supabase = await createClient();
  await supabase.from("notifications").update({ is_read: true }).eq("id", id);
  revalidatePath("/notifications");
}

async function deleteNotification(id: string) {
  "use server";
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  await supabase.from("notifications").delete().eq("id", id).eq("user_id", user.id);
  revalidatePath("/notifications");
}

function formatDate(date: string) {
  const now = new Date();
  const d = new Date(date);
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function typeStyle(type: string) {
  switch (type) {
    case "event":
      return { dot: "bg-violet-500", badge: "bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400", icon: "📅" };
    case "club":
      return { dot: "bg-blue-500", badge: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400", icon: "🏛️" };
    case "system":
      return { dot: "bg-slate-400", badge: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400", icon: "⚙️" };
    default:
      return { dot: "bg-emerald-500", badge: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400", icon: "🔔" };
  }
}

export default async function NotificationsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: notifications, error } = await supabase
    .from("notifications")
    .select("id, title, message, type, is_read, created_at, link")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const typedNotifications = (notifications || []) as NotificationRow[];
  const unreadCount = typedNotifications.filter((n) => !n.is_read).length;

  return (
    <div className="min-h-screen">
      <SiteHeader />

      <main className="container-app py-10">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-4 py-1.5 text-sm font-semibold text-[var(--accent-foreground)] mb-4">
              <span>🔔</span> Inbox
            </div>
            <h1 className="text-4xl font-extrabold tracking-tight">
              Notif<span className="bg-gradient-to-r from-violet-600 to-blue-600 bg-clip-text text-transparent">ications</span>
            </h1>
            <p className="mt-2 text-[var(--muted-foreground)]">Stay updated with your latest activity.</p>
          </div>

          <div className="flex items-center gap-3">
            {unreadCount > 0 && (
              <>
                <div className="flex items-center gap-2 rounded-full bg-violet-100 px-4 py-2 text-sm font-semibold text-violet-700 dark:bg-violet-900/30 dark:text-violet-400">
                  <span className="h-2 w-2 rounded-full bg-violet-500 animate-pulse" />
                  {unreadCount} unread
                </div>
                <form action={markAllRead}>
                  <button
                    type="submit"
                    className="rounded-full border border-[var(--border)] px-4 py-2 text-sm font-semibold transition hover:bg-[var(--muted)]"
                  >
                    Mark all as read
                  </button>
                </form>
              </>
            )}
          </div>
        </div>

        {error ? (
          <div className="card-ui p-8 text-center">
            <div className="mb-3 text-4xl">⚠️</div>
            <p className="font-semibold">Could not load notifications.</p>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">Please try again later.</p>
          </div>
        ) : typedNotifications.length === 0 ? (
          <div className="card-ui p-12 text-center">
            <div className="mb-4 text-6xl">🔔</div>
            <h2 className="text-2xl font-bold">All caught up</h2>
            <p className="mt-2 text-[var(--muted-foreground)]">Your notifications will appear here.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {typedNotifications.map((notification) => {
              const style = typeStyle(notification.type);
              return (
                <div
                  key={notification.id}
                  className={`card-ui relative flex gap-4 p-5 transition hover:-translate-y-0.5 hover:shadow-lg ${
                    !notification.is_read ? "border-violet-300 bg-[var(--accent)] dark:border-violet-700" : ""
                  }`}
                >
                  {!notification.is_read && (
                    <span className={`absolute right-4 top-4 h-2.5 w-2.5 rounded-full ${style.dot}`} />
                  )}

                  <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-xl ${style.badge}`}>
                    {style.icon}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      {notification.link ? (
                        <a href={notification.link} className={`text-base font-bold leading-snug hover:text-violet-600 transition-colors ${!notification.is_read ? "text-[var(--foreground)]" : ""}`}>
                          {notification.title ?? notification.message}
                        </a>
                      ) : (
                        <h2 className={`text-base font-bold leading-snug ${!notification.is_read ? "text-[var(--foreground)]" : ""}`}>
                          {notification.title ?? notification.message}
                        </h2>
                      )}
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold capitalize ${style.badge}`}>
                        {notification.type}
                      </span>
                    </div>
                    {notification.title && (
                      <p className="text-sm leading-relaxed text-[var(--muted-foreground)]">{notification.message}</p>
                    )}
                    <p className="mt-2 text-xs text-[var(--muted-foreground)]">{formatDate(notification.created_at)}</p>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-2 self-start">
                    {!notification.is_read && (
                      <form action={markOneRead.bind(null, notification.id)}>
                        <button
                          type="submit"
                          title="Mark as read"
                          className="rounded-full border border-[var(--border)] px-3 py-1 text-xs font-medium transition hover:bg-[var(--muted)]"
                        >
                          ✓ Read
                        </button>
                      </form>
                    )}
                    <form action={deleteNotification.bind(null, notification.id)}>
                      <button
                        type="submit"
                        title="Delete notification"
                        className="rounded-full border border-red-200 px-3 py-1 text-xs font-medium text-red-500 transition hover:bg-red-50 dark:border-red-800 dark:hover:bg-red-950/30"
                      >
                        ✕ Delete
                      </button>
                    </form>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

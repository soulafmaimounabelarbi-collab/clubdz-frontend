import { redirect } from "next/navigation";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import NewChatClient from "./new-chat-client";

export default async function NewConversationPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  return (
    <div className="container-app max-w-2xl py-8">
      <div className="mb-6 flex items-center gap-3">
        <Link href="/messages" className="rounded-full p-2 hover:bg-[var(--muted)] transition">
          <ChevronLeft size={20} />
        </Link>
        <h1 className="text-xl font-bold">New Conversation</h1>
      </div>
      <NewChatClient currentUserId={user.id} />
    </div>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Props = {
  isLoggedIn: boolean;
};

export default function AuthButtons({ isLoggedIn }: Props) {
  const router = useRouter();
  const supabase = createClient();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  if (isLoggedIn) {
    return (
      <button onClick={handleLogout} className="btn-secondary text-sm">
        Logout
      </button>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <a href="/login" className="btn-secondary text-sm">
        Login
      </a>
      <a href="/signup" className="btn-primary text-sm">
        Sign up
      </a>
    </div>
  );
}
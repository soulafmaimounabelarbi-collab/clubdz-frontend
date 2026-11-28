import Link from "next/link";

export default function Navbar() {
  return (
    <header className="border-b bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        <Link href="/" className="text-xl font-bold text-purple-700">
          ClubDZ
        </Link>

        <nav className="flex items-center gap-5 text-sm font-medium text-slate-700">
          <Link href="/login">Login</Link>
          <Link href="/signup">Sign Up</Link>
          <Link href="/">Home</Link>
          <Link href="/clubs">Clubs</Link>
          <Link href="/events">Events</Link>
                 </nav>
      </div>
    </header>
  );
}
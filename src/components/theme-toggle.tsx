"use client";

import { useEffect, useState } from "react";

export default function ThemeToggle() {
  const [dark, setDark] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const savedTheme = localStorage.getItem("clubdz-theme");
    const isDark = savedTheme === "dark";

    if (isDark) {
      document.documentElement.classList.add("dark");
      setDark(true);
    } else {
      document.documentElement.classList.remove("dark");
      setDark(false);
    }

    setMounted(true);
  }, []);

  const toggleTheme = () => {
    const nextDark = !dark;
    setDark(nextDark);

    if (nextDark) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("clubdz-theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("clubdz-theme", "light");
    }
  };

  if (!mounted) {
    return (
      <button
        className="btn-secondary text-sm"
        type="button"
      >
        Theme
      </button>
    );
  }

  return (
    <button
      onClick={toggleTheme}
      className="btn-secondary text-sm"
      type="button"
      aria-label="Toggle theme"
    >
      {dark ? "☀️ Light" : "🌙 Dark"}
    </button>
  );
}
"use client";

import { Moon, Sun } from "lucide-react";
import { useState } from "react";

export function ThemeToggle() {
  const [isDark, setIsDark] = useState(false);

  function handleToggle() {
    const nextDark = !isDark;
    setIsDark(nextDark);
    document.documentElement.classList.toggle("dark", nextDark);
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className="inline-flex items-center justify-center bg-transparent p-1.5 text-ink transition-transform duration-300 hover:scale-110 active:scale-95 cursor-pointer"
    >
      {isDark ? (
        <Sun className="h-6 w-6 stroke-[1.85] transition-transform duration-300 rotate-0" />
      ) : (
        <Moon className="h-6 w-6 stroke-[1.85] transition-transform duration-300 rotate-0" />
      )}
    </button>
  );
}

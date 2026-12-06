"use client";

import { useTheme } from "./ThemeProvider";
import { Sun, Moon } from "lucide-react";
import { useEffect, useState } from "react";

export function ThemeToggle() {
  const { resolvedTheme, toggleTheme, theme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="header-icon-btn opacity-50" />
    );
  }

  const isWhite = resolvedTheme === "white";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={isWhite ? "Switch to Dark theme" : "Switch to White theme"}
      aria-label="Toggle white theme"
      className="header-icon-btn"
    >
      {isWhite ? (
        <Moon className="w-[18px] h-[18px] text-amber-300" />
      ) : (
        <Sun className="w-[18px] h-[18px] text-[var(--htb-green)]" />
      )}
    </button>
  );
}

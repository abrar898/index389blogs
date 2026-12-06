"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { NavIcon, isActivePath, type NavLinkItem } from "./NavIcon";

interface DesktopNavProps {
  primary: NavLinkItem[];
  secondary: NavLinkItem[];
}

export function DesktopNav({ primary, secondary }: DesktopNavProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close the menu when the route changes
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const secondaryActive = secondary.some((l) => isActivePath(pathname, l.href));

  return (
    <nav aria-label="Primary" className="site-nav hidden lg:flex items-center gap-0.5">
      {primary.map((link) => {
        const active = isActivePath(pathname, link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={`nav-link ${active ? "is-active" : ""}`}
          >
            {link.label}
          </Link>
        );
      })}

      <div className="relative" ref={menuRef}>
        <button
          type="button"
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className={`nav-link ${secondaryActive ? "is-active" : ""}`}
        >
          More
          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
        </button>

        {open && (
          <div
            role="menu"
            className="nav-menu absolute left-1/2 -translate-x-1/2 top-full mt-3 w-80 p-2 rounded-2xl"
          >
            {secondary.map((link) => {
              const active = isActivePath(pathname, link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  role="menuitem"
                  className={`nav-menu-item ${active ? "is-active" : ""}`}
                >
                  <span className="nav-menu-icon">
                    <NavIcon name={link.iconName} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-white">{link.label}</span>
                    {link.description && (
                      <span className="block text-xs text-slate-400 leading-snug mt-0.5">{link.description}</span>
                    )}
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </nav>
  );
}

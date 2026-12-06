"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, Search, PenLine, User, LogOut, LayoutDashboard, Zap } from "lucide-react";
import { NavIcon, isActivePath, type NavLinkItem } from "./NavIcon";

interface MobileNavProps {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
  } | null;
  isSubscribed?: boolean;
  navLinks: NavLinkItem[];
}

export function MobileNav({ user, isSubscribed, navLinks }: MobileNavProps) {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();
  // true on the client, false during SSR — lets us portal the drawer to <body>
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  // Close on navigation
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setIsOpen(false);
  }

  // Lock body scroll + close on Escape while open
  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [isOpen]);

  const close = () => setIsOpen(false);
  const canWrite = user && ["ADMIN", "EDITOR", "AUTHOR"].includes(user.role);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-label="Toggle navigation menu"
        aria-expanded={isOpen}
        aria-controls="mobile-drawer"
        className="header-icon-btn"
      >
        {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>

      {mounted &&
        createPortal(
          <>
      {/* Backdrop */}
      <div
        aria-hidden
        onClick={close}
        className={`mobile-drawer-backdrop ${isOpen ? "is-open" : ""}`}
      />

      {/* Drawer */}
      <aside
        id="mobile-drawer"
        aria-label="Site navigation"
        aria-hidden={!isOpen}
        inert={!isOpen}
        className={`mobile-drawer ${isOpen ? "is-open" : ""}`}
      >
        <div className="flex items-center justify-between px-5 h-16 border-b border-white/10 flex-shrink-0">
          <span className="font-semibold text-white tracking-tight">
            Index <span className="text-[var(--htb-green)]">389</span>
          </span>
          <button type="button" onClick={close} aria-label="Close menu" className="header-icon-btn">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-5 space-y-6">
          <Link href="/search" onClick={close} className="header-search w-full">
            <Search className="w-4 h-4 text-[var(--htb-green)]" />
            <span>Search articles, CVEs, write-ups…</span>
          </Link>

          <nav aria-label="Mobile primary" className="space-y-1">
            {navLinks.map((link) => {
              const active = isActivePath(pathname, link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={close}
                  aria-current={active ? "page" : undefined}
                  className={`drawer-link ${active ? "is-active" : ""}`}
                >
                  <span className="nav-menu-icon">
                    <NavIcon name={link.iconName} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[15px] font-medium">{link.label}</span>
                    {link.description && (
                      <span className="block text-xs drawer-muted truncate">{link.description}</span>
                    )}
                  </span>
                </Link>
              );
            })}
          </nav>

          {!isSubscribed && (
            <Link href="/subscribe" onClick={close} className="drawer-pro-card">
              <Zap className="w-5 h-5 fill-current flex-shrink-0" />
              <span>
                <span className="block font-semibold text-white">Upgrade to Pro</span>
                <span className="block text-xs drawer-muted">Unlock private write-ups and research.</span>
              </span>
            </Link>
          )}
        </div>

        <div className="border-t border-white/10 p-4 flex-shrink-0" style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}>
          {user ? (
            <div className="space-y-3">
              <Link href="/profile" onClick={close} className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-full bg-[var(--htb-green)]/15 text-[var(--htb-green)] flex items-center justify-center font-semibold flex-shrink-0">
                  {user.name.charAt(0).toUpperCase()}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-white truncate">{user.name}</span>
                  <span className="block text-xs drawer-muted">{isSubscribed ? "Pro member" : user.role.toLowerCase()}</span>
                </span>
              </Link>
              <div className="grid grid-cols-2 gap-2">
                {canWrite && (
                  <Link href="/dashboard/articles/new" onClick={close} className="btn-primary justify-center">
                    <PenLine className="w-4 h-4" /> Write
                  </Link>
                )}
                {user.role === "ADMIN" && (
                  <Link href="/admin" onClick={close} className="btn-ghost-dark justify-center">
                    <LayoutDashboard className="w-4 h-4" /> Admin
                  </Link>
                )}
                <Link href="/profile" onClick={close} className="btn-ghost-dark justify-center">
                  <User className="w-4 h-4" /> Profile
                </Link>
                <form action="/api/auth/logout" method="POST">
                  <button type="submit" className="btn-ghost-dark w-full justify-center text-[#ff6b8a]">
                    <LogOut className="w-4 h-4" /> Sign out
                  </button>
                </form>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <Link href="/login" onClick={close} className="btn-ghost-dark justify-center">
                Sign in
              </Link>
              <Link href="/register" onClick={close} className="btn-primary justify-center">
                Create account
              </Link>
            </div>
          )}
        </div>
      </aside>
          </>,
          document.body
        )}
    </>
  );
}

import Link from "next/link";
import Image from "next/image";
import { getCurrentUser } from "@/lib/auth/session";
import { isUserSubscribed } from "@/lib/subscription";
import { Search, PenLine, LogOut, LayoutDashboard, Zap } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { MobileNav } from "./MobileNav";
import { DesktopNav } from "./DesktopNav";
import type { NavLinkItem } from "./NavIcon";

const primaryLinks: NavLinkItem[] = [
  { label: "Articles", href: "/articles", iconName: "articles", description: "Technical guides and analysis" },
  { label: "Research", href: "/research", iconName: "research", description: "Original security research papers" },
  { label: "Write-ups", href: "/writeups", iconName: "writeups", description: "HTB, TryHackMe and CTF walkthroughs" },
  { label: "CVEs", href: "/vulnerabilities", iconName: "vulnerabilities", description: "Vulnerability tracker and advisories" },
];

const secondaryLinks: NavLinkItem[] = [
  { label: "Knowledge Base", href: "/knowledge", iconName: "knowledge", description: "Reference docs and methodology notes" },
  { label: "Cheatsheets", href: "/cheatsheets", iconName: "cheatsheets", description: "Copy-ready pentest command references" },
  { label: "Community", href: "/community", iconName: "community", description: "Discussions with fellow practitioners" },
  { label: "Pricing", href: "/subscribe", iconName: "pricing", description: "Pro access to private content" },
];

export async function Header() {
  let user = null;
  let isSubscribed = false;

  try {
    user = await getCurrentUser();
    if (user?.id) {
      isSubscribed = await isUserSubscribed(user.id);
    }
  } catch (err) {
    console.error("Failed to resolve user session in Header:", err);
  }

  const canWrite = user && ["ADMIN", "EDITOR", "AUTHOR"].includes(user.role);

  return (
    <header className="site-header sticky top-0 z-50 w-full">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2.5 group flex-shrink-0" aria-label="Index 389 home">
          <span className="relative w-9 h-9 rounded-xl overflow-hidden ring-1 ring-white/10 header-logo group-hover:ring-[var(--htb-green)]/60 transition">
            <Image src="/logo.png" alt="" width={36} height={36} className="w-full h-full object-cover" priority />
          </span>
          <span className="leading-none">
            <span className="block font-semibold text-[15px] sm:text-base tracking-tight text-white">
              Index <span className="text-[var(--htb-green)]">389</span>
            </span>
            <span className="hidden sm:block lg:hidden xl:block text-[11px] text-slate-400 mt-1">Security research &amp; write-ups</span>
          </span>
        </Link>

        <DesktopNav primary={primaryLinks} secondary={secondaryLinks} />

        {/* Actions */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <Link href="/search" aria-label="Search" className="header-search hidden xl:flex">
            <Search className="w-4 h-4 text-slate-400" />
            <span>Search…</span>
            <kbd>/</kbd>
          </Link>
          <Link href="/search" aria-label="Search" className="header-icon-btn xl:hidden">
            <Search className="w-[18px] h-[18px]" />
          </Link>

          <ThemeToggle />

          <div className="hidden lg:flex items-center gap-2">
            {!isSubscribed && (
              <Link href="/subscribe" className="btn-pro !hidden xl:!inline-flex">
                <Zap className="w-3.5 h-3.5 fill-current" />
                <span>Pro</span>
              </Link>
            )}

            {canWrite && (
              <Link href="/dashboard/articles/new" className="btn-primary">
                <PenLine className="w-4 h-4" />
                <span>Write</span>
              </Link>
            )}

            {user ? (
              <>
                {user.role === "ADMIN" && (
                  <Link href="/admin" title="Admin console" aria-label="Admin console" className="header-icon-btn">
                    <LayoutDashboard className="w-[18px] h-[18px]" />
                  </Link>
                )}
                <Link
                  href="/profile"
                  title={user.name}
                  className="flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full ring-1 ring-white/10 hover:ring-[var(--htb-green)]/50 transition"
                >
                  <span className="w-7 h-7 rounded-full bg-[var(--htb-green)]/15 text-[var(--htb-green)] flex items-center justify-center text-sm font-semibold">
                    {user.name.charAt(0).toUpperCase()}
                  </span>
                  <span className="hidden xl:block max-w-[110px] truncate text-sm text-slate-200">{user.name}</span>
                  {isSubscribed && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-[var(--htb-green)] text-[#0b121e]">PRO</span>
                  )}
                </Link>
                <form action="/api/auth/logout" method="POST">
                  <button type="submit" title="Sign out" aria-label="Sign out" className="header-icon-btn hover:!text-[#ff6b8a]">
                    <LogOut className="w-[18px] h-[18px]" />
                  </button>
                </form>
              </>
            ) : (
              <>
                <Link href="/login" className="btn-ghost-dark">
                  Sign in
                </Link>
                <Link href="/register" className="btn-primary">
                  Get started
                </Link>
              </>
            )}
          </div>

          <div className="lg:hidden">
            <MobileNav user={user} isSubscribed={isSubscribed} navLinks={[...primaryLinks, ...secondaryLinks]} />
          </div>
        </div>
      </div>
    </header>
  );
}

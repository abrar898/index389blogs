import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronDown, ChevronRight, Home } from "lucide-react";

/**
 * Three-column documentation layout:
 *   xl+   : [nav sidebar] [content] [on-this-page + share + feedback]
 *   lg    : [content] [on-this-page + share + feedback]
 *   < lg  : single column; the page supplies inline fallbacks for the rails.
 */
export function ReadingLayout({ left, right, children }: { left?: ReactNode; right?: ReactNode; children: ReactNode }) {
  return (
    <div className="max-w-[90rem] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_16rem] xl:grid-cols-[15rem_minmax(0,1fr)_16rem] xl:gap-10">
      {left && (
        <aside className="hidden xl:block sticky top-24 self-start max-h-[calc(100dvh-7rem)] overflow-y-auto sidebar-scroll pr-2 -ml-2">
          {left}
        </aside>
      )}
      <div className={`min-w-0 ${left ? "" : "xl:col-span-2"}`}>{children}</div>
      {right && (
        <aside className="hidden lg:block sticky top-24 self-start max-h-[calc(100dvh-7rem)] overflow-y-auto sidebar-scroll space-y-5 pr-1">
          {right}
        </aside>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Left navigation sidebar                                            */
/* ------------------------------------------------------------------ */

export interface NavGroup {
  title: string;
  icon: ReactNode;
  count?: number;
  items: { label: string; href: string; active?: boolean; hint?: string }[];
  more?: { label: string; href: string };
}

export function DocSidebar({ groups }: { groups: NavGroup[] }) {
  return (
    <nav aria-label="Section navigation" className="space-y-6">
      {groups.map((g) => (
        <details key={g.title} open className="group/nav">
          <summary className="flex items-center justify-between gap-2 px-2 py-1 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
            <span className="flex items-center gap-2 min-w-0 text-[13px] font-bold uppercase tracking-wide text-[#9fef00]">
              <span className="flex-shrink-0">{g.icon}</span>
              <span className="truncate">{g.title}</span>
              {g.count !== undefined && (
                <span className="flex-shrink-0 text-[11px] font-semibold px-1.5 rounded-full border border-white/15 text-slate-400">
                  {g.count}
                </span>
              )}
            </span>
            <ChevronDown className="w-4 h-4 text-slate-500 transition-transform group-open/nav:rotate-180" />
          </summary>
          <ul className="mt-2 space-y-0.5">
            {g.items.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={item.active ? "page" : undefined}
                  className={`flex items-center justify-between gap-3 px-2.5 py-1.5 rounded-lg text-sm transition-colors ${
                    item.active
                      ? "bg-[#9fef00]/10 text-[#9fef00] font-medium"
                      : "text-slate-300 hover:text-white hover:bg-white/[0.04]"
                  }`}
                >
                  <span className="truncate">{item.label}</span>
                  {item.hint && (
                    <span className="flex-shrink-0 font-mono text-[11px] text-slate-500">{item.hint}</span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
          {g.more && (
            <Link href={g.more.href} className="inline-block mt-1.5 px-2.5 text-xs text-slate-400 hover:text-[#9fef00]">
              {g.more.label} →
            </Link>
          )}
        </details>
      ))}
    </nav>
  );
}

/* ------------------------------------------------------------------ */
/* Breadcrumb + meta                                                   */
/* ------------------------------------------------------------------ */

export function DocBreadcrumb({ crumbs }: { crumbs: { label: string; href?: string }[] }) {
  return (
    <nav
      aria-label="Breadcrumb"
      className="flex items-center gap-2 min-w-0 text-[13px] font-semibold uppercase tracking-wide overflow-hidden"
    >
      <Link href="/" aria-label="Home" className="flex-shrink-0 text-[#9fef00] hover:text-white">
        <Home className="w-4 h-4" />
      </Link>
      {crumbs.map((c, i) => {
        const last = i === crumbs.length - 1;
        return (
          <span key={i} className={`flex items-center gap-2 ${last ? "min-w-0" : "flex-shrink-0"}`}>
            <ChevronRight className="w-3.5 h-3.5 flex-shrink-0 text-slate-500" />
            {c.href && !last ? (
              <Link href={c.href} className="text-[#9fef00] hover:text-white whitespace-nowrap">
                {c.label}
              </Link>
            ) : (
              <span className="text-slate-200 truncate">{c.label}</span>
            )}
          </span>
        );
      })}
    </nav>
  );
}

export function DocMeta({ items }: { items: (string | false | null | undefined)[] }) {
  return (
    <p className="flex flex-wrap items-center gap-x-6 gap-y-1 text-sm text-slate-400">
      {items.filter(Boolean).map((m, i) => (
        <span key={i}>{m}</span>
      ))}
    </p>
  );
}

export const formatDate = (d: Date | string) =>
  new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

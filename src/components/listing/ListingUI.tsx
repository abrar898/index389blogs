import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight, Home, Lock, Monitor, Search, Terminal } from "lucide-react";
import { MAX_CARD_TAGS } from "@/lib/tags";

/* ------------------------------------------------------------------ */
/* URL helpers                                                         */
/* ------------------------------------------------------------------ */

export type Params = Record<string, string | undefined>;

/** Build `path?query`, dropping empty values and the default page. */
export function buildHref(path: string, params: Params, overrides: Params = {}) {
  const merged = { ...params, ...overrides };
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(merged)) {
    if (!v) continue;
    if (k === "page" && v === "1") continue;
    qs.set(k, v);
  }
  const s = qs.toString();
  return s ? `${path}?${s}` : path;
}

/* ------------------------------------------------------------------ */
/* Labels & badges                                                     */
/* ------------------------------------------------------------------ */

const LABELS: Record<string, string> = {
  HACKTHEBOX: "HackTheBox",
  TRYHACKME: "TryHackMe",
  PROVING_GROUNDS: "Proving Grounds",
  CTF: "CTF",
  VERY_EASY: "Very Easy",
};

export function humanize(value: string) {
  const key = value.toUpperCase();
  if (LABELS[key]) return LABELS[key];
  return key
    .toLowerCase()
    .split(/[_\s-]+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

type BadgeTone = "neutral" | "green" | "cyan" | "amber" | "red" | "purple" | "locked";

const TONES: Record<BadgeTone, string> = {
  neutral: "text-slate-300 border-white/10 bg-white/[0.03]",
  green: "text-[#9fef00] border-[#9fef00]/30 bg-[#9fef00]/10",
  cyan: "text-[#2de2e6] border-[#2de2e6]/30 bg-[#2de2e6]/10",
  amber: "text-amber-300 border-amber-400/30 bg-amber-400/10",
  red: "text-[#ff6b8a] border-[#ff3366]/30 bg-[#ff3366]/10",
  purple: "text-purple-300 border-purple-400/30 bg-purple-400/10",
  locked: "text-amber-300 border-amber-400/40 bg-amber-400/10",
};

export function difficultyTone(difficulty: string): BadgeTone {
  switch (difficulty.toUpperCase()) {
    case "VERY_EASY":
      return "cyan";
    case "EASY":
      return "green";
    case "MEDIUM":
      return "amber";
    case "HARD":
      return "red";
    case "INSANE":
      return "purple";
    default:
      return "neutral";
  }
}

export function Badge({
  tone = "neutral",
  icon,
  children,
}: {
  tone?: BadgeTone;
  icon?: ReactNode;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-semibold leading-5 whitespace-nowrap ${TONES[tone]}`}
    >
      {icon}
      {children}
    </span>
  );
}

export function LockedBadge() {
  return (
    <Badge tone="locked" icon={<Lock className="w-3 h-3" />}>
      Locked
    </Badge>
  );
}

export function OsBadge({ os }: { os: string }) {
  const Icon = os.toUpperCase() === "WINDOWS" ? Monitor : Terminal;
  return (
    <Badge icon={<Icon className="w-3 h-3" />}>
      {humanize(os)}
    </Badge>
  );
}

/* ------------------------------------------------------------------ */
/* Page frame: sticky sidebar + content                                */
/* ------------------------------------------------------------------ */

export interface SidebarItem {
  label: string;
  href: string;
  count: number;
  active: boolean;
}

export function ListingLayout({
  sidebarTitle,
  sidebarIcon,
  items,
  children,
}: {
  sidebarTitle: string;
  sidebarIcon: ReactNode;
  items: SidebarItem[];
  children: ReactNode;
}) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10 grid lg:grid-cols-[15rem_minmax(0,1fr)] gap-8 lg:gap-10">
      <aside
        aria-label={sidebarTitle}
        className="hidden lg:block lg:sticky lg:top-24 lg:self-start lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto sidebar-scroll"
      >
        <h2 className="flex items-center gap-2 px-3 mb-2 text-xs font-bold uppercase tracking-wider text-[#9fef00]">
          {sidebarIcon}
          {sidebarTitle}
        </h2>
        <nav className="space-y-0.5">
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className={`flex items-center justify-between gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                item.active
                  ? "bg-[#9fef00]/10 text-white font-medium"
                  : "text-slate-400 hover:text-white hover:bg-white/[0.04]"
              }`}
            >
              <span className="truncate">{item.label}</span>
              <span
                className={`text-[11px] tabular-nums px-1.5 rounded-md border ${
                  item.active ? "border-[#9fef00]/40 text-[#9fef00]" : "border-white/10 text-slate-500"
                }`}
              >
                {item.count}
              </span>
            </Link>
          ))}
        </nav>
      </aside>

      <div className="min-w-0 space-y-6">
        {/* Mobile / tablet: sidebar becomes a chip row */}
        <nav aria-label={sidebarTitle} className="lg:hidden scroll-row -mx-4 px-4 sm:mx-0 sm:px-0">
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-sm ${
                item.active
                  ? "border-[#9fef00]/50 bg-[#9fef00]/10 text-white"
                  : "border-white/10 text-slate-400"
              }`}
            >
              {item.label}
              <span className="text-[11px] text-slate-500 tabular-nums">{item.count}</span>
            </Link>
          ))}
        </nav>
        {children}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Header                                                              */
/* ------------------------------------------------------------------ */

export function ListingHeader({
  crumbs,
  icon,
  title,
  description,
  chips,
  action,
}: {
  crumbs: { label: string; href?: string }[];
  icon: ReactNode;
  title: string;
  description?: string;
  chips?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <header className="space-y-4">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
        <Link href="/" aria-label="Home" className="hover:text-white">
          <Home className="w-3.5 h-3.5" />
        </Link>
        {crumbs.map((c, i) => (
          <span key={i} className="inline-flex items-center gap-1.5 min-w-0">
            <ChevronRight className="w-3 h-3 flex-shrink-0" />
            {c.href ? (
              <Link href={c.href} className="hover:text-white truncate">
                {c.label}
              </Link>
            ) : (
              <span className="text-slate-300 truncate">{c.label}</span>
            )}
          </span>
        ))}
      </nav>

      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <span className="flex-shrink-0 w-11 h-11 rounded-xl flex items-center justify-center bg-[#9fef00]/10 border border-[#9fef00]/25 text-[#9fef00]">
            {icon}
          </span>
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">{title}</h1>
            {description && <p className="text-sm text-slate-400 mt-1 max-w-2xl">{description}</p>}
          </div>
        </div>
        {action}
      </div>

      {chips && <div className="flex flex-wrap items-center gap-2">{chips}</div>}
    </header>
  );
}

export function CountChip({ children, tone = "neutral" }: { children: ReactNode; tone?: BadgeTone }) {
  return <Badge tone={tone}>{children}</Badge>;
}

/* ------------------------------------------------------------------ */
/* Filter bar (plain GET form — works without JavaScript)              */
/* ------------------------------------------------------------------ */

export interface SelectField {
  name: string;
  label: string;
  value?: string;
  options: { value: string; label: string }[];
}

export function FilterBar({
  action,
  hidden = {},
  search,
  selects,
  resetHref,
  showReset,
}: {
  action: string;
  hidden?: Params;
  search: { value?: string; placeholder: string };
  selects: SelectField[];
  resetHref: string;
  showReset: boolean;
}) {
  return (
    <form
      action={action}
      method="GET"
      role="search"
      className="rounded-2xl border border-[#1f3352] bg-[#0f1a2b] p-3 sm:p-4 flex flex-wrap items-end gap-3"
    >
      {Object.entries(hidden).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}

      <label className="w-full md:flex-1 md:min-w-[12rem] space-y-1.5">
        <span className="filter-label">Search</span>
        <span className="relative block">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
          <input
            type="search"
            name="q"
            defaultValue={search.value}
            placeholder={search.placeholder}
            className="filter-field pl-9"
          />
        </span>
      </label>

      {selects.map((s) => (
        <label key={s.name} className="flex-1 min-w-[8.5rem] md:flex-none md:w-36 space-y-1.5">
          <span className="filter-label">{s.label}</span>
          <select name={s.name} defaultValue={s.value ?? ""} className="filter-field">
            {s.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      ))}

      <div className="flex items-center gap-2 w-full sm:w-auto">
        <button type="submit" className="btn-primary h-10 flex-1 sm:flex-none justify-center px-5">
          Apply
        </button>
        {showReset && (
          <Link href={resetHref} className="btn-ghost-dark h-10 flex-1 sm:flex-none justify-center">
            Reset
          </Link>
        )}
      </div>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Cards                                                               */
/* ------------------------------------------------------------------ */

export function ListingCard({
  href,
  badges,
  title,
  summary,
  tags,
  meta,
}: {
  href: string;
  badges: ReactNode;
  title: string;
  summary?: string | null;
  tags: { label: string; href?: string }[];
  meta: (string | null | undefined | false)[];
}) {
  const shown = tags.slice(0, MAX_CARD_TAGS);
  const extra = tags.length - shown.length;
  const metaParts = meta.filter(Boolean) as string[];

  return (
    <article className="group relative flex flex-col gap-3 p-5 rounded-2xl border border-[#1f3352] bg-[#0f1a2b] hover:border-[#9fef00]/45 hover:bg-[#111f33] transition-colors">
      <div className="flex flex-wrap items-center gap-1.5">{badges}</div>

      <h3 className="text-base sm:text-[17px] font-bold leading-snug text-white group-hover:text-[#9fef00] transition-colors">
        {/* stretched link: whole card is clickable, tag links stay on top */}
        <Link href={href} className="after:absolute after:inset-0 after:rounded-2xl">
          {title}
        </Link>
      </h3>

      {summary && <p className="text-sm text-slate-400 leading-relaxed line-clamp-2">{summary}</p>}

      {shown.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {shown.map((t) =>
            t.href ? (
              <Link
                key={t.label}
                href={t.href}
                className="relative z-10 px-2 py-0.5 rounded-md text-[11px] text-slate-300 bg-white/[0.04] border border-white/10 hover:text-[#9fef00] hover:border-[#9fef00]/40"
              >
                {t.label}
              </Link>
            ) : (
              <span key={t.label} className="px-2 py-0.5 rounded-md text-[11px] text-slate-300 bg-white/[0.04] border border-white/10">
                {t.label}
              </span>
            )
          )}
          {extra > 0 && (
            <span className="px-1.5 py-0.5 rounded-md text-[11px] text-slate-500 border border-white/10">+{extra}</span>
          )}
        </div>
      )}

      {metaParts.length > 0 && (
        <p className="mt-auto pt-1 text-xs text-slate-500 flex flex-wrap items-center gap-x-1.5">
          {metaParts.map((m, i) => (
            <span key={i} className="inline-flex items-center gap-1.5">
              {i > 0 && <span aria-hidden>·</span>}
              {m}
            </span>
          ))}
        </p>
      )}
    </article>
  );
}

export function EmptyState({ message, resetHref }: { message: string; resetHref: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-[#1f3352] p-10 text-center space-y-3">
      <p className="text-sm text-slate-400">{message}</p>
      <Link href={resetHref} className="btn-ghost-dark inline-flex">
        Clear filters
      </Link>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Pagination                                                          */
/* ------------------------------------------------------------------ */

export function ResultCount({ page, pageSize, total, noun }: { page: number; pageSize: number; total: number; noun: string }) {
  if (total === 0) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  return (
    <p className="text-xs text-slate-500">
      Showing {from}–{to} of {total} {noun}
    </p>
  );
}

export function Pagination({
  path,
  params,
  page,
  totalPages,
}: {
  path: string;
  params: Params;
  page: number;
  totalPages: number;
}) {
  if (totalPages <= 1) return null;

  const pages: (number | "…")[] = [];
  for (let p = 1; p <= totalPages; p++) {
    if (p === 1 || p === totalPages || Math.abs(p - page) <= 1) pages.push(p);
    else if (pages[pages.length - 1] !== "…") pages.push("…");
  }

  const btn = "inline-flex items-center justify-center min-w-9 h-9 px-2.5 rounded-lg border text-sm transition-colors";

  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-center gap-1.5 pt-2">
      {page > 1 ? (
        <Link href={buildHref(path, params, { page: String(page - 1) })} className={`${btn} border-white/10 text-slate-300 hover:border-[#9fef00]/40`} aria-label="Previous page">
          <ChevronLeft className="w-4 h-4" />
        </Link>
      ) : null}
      {pages.map((p, i) =>
        p === "…" ? (
          <span key={`gap-${i}`} className="px-1 text-slate-500">
            …
          </span>
        ) : (
          <Link
            key={p}
            href={buildHref(path, params, { page: String(p) })}
            aria-current={p === page ? "page" : undefined}
            className={`${btn} ${
              p === page ? "border-[#9fef00]/50 bg-[#9fef00]/10 text-white font-semibold" : "border-white/10 text-slate-400 hover:text-white"
            }`}
          >
            {p}
          </Link>
        )
      )}
      {page < totalPages ? (
        <Link href={buildHref(path, params, { page: String(page + 1) })} className={`${btn} border-white/10 text-slate-300 hover:border-[#9fef00]/40`} aria-label="Next page">
          <ChevronRight className="w-4 h-4" />
        </Link>
      ) : null}
    </nav>
  );
}

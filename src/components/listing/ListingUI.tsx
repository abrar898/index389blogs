import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight, Home, Lock, Monitor, Search, Terminal } from "lucide-react";
import { MAX_CARD_TAGS } from "@/lib/tags";
import { Cover } from "./Cover";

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
  green: "text-fix border-fix/40 bg-fix/10",
  cyan: "text-info border-info/30 bg-info/10",
  amber: "text-warn border-warn/40 bg-warn/10",
  red: "text-danger-soft border-danger/40 bg-danger/10",
  purple: "text-ground border-brand bg-brand",
  locked: "text-ground border-warn bg-warn",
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
/* Page frame and section tabs                                         */
/* ------------------------------------------------------------------ */

export interface SidebarItem {
  label: string;
  href: string;
  count: number;
  active: boolean;
}

export function ListingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12 space-y-7">
      {children}
    </div>
  );
}

/** Section tabs: one scrolling row on phones, wraps from tablet up. */
export function ListingTabs({ label, items }: { label: string; items: SidebarItem[] }) {
  return (
    <nav aria-label={label} className="scroll-row -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.active ? "page" : undefined}
          className={`pixel inline-flex items-center gap-2 px-4 min-h-11 text-sm font-semibold transition-colors ${
            item.active ? "bg-brand text-ground" : "bg-panel text-slate-200 hover:bg-card hover:text-white"
          }`}
        >
          {item.label}
          <span className={`tabular-nums font-normal ${item.active ? "" : "text-slate-400"}`}>{item.count}</span>
        </Link>
      ))}
    </nav>
  );
}

/* ------------------------------------------------------------------ */
/* Header                                                              */
/* ------------------------------------------------------------------ */

export function ListingHeader({
  crumbs,
  title,
  description,
  chips,
  action,
}: {
  crumbs: { label: string; href?: string }[];
  title: string;
  description?: string;
  chips?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <header className="space-y-4">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-slate-400">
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
          <div className="min-w-0">
            <h1 className="text-5xl sm:text-6xl leading-[0.92] text-white">{title}</h1>
            {description && <p className="text-base mt-3 max-w-2xl">{description}</p>}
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
      className="pixel bg-panel p-4 flex flex-wrap items-end gap-3"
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
  cover,
}: {
  href: string;
  cover?: string | null;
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
    <article className="tile pixel group relative flex flex-col gap-3 p-5">
      {cover && <Cover src={cover} className="-mx-5 -mt-5 mb-1" />}
      <div className="flex flex-wrap items-center gap-1.5">{badges}</div>

      <h3 className="text-lg font-bold leading-snug text-white group-hover:text-brand transition-colors">
        {/* stretched link: whole card is clickable, tag links stay on top */}
        <Link href={href} className="after:absolute after:inset-0">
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
                className="relative z-10 px-2 py-0.5 rounded-md text-[11px] text-slate-300 bg-white/[0.04] border border-white/10 hover:text-brand hover:border-brand/40"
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
        <p className="mt-auto pt-1 text-sm text-slate-400 flex flex-wrap items-center gap-x-4">
          {metaParts.map((m, i) => (
            <span key={i} className="inline-flex items-center gap-1.5">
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
    <div className="rounded-2xl border border-dashed border-line p-10 text-center space-y-3">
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
    <p className="text-sm text-slate-400">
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
        <Link href={buildHref(path, params, { page: String(page - 1) })} className={`${btn} border-white/10 text-slate-300 hover:border-brand/40`} aria-label="Previous page">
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
              p === page ? "border-brand/50 bg-brand/10 text-white font-semibold" : "border-white/10 text-slate-400 hover:text-white"
            }`}
          >
            {p}
          </Link>
        )
      )}
      {page < totalPages ? (
        <Link href={buildHref(path, params, { page: String(page + 1) })} className={`${btn} border-white/10 text-slate-300 hover:border-brand/40`} aria-label="Next page">
          <ChevronRight className="w-4 h-4" />
        </Link>
      ) : null}
    </nav>
  );
}

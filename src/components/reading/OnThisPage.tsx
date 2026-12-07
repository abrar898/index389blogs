"use client";

import { useEffect, useState } from "react";
import { ChevronDown, List } from "lucide-react";

export interface TocEntry {
  id: string;
  text: string;
  level: number;
}

/** Track which heading is currently being read. */
function useActiveHeading(ids: string[]) {
  const [active, setActive] = useState<string | null>(null);
  const key = ids.join("\n");

  useEffect(() => {
    if (!key) return;
    const headings = key
      .split("\n")
      .map((id) => document.getElementById(id)).filter((el): el is HTMLElement => !!el);
    if (headings.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      // Treat the band just under the sticky header as "being read".
      { rootMargin: "-96px 0px -65% 0px", threshold: 0 }
    );
    headings.forEach((h) => observer.observe(h));
    return () => observer.disconnect();
  }, [key]);

  return active;
}

function TocLinks({ toc, active, onNavigate }: { toc: TocEntry[]; active: string | null; onNavigate?: () => void }) {
  return (
    <ul className="space-y-0.5 border-l border-white/10">
      {toc.map((item) => {
        const isActive = item.id === active;
        return (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              onClick={onNavigate}
              title={item.text}
              className={`block -ml-px border-l-2 py-1.5 text-sm leading-snug truncate transition-colors ${
                item.level >= 3 ? "pl-6" : "pl-4"
              } ${
                isActive
                  ? "border-[#9fef00] text-[#9fef00] font-medium"
                  : "border-transparent text-slate-400 hover:text-white hover:border-white/30"
              }`}
            >
              {item.text}
            </a>
          </li>
        );
      })}
    </ul>
  );
}

/** Right-rail table of contents (desktop). */
export function OnThisPage({ toc }: { toc: TocEntry[] }) {
  const active = useActiveHeading(toc.map((t) => t.id));
  if (toc.length === 0) return null;
  return (
    <nav aria-label="On this page">
      <h2 className="flex items-center gap-2 mb-3 text-[13px] font-bold uppercase tracking-wide text-slate-300">
        <List className="w-4 h-4" /> On this page
      </h2>
      <TocLinks toc={toc} active={active} />
    </nav>
  );
}

/** Collapsible table of contents shown above the content on phones and tablets. */
export function OnThisPageMobile({ toc }: { toc: TocEntry[] }) {
  const [open, setOpen] = useState(false);
  const active = useActiveHeading(toc.map((t) => t.id));
  if (toc.length === 0) return null;
  return (
    <div className="lg:hidden rounded-xl border border-[#1f3352] bg-[#0f1a2b]">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-slate-200"
      >
        <span className="flex items-center gap-2">
          <List className="w-4 h-4 text-[#9fef00]" /> On this page
          <span className="text-xs font-normal text-slate-500">{toc.length} sections</span>
        </span>
        <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="px-4 pb-4 max-h-[50vh] overflow-y-auto sidebar-scroll">
          <TocLinks toc={toc} active={active} onNavigate={() => setOpen(false)} />
        </div>
      )}
    </div>
  );
}

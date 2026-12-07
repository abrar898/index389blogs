"use client";

import { useState, useSyncExternalStore } from "react";
import { Check, Link2, Mail, MessageCircle, Send, ThumbsDown, ThumbsUp } from "lucide-react";

const noopSubscribe = () => () => {};

/** Absolute URL of the current page (falls back to the path during SSR). */
function usePageUrl(path: string) {
  return useSyncExternalStore(
    noopSubscribe,
    () => window.location.origin + path,
    () => path
  );
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function RedditIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden className={className}>
      <ellipse cx="12" cy="14" rx="8" ry="5.5" />
      <circle cx="9" cy="13.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="15" cy="13.5" r="1" fill="currentColor" stroke="none" />
      <path d="M9.5 16.3c1.5 1 3.5 1 5 0M12 8.5l1.2-4.5 3.8.9" strokeLinecap="round" />
      <circle cx="18.3" cy="5.2" r="1.3" />
    </svg>
  );
}

const card = "rounded-2xl border border-[#1f3352] bg-[#0f1a2b] p-5";
const iconBtn =
  "inline-flex items-center justify-center w-10 h-10 rounded-full border border-white/10 text-slate-300 hover:text-[#9fef00] hover:border-[#9fef00]/50 transition-colors";

export function ShareCard({ path, title }: { path: string; title: string }) {
  const url = usePageUrl(path);
  const [copied, setCopied] = useState(false);
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);

  const targets = [
    { label: "Share on X", href: `https://x.com/intent/tweet?url=${u}&text=${t}`, icon: <XIcon className="w-4 h-4" /> },
    { label: "Share on Reddit", href: `https://www.reddit.com/submit?url=${u}&title=${t}`, icon: <RedditIcon className="w-[18px] h-[18px]" /> },
    { label: "Share on Telegram", href: `https://t.me/share/url?url=${u}&text=${t}`, icon: <Send className="w-4 h-4" /> },
    { label: "Share on WhatsApp", href: `https://wa.me/?text=${t}%20${u}`, icon: <MessageCircle className="w-4 h-4" /> },
    { label: "Share by email", href: `mailto:?subject=${t}&body=${u}`, icon: <Mail className="w-4 h-4" /> },
  ];

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard unavailable — the URL is still selectable in the field */
    }
  };

  return (
    <section className={card} aria-labelledby="share-heading">
      <h2 id="share-heading" className="text-base font-bold text-white mb-4">
        Share article
      </h2>
      <div className="flex flex-wrap gap-2">
        {targets.map((s) => (
          <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.label} title={s.label} className={iconBtn}>
            {s.icon}
          </a>
        ))}
      </div>
      <div className="flex items-center gap-2 mt-4">
        <input
          readOnly
          value={url}
          aria-label="Article link"
          onFocus={(e) => e.currentTarget.select()}
          className="filter-field h-10 min-w-0 flex-1 text-xs text-slate-400"
        />
        <button type="button" onClick={copy} aria-label="Copy link" title="Copy link" className={iconBtn + " rounded-lg flex-shrink-0"}>
          {copied ? <Check className="w-4 h-4 text-[#9fef00]" /> : <Link2 className="w-4 h-4" />}
        </button>
      </div>
    </section>
  );
}

export function HelpfulCard({ id }: { id: string }) {
  const [answer, setAnswer] = useState<"yes" | "no" | null>(null);

  const vote = (v: "yes" | "no") => {
    setAnswer(v);
    try {
      localStorage.setItem(`helpful:${id}`, v);
    } catch {
      /* storage blocked — the thank-you still shows */
    }
  };

  return (
    <section className={card} aria-labelledby="helpful-heading">
      <h2 id="helpful-heading" className="text-base font-bold text-white">
        Was this helpful?
      </h2>
      {answer ? (
        <p className="text-sm text-slate-400 mt-1.5">
          {answer === "yes" ? "Thanks — glad it helped." : "Thanks — we'll use this to improve the page."}
        </p>
      ) : (
        <>
          <p className="text-sm text-slate-400 mt-1">Your feedback helps improve this page.</p>
          <div className="grid grid-cols-2 gap-2 mt-4">
            <button type="button" onClick={() => vote("yes")} className="btn-ghost-dark h-11 justify-center rounded-xl">
              <ThumbsUp className="w-4 h-4" /> Yes
            </button>
            <button type="button" onClick={() => vote("no")} className="btn-ghost-dark h-11 justify-center rounded-xl">
              <ThumbsDown className="w-4 h-4" /> No
            </button>
          </div>
        </>
      )}
    </section>
  );
}

export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className="doc-action">
      Print
    </button>
  );
}

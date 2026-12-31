"use client";

import { useState, useEffect } from "react";
import { Bookmark, Check, Share2 } from "lucide-react";

interface BookmarkButtonProps {
  slug: string;
  title: string;
}

interface SavedArticle {
  slug: string;
  title: string;
  savedAt: string;
}

export function BookmarkButton({ slug, title }: BookmarkButtonProps) {
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("cybervault_bookmarks");
      if (stored) {
        const list: SavedArticle[] = JSON.parse(stored);
        setIsBookmarked(list.some((item) => item.slug === slug));
      }
    } catch {
      // ignore JSON parse error
    }
  }, [slug]);

  const toggleBookmark = () => {
    try {
      const stored = localStorage.getItem("cybervault_bookmarks");
      let list: SavedArticle[] = stored ? JSON.parse(stored) : [];

      if (isBookmarked) {
        list = list.filter((item) => item.slug !== slug);
        setIsBookmarked(false);
      } else {
        list.push({ slug, title, savedAt: new Date().toISOString() });
        setIsBookmarked(true);
      }

      localStorage.setItem("cybervault_bookmarks", JSON.stringify(list));
    } catch (e) {
      console.error(e);
    }
  };

  const shareArticle = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      });
    }
  };

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={toggleBookmark}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs transition-all ${
          isBookmarked
            ? "bg-brand/15 border-brand text-brand font-bold"
            : "bg-[var(--surface)] border-[var(--surface-border)] text-[var(--foreground)] hover:border-brand/60 hover:text-brand"
        }`}
        title={isBookmarked ? "Remove Bookmark" : "Save for offline reading"}
      >
        <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? "fill-brand" : ""}`} />
        <span>{isBookmarked ? "Saved" : "Save"}</span>
      </button>

      <button
        type="button"
        onClick={shareArticle}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[var(--surface)] border border-[var(--surface-border)] text-xs text-[var(--foreground)] hover:border-brand/60 hover:text-brand transition-colors"
        title="Copy article link"
      >
        {copied ? (
          <>
            <Check className="w-3.5 h-3.5 text-fix" />
            <span className="text-brand font-bold">Copied!</span>
          </>
        ) : (
          <>
            <Share2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Share</span>
          </>
        )}
      </button>
    </div>
  );
}

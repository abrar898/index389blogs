import type { TocItem } from "./renderer";

const normalize = (s: string) =>
  s
    .replace(/<[^>]*>/g, "")
    .replace(/&[a-z#0-9]+;/gi, " ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .toLowerCase();

/**
 * Prepare rendered markdown for the reading layout:
 *  - Many posts open with `# <title>`, which repeats the page title right
 *    under it. Drop that heading when it matches the title.
 *  - "On this page" lists the main sections only (h2), like a docs site;
 *    if a post has no h2 it falls back to the next level that exists.
 */
export function prepareDoc(html: string, toc: TocItem[], title: string) {
  let body = html;
  let entries = toc;

  const first = toc[0];
  if (first && first.level === 1 && normalize(first.text) === normalize(title)) {
    const re = new RegExp(`<h1[^>]*\\bid="${first.id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"[^>]*>[\\s\\S]*?</h1>`);
    if (re.test(body)) {
      body = body.replace(re, "");
      entries = toc.slice(1);
    }
  }

  const levels = entries.map((t) => t.level).filter((l) => l >= 2);
  const sectionLevel = levels.length ? Math.min(...levels) : undefined;
  const sections = sectionLevel ? entries.filter((t) => t.level === sectionLevel) : entries;

  return { html: body, toc: sections };
}

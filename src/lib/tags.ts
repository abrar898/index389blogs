/**
 * Tag curation for listing pages.
 *
 * Tags are kept in the database untouched; these rules only decide which
 * ones are worth showing as filters and on cards. Generic labels (difficulty
 * words, "writeup", "ctf") and duplicates of a category ("htb" next to
 * "hack-the-box") add noise without helping anyone find content.
 */
export const HIDDEN_TAG_SLUGS = new Set([
  "htb",
  "thm",
  "ctf",
  "writeup",
  "writeups",
  "walkthrough",
  "very-easy",
  "easy",
  "medium",
  "hard",
  "insane",
  "hack-the-box",
  "hackthebox",
  "tryhackme",
]);

/** How many tags the filter dropdown offers. */
export const MAX_FILTER_TAGS = 12;

/** How many tags a card shows before collapsing the rest into "+N". */
export const MAX_CARD_TAGS = 4;

export function isUsefulTag(slug: string) {
  return !HIDDEN_TAG_SLUGS.has(slug.toLowerCase());
}

/**
 * Pick the tags worth offering as filters: useful, actually used, most-used
 * first. The currently selected tag is always kept so the filter never loses it.
 */
export function curateFilterTags<T extends { slug: string; count: number }>(tags: T[], selected?: string) {
  const useful = tags
    .filter((t) => t.count > 0 && isUsefulTag(t.slug))
    .sort((a, b) => b.count - a.count || a.slug.localeCompare(b.slug));
  const top = useful.slice(0, MAX_FILTER_TAGS);
  if (selected && !top.some((t) => t.slug === selected)) {
    const current = tags.find((t) => t.slug === selected);
    if (current) top.push(current);
  }
  return top;
}

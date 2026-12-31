/**
 * Pixel-art covers in /public/covers, one per write-up, named after its slug.
 * To add one: save a 16:9 image as public/covers/<slug>.webp and list the slug here,
 * or set `coverImage` on the write-up, which always wins.
 */
const COVERS = new Set([
  "garfield-hackthebox-writeup",
  "hackthebox-bedside",
  "hackthebox-cohort",
  "hackthebox-connected",
  "hackthebox-cybervault-lab01",
  "hackthebox-dutybound-writeup",
  "hackthebox-enigma",
  "hackthebox-goodwords-challenges",
  "hackthebox-makesense",
  "hackthebox-nexus",
  "hackthebox-paperwork-linux-easy",
  "hackthebox-snapped",
  "tryhackme-hacker-holidays-complimentary",
  "tryhackme-publisher-boot-to-root",
  // Retired-machine write-ups
  "hackthebox-reactor",
  "hackthebox-devhub",
  "hackthebox-orion",
  "hackthebox-checkpoint",
  "hackthebox-nimbus",
  "hackthebox-silentium",
  "hackthebox-smarthire",
  "hackthebox-abducted",
  "hackthebox-principal",
  "hackthebox-support",
  "hackthebox-cap",
  "hackthebox-twomillion",
]);

export function coverFor(slug: string, coverImage?: string | null): string | null {
  return coverImage || (COVERS.has(slug) ? `/covers/${slug}.webp` : null);
}

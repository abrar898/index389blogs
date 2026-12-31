import { coverFor } from "@/lib/covers";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { Zap } from "lucide-react";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { isUserSubscribed } from "@/lib/subscription";
import {
  Badge,
  CountChip,
  EmptyState,
  FilterBar,
  ListingCard,
  ListingHeader,
  ListingLayout,
  ListingTabs,
  LockedBadge,
  OsBadge,
  Pagination,
  ResultCount,
  buildHref,
  difficultyTone,
  humanize,
} from "@/components/listing/ListingUI";

export const metadata = {
  title: "Hack The Box, TryHackMe & CTF Lab Write-ups",
  description: "Comprehensive penetration testing walkthroughs for Hack The Box, TryHackMe, and CTF machines.",
};

const PAGE_SIZE = 24;
const PATH = "/writeups";
const DIFFICULTY_ORDER = ["VERY_EASY", "EASY", "MEDIUM", "HARD", "INSANE"];

const SORTS = {
  newest: { label: "Newest", orderBy: { publishedAt: "desc" } },
  oldest: { label: "Oldest", orderBy: { publishedAt: "asc" } },
  az: { label: "A → Z", orderBy: { title: "asc" } },
} satisfies Record<string, { label: string; orderBy: Prisma.WriteUpOrderByWithRelationInput }>;

type SortKey = keyof typeof SORTS;

type SearchParams = {
  platform?: string;
  difficulty?: string;
  os?: string;
  q?: string;
  sort?: string;
  page?: string;
};

const byDifficulty = (a: string, b: string) => {
  const ia = DIFFICULTY_ORDER.indexOf(a);
  const ib = DIFFICULTY_ORDER.indexOf(b);
  return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
};

export default async function WriteupsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const platform = sp.platform?.toUpperCase() || undefined;
  const difficulty = sp.difficulty?.toUpperCase() || undefined;
  const os = sp.os?.toUpperCase() || undefined;
  const q = sp.q?.trim() || undefined;
  const sort: SortKey = sp.sort && sp.sort in SORTS ? (sp.sort as SortKey) : "newest";
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);

  const published: Prisma.WriteUpWhereInput = { status: "PUBLISHED" };
  const scope: Prisma.WriteUpWhereInput = { ...published, ...(platform && { platform }) };
  const where: Prisma.WriteUpWhereInput = {
    ...scope,
    ...(difficulty && { difficulty }),
    ...(os && { os }),
    ...(q && {
      OR: [
        { title: { contains: q, mode: "insensitive" } },
        { machineName: { contains: q, mode: "insensitive" } },
        { overview: { contains: q, mode: "insensitive" } },
        { skillsLearned: { contains: q, mode: "insensitive" } },
      ],
    }),
  };

  const [writeups, total, totalPublished, platforms, difficulties, osList, user] = await Promise.all([
    db.writeUp.findMany({
      where,
      include: { author: true },
      orderBy: SORTS[sort].orderBy,
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    db.writeUp.count({ where }),
    db.writeUp.count({ where: published }),
    db.writeUp.groupBy({ by: ["platform"], where: published, _count: { _all: true } }),
    db.writeUp.groupBy({ by: ["difficulty"], where: scope, _count: { _all: true } }),
    db.writeUp.groupBy({ by: ["os"], where: scope, _count: { _all: true } }),
    getCurrentUser().catch(() => null),
  ]);

  const slugs = writeups.map((w) => w.slug);
  const ids = writeups.map((w) => w.id);
  const [privateArticles, likes, subscribed] = await Promise.all([
    // A write-up is locked when its companion article is private.
    db.article.findMany({ where: { slug: { in: slugs }, visibility: "PRIVATE" }, select: { slug: true } }),
    db.bookmark.groupBy({
      by: ["contentId"],
      where: { contentType: "WRITEUP_LIKE", contentId: { in: ids } },
      _count: { id: true },
    }),
    user?.id ? isUserSubscribed(user.id).catch(() => false) : Promise.resolve(false),
  ]);
  const lockedSlugs = new Set(privateArticles.map((a) => a.slug));
  const likesMap = new Map(likes.map((l) => [l.contentId, l._count.id]));

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const lower = (v?: string) => v?.toLowerCase();
  const params = {
    platform: lower(platform),
    difficulty: lower(difficulty),
    os: lower(os),
    q,
    sort: sort === "newest" ? undefined : sort,
  };
  const hasFilters = Boolean(difficulty || os || q || sort !== "newest");
  const platformLabel = platform ? humanize(platform) : undefined;
  const scopeTotal = platform ? platforms.find((p) => p.platform === platform)?._count._all ?? 0 : totalPublished;
  const sortedDifficulties = [...difficulties].sort((a, b) => byDifficulty(a.difficulty, b.difficulty));

  const sidebarItems = [
    { label: "All write-ups", href: PATH, count: totalPublished, active: !platform },
    ...[...platforms]
      .sort((a, b) => b._count._all - a._count._all)
      .map((p) => ({
        label: humanize(p.platform),
        href: buildHref(PATH, { platform: p.platform.toLowerCase() }),
        count: p._count._all,
        active: p.platform === platform,
      })),
  ];

  return (
    <ListingLayout>
      <ListingHeader
        crumbs={platformLabel ? [{ label: "Write-ups", href: PATH }, { label: platformLabel }] : [{ label: "Write-ups" }]}
        title={platformLabel ? `${platformLabel} Write-ups` : "Lab & CTF Write-ups"}
        description="Walkthroughs for HackTheBox, TryHackMe and CTF machines — enumeration, initial access and privilege escalation."
        action={
          !subscribed && (
            <Link href="/subscribe" className="btn-pro self-start">
              <Zap className="w-3.5 h-3.5 fill-current" /> Unlock locked write-ups
            </Link>
          )
        }
        chips={
          <>
            <CountChip>{scopeTotal.toLocaleString()} write-ups</CountChip>
            {sortedDifficulties.map((d) => (
              <Link key={d.difficulty} href={buildHref(PATH, { ...params, difficulty: d.difficulty.toLowerCase(), page: undefined })}>
                <Badge tone={difficultyTone(d.difficulty)}>
                  {d._count._all} × {humanize(d.difficulty)}
                </Badge>
              </Link>
            ))}
          </>
        }
      />

      <ListingTabs label="Platforms" items={sidebarItems} />

      <FilterBar
        action={PATH}
        hidden={{ platform: lower(platform) }}
        search={{ value: q, placeholder: "Search machines, techniques…" }}
        selects={[
          {
            name: "difficulty",
            label: "Difficulty",
            value: lower(difficulty),
            options: [
              { value: "", label: "Any" },
              ...sortedDifficulties.map((d) => ({ value: d.difficulty.toLowerCase(), label: humanize(d.difficulty) })),
            ],
          },
          {
            name: "os",
            label: "OS",
            value: lower(os),
            options: [{ value: "", label: "Any" }, ...osList.map((o) => ({ value: o.os.toLowerCase(), label: humanize(o.os) }))],
          },
          {
            name: "sort",
            label: "Sort",
            value: sort,
            options: Object.entries(SORTS).map(([value, s]) => ({ value, label: s.label })),
          },
        ]}
        resetHref={buildHref(PATH, { platform: lower(platform) })}
        showReset={hasFilters}
      />

      <ResultCount page={page} pageSize={PAGE_SIZE} total={total} noun="write-ups" />

      {writeups.length === 0 ? (
        <EmptyState message="No write-ups match these filters." resetHref={buildHref(PATH, { platform: lower(platform) })} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {writeups.map((w) => {
            const likesCount = likesMap.get(w.id) ?? 0;
            return (
              <ListingCard
                key={w.id}
                href={`/writeups/${w.slug}`}
                cover={coverFor(w.slug, w.coverImage)}
                badges={
                  <>
                    {!platform && <Badge>{humanize(w.platform)}</Badge>}
                    <Badge tone={difficultyTone(w.difficulty)}>{humanize(w.difficulty)}</Badge>
                    <OsBadge os={w.os} />
                    {lockedSlugs.has(w.slug) && <LockedBadge />}
                  </>
                }
                title={w.title}
                summary={w.overview}
                tags={w.skillsLearned
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean)
                  .map((s) => ({ label: s.toLowerCase() }))}
                meta={[
                  w.author.name,
                  new Date(w.publishedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
                  likesCount > 0 && `♥ ${likesCount}`,
                ]}
              />
            );
          })}
        </div>
      )}

      <Pagination path={PATH} params={params} page={page} totalPages={totalPages} />
    </ListingLayout>
  );
}

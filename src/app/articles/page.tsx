import { coverFor } from "@/lib/covers";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { curateFilterTags, isUsefulTag } from "@/lib/tags";
import { SavedArticlesSection } from "@/components/articles/SavedArticlesSection";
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
  Pagination,
  ResultCount,
  buildHref,
} from "@/components/listing/ListingUI";

export const metadata = {
  title: "Cybersecurity Articles & Tutorials",
  description:
    "Browse in-depth cybersecurity tutorials, defensive strategies, offensive security guides, and research publications.",
};

const PAGE_SIZE = 24;
const PATH = "/articles";

const SORTS = {
  newest: { label: "Newest", orderBy: { publishedAt: "desc" } },
  oldest: { label: "Oldest", orderBy: { publishedAt: "asc" } },
  popular: { label: "Most viewed", orderBy: { viewsCount: "desc" } },
  quick: { label: "Quick reads", orderBy: { readingTimeMinutes: "asc" } },
} satisfies Record<string, { label: string; orderBy: Prisma.ArticleOrderByWithRelationInput }>;

type SortKey = keyof typeof SORTS;

type SearchParams = {
  category?: string;
  tag?: string;
  q?: string;
  access?: string;
  sort?: string;
  page?: string;
};

export default async function ArticlesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const category = sp.category || undefined;
  const tag = sp.tag || undefined;
  const q = sp.q?.trim() || undefined;
  const access = sp.access === "free" || sp.access === "locked" ? sp.access : undefined;
  const sort: SortKey = sp.sort && sp.sort in SORTS ? (sp.sort as SortKey) : "newest";
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);

  // Everything a reader can browse; category is applied on top of this.
  const listable: Prisma.ArticleWhereInput = {
    status: "PUBLISHED",
    visibility: { in: ["PUBLIC", "PRIVATE"] },
  };

  const where: Prisma.ArticleWhereInput = {
    ...listable,
    ...(access === "free" && { visibility: "PUBLIC" }),
    ...(access === "locked" && { visibility: "PRIVATE" }),
    ...(category && { category: { slug: category } }),
    ...(tag && { tags: { some: { tag: { slug: tag } } } }),
    ...(q && {
      OR: [
        { title: { contains: q, mode: "insensitive" } },
        { summary: { contains: q, mode: "insensitive" } },
        { subtitle: { contains: q, mode: "insensitive" } },
      ],
    }),
  };

  const [articles, total, totalListable, lockedCount, categories, tags] = await Promise.all([
    db.article.findMany({
      where,
      include: { author: true, category: true, tags: { include: { tag: true } } },
      orderBy: SORTS[sort].orderBy,
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    db.article.count({ where }),
    db.article.count({ where: listable }),
    db.article.count({ where: { ...listable, visibility: "PRIVATE" } }),
    db.category.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { articles: { where: listable } } } },
    }),
    db.tag.findMany({
      include: { _count: { select: { articles: { where: { article: listable } } } } },
    }),
  ]);

  const activeCategory = categories.find((c) => c.slug === category);
  const filterTags = curateFilterTags(
    tags.map((t) => ({ slug: t.slug, name: t.name, count: t._count.articles })),
    tag
  );
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const params = { category, tag, q, access, sort: sort === "newest" ? undefined : sort };
  const hasFilters = Boolean(tag || q || access || sort !== "newest");

  const sidebarItems = [
    { label: "All articles", href: PATH, count: totalListable, active: !category },
    ...categories
      .filter((c) => c._count.articles > 0)
      .map((c) => ({
        label: c.name,
        href: buildHref(PATH, { category: c.slug }),
        count: c._count.articles,
        active: c.slug === category,
      })),
  ];

  return (
    <ListingLayout>
      <ListingHeader
        crumbs={activeCategory ? [{ label: "Articles", href: PATH }, { label: activeCategory.name }] : [{ label: "Articles" }]}
        title={activeCategory ? activeCategory.name : "Articles & Research"}
        description={
          activeCategory?.description ||
          "Technical guides, defensive architectures, penetration testing methodology and original research."
        }
        chips={
          <>
            <CountChip>{(activeCategory ? activeCategory._count.articles : totalListable).toLocaleString()} articles</CountChip>
            {lockedCount > 0 && !activeCategory && <CountChip tone="locked">{lockedCount} locked</CountChip>}
          </>
        }
      />

      <ListingTabs label="Categories" items={sidebarItems} />

      <FilterBar
        action={PATH}
        hidden={{ category }}
        search={{ value: q, placeholder: "Search articles…" }}
        selects={[
          {
            name: "tag",
            label: "Tag",
            value: tag,
            options: [{ value: "", label: "Any" }, ...filterTags.map((t) => ({ value: t.slug, label: `#${t.slug}` }))],
          },
          {
            name: "access",
            label: "Access",
            value: access,
            options: [
              { value: "", label: "All" },
              { value: "free", label: "Free" },
              { value: "locked", label: "Locked" },
            ],
          },
          {
            name: "sort",
            label: "Sort",
            value: sort,
            options: Object.entries(SORTS).map(([value, s]) => ({ value, label: s.label })),
          },
        ]}
        resetHref={buildHref(PATH, { category })}
        showReset={hasFilters}
      />

      <SavedArticlesSection />

      <ResultCount page={page} pageSize={PAGE_SIZE} total={total} noun="articles" />

      {articles.length === 0 ? (
        <EmptyState message="No articles match these filters." resetHref={buildHref(PATH, { category })} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {articles.map((a) => (
            <ListingCard
              key={a.id}
              href={`/articles/${a.slug}`}
                cover={coverFor(a.slug, a.coverImage)}
              badges={
                <>
                  {a.category && <Badge tone="cyan">{a.category.name}</Badge>}
                  {a.visibility === "PRIVATE" && <LockedBadge />}
                </>
              }
              title={a.title}
              summary={a.summary}
              tags={a.tags
                .filter((t) => isUsefulTag(t.tag.slug))
                .map((t) => ({ label: t.tag.slug, href: buildHref(PATH, { tag: t.tag.slug }) }))}
              meta={[
                a.author.name,
                a.publishedAt &&
                  new Date(a.publishedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
                `${a.readingTimeMinutes} min read`,
              ]}
            />
          ))}
        </div>
      )}

      <Pagination path={PATH} params={params} page={page} totalPages={totalPages} />
    </ListingLayout>
  );
}

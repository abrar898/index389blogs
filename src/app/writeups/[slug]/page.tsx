import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { coverFor } from "@/lib/covers";
import { Cover } from "@/components/listing/Cover";
import { getCurrentUser } from "@/lib/auth/session";
import { parseMarkdown } from "@/lib/markdown/renderer";
import { prepareDoc } from "@/lib/markdown/doc";
import { Flag, Layers } from "lucide-react";
import { ReadingLayout, DocSidebar, DocBreadcrumb, DocMeta, formatDate, type NavGroup } from "@/components/reading/ReadingLayout";
import { OnThisPage, OnThisPageMobile } from "@/components/reading/OnThisPage";
import { ShareCard, HelpfulCard, PrintButton } from "@/components/reading/ShareAndFeedback";
import { Badge, LockedBadge, OsBadge, difficultyTone, humanize } from "@/components/listing/ListingUI";
import { PrivateAccessGate } from "@/components/articles/PrivateAccessGate";
import { getContentAccess } from "@/lib/permissions/content-access";
import { WriteUpLikeButton } from "@/components/writeups/WriteUpLikeButton";
import { BookmarkButton } from "@/components/articles/BookmarkButton";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const writeup = await db.writeUp.findUnique({
    where: { slug },
    select: { title: true, overview: true, coverImage: true, status: true },
  });

  if (!writeup || writeup.status !== "PUBLISHED") return { title: "Write-up Not Found | CyberVault" };

  const cover = coverFor(slug, writeup.coverImage);

  return {
    title: `${writeup.title} — Walkthrough`,
    description: writeup.overview,
    ...(cover && {
      openGraph: { title: writeup.title, description: writeup.overview, type: "article" as const, images: [cover] },
      twitter: { card: "summary_large_image" as const, images: [cover] },
    }),
  };
}

export default async function WriteUpDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const currentUser = await getCurrentUser();

  const writeup = await db.writeUp.findUnique({
    where: { slug },
    include: { author: true },
  });

  if (!writeup) {
    notFound();
  }

  // Check if article or writeup has private visibility
  const article = await db.article.findUnique({
    where: { slug },
    select: { visibility: true, authorId: true },
  });

  const isPrivate = article?.visibility === "PRIVATE";
  const access = await getContentAccess({
    slug,
    status: writeup.status,
    visibility: article?.visibility ?? "PUBLIC",
    authorId: writeup.authorId,
  });
  if (access === "hidden") notFound();
  if (access === "locked") {
    return (
      <PrivateAccessGate
        articleTitle={writeup.title}
        articleSummary={writeup.overview}
        slug={writeup.slug}
        isLoggedIn={!!currentUser}
        userRole={currentUser?.role}
      />
    );
  }

  const cover = coverFor(writeup.slug, writeup.coverImage);
  const parsed = parseMarkdown(writeup.content);
  const { html, toc } = prepareDoc(parsed.html, parsed.toc, writeup.title);

  // Fetch likes count and if current user has liked
  const initialLikesCount = await db.bookmark.count({
    where: {
      contentType: "WRITEUP_LIKE",
      contentId: writeup.id,
    },
  });

  let initialHasLiked = false;
  if (currentUser) {
    const userLike = await db.bookmark.findUnique({
      where: {
        userId_contentType_contentId: {
          userId: currentUser.id,
          contentType: "WRITEUP_LIKE",
          contentId: writeup.id,
        },
      },
    });
    initialHasLiked = !!userLike;
  }


  const [platformCounts, siblings] = await Promise.all([
    db.writeUp.groupBy({ by: ["platform"], where: { status: "PUBLISHED" }, _count: { _all: true } }),
    db.writeUp.findMany({
      where: { status: "PUBLISHED", platform: writeup.platform },
      orderBy: { publishedAt: "desc" },
      take: 12,
      select: { id: true, title: true, slug: true, machineName: true, difficulty: true },
    }),
  ]);

  const path = `/writeups/${writeup.slug}`;
  const platformLabel = humanize(writeup.platform);
  const platformHref = `/writeups?platform=${writeup.platform.toLowerCase()}`;
  const splitSkills = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);
  const required = splitSkills(writeup.skillsRequired);
  const learned = splitSkills(writeup.skillsLearned);
  const sortedPlatforms = [...platformCounts].sort((a, b) => b._count._all - a._count._all);

  const navGroups: NavGroup[] = [
    {
      title: "Platforms",
      icon: <Layers className="w-4 h-4" />,
      count: sortedPlatforms.length,
      items: sortedPlatforms.map((p) => ({
        label: humanize(p.platform),
        href: `/writeups?platform=${p.platform.toLowerCase()}`,
        active: p.platform === writeup.platform,
        hint: String(p._count._all),
      })),
      more: { label: "Browse all write-ups", href: "/writeups" },
    },
  ];
  if (siblings.length > 1) {
    navGroups.push({
      title: `${platformLabel} machines`,
      icon: <Flag className="w-4 h-4" />,
      count: sortedPlatforms.find((p) => p.platform === writeup.platform)?._count._all,
      items: siblings.map((s) => ({
        label: s.machineName || s.title,
        href: `/writeups/${s.slug}`,
        active: s.id === writeup.id,
        hint: humanize(s.difficulty),
      })),
      more: { label: "View all", href: platformHref },
    });
  }


  return (
    <ReadingLayout
      left={<DocSidebar groups={navGroups} />}
      right={
        <>
          <OnThisPage toc={toc} />
          <ShareCard path={path} title={writeup.title} />
          <HelpfulCard id={`writeup:${writeup.slug}`} />
        </>
      }
    >
      <article className="space-y-6">
        <header className="space-y-5">
          <DocBreadcrumb
            crumbs={[
              { label: "Write-ups", href: "/writeups" },
              { label: platformLabel, href: platformHref },
              { label: writeup.title },
            ]}
          />

          {cover && <Cover src={cover} preload className="pixel" />}

          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone={difficultyTone(writeup.difficulty)}>{humanize(writeup.difficulty)}</Badge>
            <OsBadge os={writeup.os} />
            {isPrivate && <LockedBadge />}
          </div>

          <h1 className="text-5xl lg:text-6xl leading-[0.92] text-white">
            {writeup.title}
          </h1>

          <DocMeta
            items={[
              `Published ${formatDate(writeup.publishedAt)}`,
              formatDate(writeup.updatedAt) !== formatDate(writeup.publishedAt) && `Last updated ${formatDate(writeup.updatedAt)}`,
              `By ${writeup.author.name}`,
            ]}
          />

          <div className="flex flex-wrap items-center gap-2 pb-5 border-b border-line">
            <WriteUpLikeButton
              writeupId={writeup.id}
              initialCount={initialLikesCount}
              initialHasLiked={initialHasLiked}
              isLoggedIn={!!currentUser}
            />
            <BookmarkButton slug={writeup.slug} title={writeup.title} />
            <PrintButton />
          </div>
        </header>

        {writeup.overview && <p className="text-base sm:text-lg text-slate-300 leading-relaxed">{writeup.overview}</p>}

        {(required.length > 0 || learned.length > 0) && (
          <div className="grid sm:grid-cols-2 gap-3">
            {required.length > 0 && <SkillList label="Skills required" items={required} />}
            {learned.length > 0 && <SkillList label="Key takeaways" items={learned} accent />}
          </div>
        )}

        <OnThisPageMobile toc={toc} />

        <div className="article-prose" dangerouslySetInnerHTML={{ __html: html }} />

        <div className="lg:hidden grid sm:grid-cols-2 gap-4 pt-6 border-t border-line">
          <ShareCard path={path} title={writeup.title} />
          <HelpfulCard id={`writeup:${writeup.slug}`} />
        </div>
      </article>
    </ReadingLayout>
  );
}
function SkillList({ label, items, accent }: { label: string; items: string[]; accent?: boolean }) {
  return (
  <div className="p-4 rounded-xl border border-line bg-panel space-y-2.5">
    <p className={`text-xs font-bold uppercase tracking-wide ${accent ? "text-brand" : "text-slate-400"}`}>{label}</p>
    <div className="flex flex-wrap gap-1.5">
      {items.map((s) => (
        <span key={s} className="px-2 py-0.5 rounded-md border border-white/10 bg-white/[0.03] text-xs text-slate-300">
          {s}
        </span>
      ))}
    </div>
  </div>
  );
}

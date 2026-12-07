import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { parseMarkdown } from "@/lib/markdown/renderer";
import { prepareDoc } from "@/lib/markdown/doc";
import { Flag, Layers } from "lucide-react";
import { ReadingLayout, DocSidebar, DocBreadcrumb, DocMeta, formatDate, type NavGroup } from "@/components/reading/ReadingLayout";
import { OnThisPage, OnThisPageMobile } from "@/components/reading/OnThisPage";
import { ShareCard, HelpfulCard, PrintButton } from "@/components/reading/ShareAndFeedback";
import { Badge, LockedBadge, OsBadge, difficultyTone, humanize } from "@/components/listing/ListingUI";
import { PrivateAccessGate } from "@/components/articles/PrivateAccessGate";
import { isUserSubscribed } from "@/lib/subscription";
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
    select: { title: true, overview: true },
  });

  if (!writeup) return { title: "Write-up Not Found | CyberVault" };

  return {
    title: `${writeup.title} — Walkthrough`,
    description: writeup.overview,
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
  const isPrivilegedUser =
    currentUser &&
    (currentUser.role === "ADMIN" ||
      currentUser.role === "EDITOR" ||
      (currentUser.role === "AUTHOR" && currentUser.id === writeup.authorId));

  const isSubscriber = await isUserSubscribed(currentUser?.id);
  const hasAccess = isPrivilegedUser || isSubscriber;

  if (isPrivate && !hasAccess) {
    const cookieStore = await cookies();
    const enteredPasscode = cookieStore.get(`access_code_${slug}`)?.value?.trim();
    const validCodes = [
      process.env.PRIVATE_ARTICLE_CODE || "IDX#389!OpSec_Vault9x",
    ].map((c) => c.toLowerCase());

    const isCodeValid =
      enteredPasscode && validCodes.includes(enteredPasscode.toLowerCase());

    if (!isCodeValid) {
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
  }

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

          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone={difficultyTone(writeup.difficulty)}>{humanize(writeup.difficulty)}</Badge>
            <OsBadge os={writeup.os} />
            {isPrivate && <LockedBadge />}
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold tracking-tight leading-[1.12] text-[#9fef00]">
            {writeup.title}
          </h1>

          <DocMeta
            items={[
              `Published ${formatDate(writeup.publishedAt)}`,
              formatDate(writeup.updatedAt) !== formatDate(writeup.publishedAt) && `Last updated ${formatDate(writeup.updatedAt)}`,
              `By ${writeup.author.name}`,
            ]}
          />

          <div className="flex flex-wrap items-center gap-2 pb-5 border-b border-[#1f3352]">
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

        <div className="lg:hidden grid sm:grid-cols-2 gap-4 pt-6 border-t border-[#1f3352]">
          <ShareCard path={path} title={writeup.title} />
          <HelpfulCard id={`writeup:${writeup.slug}`} />
        </div>
      </article>
    </ReadingLayout>
  );
}
function SkillList({ label, items, accent }: { label: string; items: string[]; accent?: boolean }) {
  return (
  <div className="p-4 rounded-xl border border-[#1f3352] bg-[#0f1a2b] space-y-2.5">
    <p className={`text-xs font-bold uppercase tracking-wide ${accent ? "text-[#9fef00]" : "text-slate-400"}`}>{label}</p>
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

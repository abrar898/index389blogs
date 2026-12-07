import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import Link from "next/link";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { parseMarkdown } from "@/lib/markdown/renderer";
import { prepareDoc } from "@/lib/markdown/doc";
import { canEditArticle } from "@/lib/permissions/rbac";
import { isUserSubscribed } from "@/lib/subscription";
import { PrivateAccessGate } from "@/components/articles/PrivateAccessGate";
import { BookmarkButton } from "@/components/articles/BookmarkButton";
import { isUsefulTag } from "@/lib/tags";
import { ReadingLayout, DocSidebar, DocBreadcrumb, DocMeta, formatDate, type NavGroup } from "@/components/reading/ReadingLayout";
import { OnThisPage, OnThisPageMobile } from "@/components/reading/OnThisPage";
import { ShareCard, HelpfulCard } from "@/components/reading/ShareAndFeedback";
import { FileDown, FileText, Printer, Edit, Tag, GitBranch, Globe, MessageSquare, Layers, Lock } from "lucide-react";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = await db.article.findUnique({
    where: { slug },
    select: { title: true, summary: true, seoTitle: true, seoDescription: true },
  });

  if (!article) return { title: "Article Not Found | CyberVault" };

  return {
    title: article.seoTitle || article.title,
    description: article.seoDescription || article.summary,
  };
}

export default async function ArticleDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const currentUser = await getCurrentUser();

  const article = await db.article.findUnique({
    where: { slug },
    include: {
      author: { include: { profile: true } },
      category: true,
      tags: { include: { tag: true } },
      comments: {
        where: { status: "APPROVED" },
        include: { author: true, replies: { include: { author: true } } },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!article) {
    notFound();
  }

  const cookieStore = await cookies();
  const enteredPasscode = cookieStore.get(`access_code_${slug}`)?.value?.trim();

  // Determine access privileges:
  const isPrivilegedUser =
    currentUser &&
    (currentUser.role === "ADMIN" ||
      currentUser.role === "EDITOR" ||
      (currentUser.role === "AUTHOR" && currentUser.id === article.authorId));

  const isSubscriber = await isUserSubscribed(currentUser?.id);
  const hasAccess = isPrivilegedUser || isSubscriber;

  // If unpublished draft/review and not privileged, block
  if (article.status !== "PUBLISHED" && !isPrivilegedUser) {
    notFound();
  }

  // If private article:
  // 1. Privileged users (ADMIN, EDITOR, AUTHOR of article) and active Pro subscribers see immediately
  // 2. Regular users or guests can view if they entered an accepted passcode
  // 3. Otherwise, render the interactive PrivateAccessGate passcode & Pro subscription card!
  if (article.visibility === "PRIVATE" && !hasAccess) {
    const validCodes = [
      process.env.PRIVATE_ARTICLE_CODE || "IDX#389!OpSec_Vault9x",
    ].map((c) => c.toLowerCase());

    const isCodeValid =
      enteredPasscode && validCodes.includes(enteredPasscode.toLowerCase());

    if (!isCodeValid) {
      return (
        <PrivateAccessGate
          articleTitle={article.title}
          articleSummary={article.summary}
          slug={article.slug}
          isLoggedIn={!!currentUser}
          userRole={currentUser?.role}
        />
      );
    }
  }

  const parsed = parseMarkdown(article.content);
  const { readingTimeMinutes } = parsed;
  const { html, toc } = prepareDoc(parsed.html, parsed.toc, article.title);

  const listable = {
    status: "PUBLISHED",
    visibility: { in: ["PUBLIC", "PRIVATE"] },
  };

  const [categories, siblings] = await Promise.all([
    db.category.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { articles: { where: listable } } } },
    }),
    article.categoryId
      ? db.article.findMany({
          where: { ...listable, categoryId: article.categoryId },
          orderBy: { publishedAt: "desc" },
          take: 12,
          select: { id: true, title: true, slug: true, readingTimeMinutes: true },
        })
      : Promise.resolve([]),
  ]);

  const usedCategories = categories.filter((c) => c._count.articles > 0);
  const related = siblings.filter((s) => s.id !== article.id).slice(0, 3);
  const userCanEdit = canEditArticle(currentUser, article.authorId);
  const path = `/articles/${article.slug}`;
  const minutes = article.readingTimeMinutes || readingTimeMinutes;
  const tags = article.tags.filter((t) => isUsefulTag(t.tag.slug));

  const navGroups: NavGroup[] = [
    {
      title: "Categories",
      icon: <Layers className="w-4 h-4" />,
      count: usedCategories.length,
      items: usedCategories.map((c) => ({
        label: c.name,
        href: `/articles?category=${c.slug}`,
        active: c.id === article.categoryId,
        hint: String(c._count.articles),
      })),
      more: { label: "Browse all articles", href: "/articles" },
    },
  ];
  if (article.category && siblings.length > 1) {
    navGroups.push({
      title: article.category.name,
      icon: <FileText className="w-4 h-4" />,
      count: article.category ? usedCategories.find((c) => c.id === article.categoryId)?._count.articles : undefined,
      items: siblings.map((s) => ({
        label: s.title,
        href: `/articles/${s.slug}`,
        active: s.id === article.id,
        hint: `${s.readingTimeMinutes}m`,
      })),
      more: { label: "View all", href: `/articles?category=${article.category.slug}` },
    });
  }

  return (
    <ReadingLayout
      left={<DocSidebar groups={navGroups} />}
      right={
        <>
          <OnThisPage toc={toc} />
          <ShareCard path={path} title={article.title} />
          <HelpfulCard id={`article:${article.slug}`} />
        </>
      }
    >
      <article className="space-y-6">
        <header className="space-y-5">
          <DocBreadcrumb
            crumbs={[
              { label: "Articles", href: "/articles" },
              ...(article.category ? [{ label: article.category.name, href: `/articles?category=${article.category.slug}` }] : []),
              { label: article.title },
            ]}
          />

          <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold tracking-tight leading-[1.12] text-[#9fef00]">
            {article.title}
          </h1>

          {article.subtitle && <p className="text-base sm:text-lg text-slate-300 leading-relaxed">{article.subtitle}</p>}

          <DocMeta
            items={[
              `${minutes} min read`,
              article.publishedAt ? `Published ${formatDate(article.publishedAt)}` : "Unpublished",
              article.updatedAt &&
                (!article.publishedAt || formatDate(article.updatedAt) !== formatDate(article.publishedAt)) &&
                `Last updated ${formatDate(article.updatedAt)}`,
              `By ${article.author.name}`,
            ]}
          />

          <div className="flex flex-wrap items-center gap-2 pb-5 border-b border-[#1f3352]">
            {article.visibility === "PRIVATE" && (
              <span className="inline-flex items-center gap-1 h-[2.1rem] px-2.5 rounded-lg border border-amber-400/40 bg-amber-400/10 text-amber-300 text-xs font-semibold">
                <Lock className="w-3.5 h-3.5" /> Pro
              </span>
            )}
            <BookmarkButton slug={article.slug} title={article.title} />
            <a href={`/api/export/docx?slug=${article.slug}`} download className="doc-action" title="Download Word document">
              <FileDown className="w-3.5 h-3.5 text-[#9fef00]" /> DOCX
            </a>
            <Link href={`${path}/print`} target="_blank" className="doc-action" title="Print-friendly PDF view">
              <Printer className="w-3.5 h-3.5 text-[#2de2e6]" /> PDF / Print
            </Link>
            {userCanEdit && (
              <Link href={`/dashboard/articles/${article.id}/edit`} className="btn-primary h-[2.1rem] text-[0.8rem]">
                <Edit className="w-3.5 h-3.5" /> Edit
              </Link>
            )}
          </div>
        </header>

        <OnThisPageMobile toc={toc} />

        <div className="article-prose" dangerouslySetInnerHTML={{ __html: html }} />

        {tags.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-6 border-t border-[#1f3352]">
            <Tag className="w-4 h-4 text-[#9fef00]" />
            {tags.map((t) => (
              <Link
                key={t.tag.id}
                href={`/articles?tag=${t.tag.slug}`}
                className="px-2.5 py-1 rounded-md border border-white/10 bg-white/[0.03] text-xs text-slate-300 hover:text-[#9fef00] hover:border-[#9fef00]/40"
              >
                #{t.tag.slug}
              </Link>
            ))}
          </div>
        )}

        {/* Author */}
        <section className="flex items-start gap-4 p-5 rounded-2xl border border-[#1f3352] bg-[#0f1a2b]">
          <span className="flex-shrink-0 w-11 h-11 rounded-full bg-[#9fef00]/10 border border-[#9fef00]/30 text-[#9fef00] flex items-center justify-center font-bold">
            {article.author.name.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0 space-y-1">
            <p className="text-xs uppercase tracking-wide text-slate-500">Written by</p>
            <p className="font-semibold text-white">{article.author.name}</p>
            {article.author.bio && <p className="text-sm text-slate-400 leading-relaxed">{article.author.bio}</p>}
            {article.author.profile && (article.author.profile.website || article.author.profile.github) && (
              <div className="flex items-center gap-3 pt-1 text-slate-400">
                {article.author.profile.website && (
                  <a href={article.author.profile.website} target="_blank" rel="noopener noreferrer" className="hover:text-[#9fef00]" title="Website">
                    <Globe className="w-4 h-4" />
                  </a>
                )}
                {article.author.profile.github && (
                  <a href={article.author.profile.github} target="_blank" rel="noopener noreferrer" className="hover:text-[#9fef00]" title="GitHub">
                    <GitBranch className="w-4 h-4" />
                  </a>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Phone / tablet: rails move below the article */}
        <div className="lg:hidden grid sm:grid-cols-2 gap-4">
          <ShareCard path={path} title={article.title} />
          <HelpfulCard id={`article:${article.slug}`} />
        </div>

        {related.length > 0 && (
          <section className="xl:hidden space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wide text-[#9fef00]">More in {article.category?.name}</h2>
            <div className="grid sm:grid-cols-3 gap-3">
              {related.map((r) => (
                <Link
                  key={r.id}
                  href={`/articles/${r.slug}`}
                  className="p-4 rounded-xl border border-[#1f3352] bg-[#0f1a2b] hover:border-[#9fef00]/45 transition-colors"
                >
                  <span className="block text-sm font-semibold text-white line-clamp-2">{r.title}</span>
                  <span className="block mt-1 text-xs text-slate-500">{r.readingTimeMinutes} min read</span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Comments */}
        <section className="pt-8 border-t border-[#1f3352] space-y-5">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-[#9fef00]" />
            Comments <span className="text-slate-500 font-normal">({article.comments.length})</span>
          </h2>

          {currentUser ? (
            <form action="/api/comments" method="POST" className="space-y-3">
              <input type="hidden" name="articleId" value={article.id} />
              <label htmlFor="comment-content" className="block text-sm text-slate-400">
                Comment as <span className="text-[#9fef00] font-semibold">{currentUser.name}</span>
              </label>
              <textarea
                id="comment-content"
                name="content"
                required
                rows={3}
                placeholder="Share technical feedback, verification notes or questions…"
                className="filter-field h-auto py-2.5"
              />
              <button type="submit" className="btn-primary">
                Post comment
              </button>
            </form>
          ) : (
            <div className="p-4 rounded-xl border border-[#1f3352] bg-[#0f1a2b] text-sm text-slate-300 flex flex-wrap items-center justify-between gap-3">
              <span>Sign in to join the discussion.</span>
              <Link href="/login" className="btn-ghost-dark">
                Sign in
              </Link>
            </div>
          )}

          <div className="space-y-3">
            {article.comments.length === 0 ? (
              <p className="text-sm text-slate-500">No comments yet. Be the first to review this research.</p>
            ) : (
              article.comments.map((comment) => (
                <div key={comment.id} className="p-4 rounded-xl border border-[#1f3352] bg-[#0f1a2b] space-y-1.5">
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="font-semibold text-[#9fef00]">{comment.author.name}</span>
                    <span className="text-slate-500">{formatDate(comment.createdAt)}</span>
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed">{comment.content}</p>
                </div>
              ))
            )}
          </div>
        </section>
      </article>
    </ReadingLayout>
  );
}

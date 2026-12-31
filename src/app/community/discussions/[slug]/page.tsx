import { notFound } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { parseMarkdown } from "@/lib/markdown/renderer";
import { MessageSquare, ArrowLeft, CheckCircle2, User, Lock } from "lucide-react";
import { BookmarkButton } from "@/components/articles/BookmarkButton";
import { computePoints, getRankFromPoints } from "@/lib/community/reputation";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const discussion = await db.discussion.findUnique({
    where: { slug },
    select: { title: true },
  });

  if (!discussion) return { title: "Discussion Not Found | CyberVault" };

  return { title: `${discussion.title} — Community` };
}

export default async function DiscussionDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const currentUser = await getCurrentUser();

  const authorCountSelect = {
    cveRecords: true,
    articles: true,
    writeups: true,
    knowledgeDocs: true,
    discussionReplies: true,
    discussions: true,
    comments: true,
  };

  const discussion = await db.discussion.findUnique({
    where: { slug },
    include: {
      author: {
        include: {
          _count: { select: authorCountSelect },
        },
      },
      replies: {
        include: {
          author: {
            include: {
              _count: { select: authorCountSelect },
            },
          },
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!discussion) notFound();

  const { html } = parseMarkdown(discussion.content);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Back button and actions */}
      <div className="flex items-center justify-between pb-4 border-b border-line">
        <Link
          href="/community"
          className="inline-flex items-center gap-2 text-xs text-slate-400 hover:text-brand transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Community Discussions
        </Link>
        <BookmarkButton slug={discussion.slug} title={discussion.title} />
      </div>

      {/* Main Discussion Post */}
      <article className="p-6 rounded-2xl border border-line bg-panel/90 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-mono">
            <span className="px-2 py-0.5 rounded bg-brand/15 border border-brand/40 text-brand uppercase font-bold">
              {discussion.category}
            </span>
            {discussion.isLocked && (
              <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/40 text-amber-400 font-mono text-[11px] uppercase font-bold flex items-center gap-1">
                <Lock className="w-3 h-3" /> LOCKED
              </span>
            )}
            <span className="text-slate-500">
              {new Date(discussion.createdAt).toLocaleDateString("en-US")}
            </span>
          </div>
        </div>

        <h1 className="text-4xl sm:text-5xl font-bold text-slate-100 leading-none">
          {discussion.title}
        </h1>

        <div className="flex items-center gap-3 pt-2 pb-4 border-t border-line">
          <div className="w-8 h-8 rounded-full bg-ground border border-line flex items-center justify-center font-mono font-bold text-brand text-xs">
            {discussion.author.name.charAt(0)}
          </div>
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <p className="text-xs font-bold text-slate-200">{discussion.author.name}</p>
              {(() => {
                const aStats = {
                  cves: discussion.author._count.cveRecords,
                  articles: discussion.author._count.articles,
                  writeups: discussion.author._count.writeups,
                  kbDocs: discussion.author._count.knowledgeDocs,
                  replies: discussion.author._count.discussionReplies,
                  discussions: discussion.author._count.discussions,
                  comments: discussion.author._count.comments,
                };
                const pts = computePoints(aStats);
                const r = getRankFromPoints(pts);
                return (
                  <span className={`inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[11px] font-mono font-bold border ${r.badgeClass}`}>
                    <span>{r.icon}</span>
                    <span>{r.title}</span>
                    <span className="opacity-70">({pts} pts)</span>
                  </span>
                );
              })()}
            </div>
            <p className="text-[11px] text-slate-500 ">{discussion.author.role}</p>
          </div>
        </div>

        <div
          className="article-prose pt-2 text-sm text-slate-300"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </article>

      {/* Replies List */}
      <section className="space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-brand" />
          Responses ({discussion.replies.length})
        </h2>

        {discussion.replies.map((reply) => {
          const rStats = {
            cves: reply.author._count.cveRecords,
            articles: reply.author._count.articles,
            writeups: reply.author._count.writeups,
            kbDocs: reply.author._count.knowledgeDocs,
            replies: reply.author._count.discussionReplies,
            discussions: reply.author._count.discussions,
            comments: reply.author._count.comments,
          };
          const pts = computePoints(rStats);
          const r = getRankFromPoints(pts);

          return (
            <div
              key={reply.id}
              className={`p-5 rounded-xl border space-y-2 ${
                reply.isAcceptedAnswer
                  ? "border-brand/50 bg-brand/5"
                  : "border-line bg-panel/70"
              }`}
            >
              <div className="flex items-center justify-between text-xs font-mono">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-200">{reply.author.name}</span>
                  <span className={`inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[11px] font-mono font-bold border ${r.badgeClass}`}>
                    <span>{r.icon}</span>
                    <span>{r.title}</span>
                  </span>
                  <span className="text-slate-500">
                    {new Date(reply.createdAt).toLocaleDateString("en-US")}
                  </span>
                </div>
                {reply.isAcceptedAnswer && (
                  <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-brand/20 border border-brand/50 text-brand flex items-center gap-1 font-bold">
                    <CheckCircle2 className="w-3 h-3" /> VERIFIED SOLUTION
                  </span>
                )}
              </div>

              <p className="text-xs text-slate-300 leading-relaxed font-sans">{reply.content}</p>
            </div>
          );
        })}
      </section>

      {/* Reply Form */}
      {discussion.isLocked ? (
        <div className="p-5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-xs font-mono text-amber-300 flex items-center gap-2.5">
          <Lock className="w-4 h-4 text-amber-400 flex-shrink-0" />
          <span>This discussion thread has been locked. New replies are disabled.</span>
        </div>
      ) : currentUser ? (
        <form
          action="/api/community/reply"
          method="POST"
          className="p-6 rounded-xl border border-line bg-panel/90 shadow-xl space-y-4"
        >
          <input type="hidden" name="discussionId" value={discussion.id} />
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
            Post a Reply
          </h3>
          <textarea
            name="content"
            required
            rows={4}
            placeholder="Share your technical insight, methodology, or response..."
            className="w-full px-4 py-3 rounded-lg bg-ground border border-line text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-brand font-mono"
          ></textarea>

          <button
            type="submit"
            className="px-5 py-2 rounded-lg bg-brand hover:bg-brand-hover text-ground font-bold text-xs transition-colors"
          >
            Submit Reply
          </button>
        </form>
      ) : (
        <div className="p-5 rounded-xl border border-line bg-panel/60 text-xs font-mono text-slate-400 flex items-center justify-between">
          <span>Sign in to reply to this discussion.</span>
          <Link href="/login" className="px-3 py-1.5 rounded bg-ground border border-line hover:border-brand text-brand transition-colors">
            Sign In
          </Link>
        </div>
      )}
    </div>
  );
}

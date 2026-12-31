import Link from "next/link";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { getLeaderboard } from "@/lib/community/reputation";
import { OperatorLeaderboardWidget } from "@/components/community/OperatorLeaderboardWidget";
import { CommunityGuidelinesWidget } from "@/components/community/CommunityGuidelinesWidget";
import {
  MessageSquare,
  Pin,
  CheckCircle2,
  User,
  Plus,
  ArrowRight,
  Trophy,
  Flame,
  Search,
} from "lucide-react";

export const metadata = {
  title: "Security Community & Operator Discussions | CyberVault",
  description:
    "Engage with cybersecurity operators, discuss lab methodologies, offensive techniques, and career strategies.",
};

export default async function CommunityPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category } = await searchParams;
  const currentUser = await getCurrentUser();

  const whereClause: any = {};
  if (category) {
    whereClause.category = category.toUpperCase();
  }

  const [discussions, counts, topOperators] = await Promise.all([
    db.discussion.findMany({
      where: whereClause,
      include: {
        author: true,
        _count: { select: { replies: true } },
      },
      orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
    }),
    db.discussion.groupBy({
      by: ["category"],
      _count: { id: true },
    }),
    getLeaderboard(5),
  ]);

  const categories = [
    { label: "All Topics", value: "" },
    { label: "General", value: "GENERAL" },
    { label: "Research", value: "RESEARCH" },
    { label: "Methodology", value: "METHODOLOGY" },
    { label: "Career & Certs", value: "CAREER" },
    { label: "Defensive Security", value: "DEFENSIVE" },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-line gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-brand mb-2">
            <MessageSquare className="w-4 h-4" />
            <span>OPERATOR COMMUNITY & TECHNICAL DISCUSSIONS</span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-100">
            Community discussions
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-2 max-w-2xl font-sans">
            Debate offensive techniques, share lab breakthroughs, collaborate on CVE disclosures, and level up with top-ranked security operators.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap self-start sm:self-auto">
          <Link
            href="/community/leaderboard"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-card hover:bg-line text-brand border border-brand/40 font-bold text-xs transition-colors"
          >
            <Trophy className="w-3.5 h-3.5" /> Leaderboard
          </Link>

          {currentUser ? (
            <Link
              href="/community/new"
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-brand hover:bg-brand-hover text-ground font-bold text-xs transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Start Discussion
            </Link>
          ) : (
            <Link
              href="/login"
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-ground hover:bg-card text-slate-200 border border-line font-bold text-xs transition-colors"
            >
              Sign In to Post
            </Link>
          )}
        </div>
      </div>

      {/* Main Grid: 2 columns on desktop (Discussions + Leaderboard/Rules sidebar) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Column */}
        <div className="lg:col-span-2 space-y-4">
          {/* Category filter tabs */}
          <div className="flex flex-wrap gap-2 text-xs font-mono pb-2">
            {categories.map((cat) => {
              const isSelected =
                (!category && cat.value === "") || category?.toUpperCase() === cat.value;
              return (
                <Link
                  key={cat.value}
                  href={cat.value === "" ? "/community" : `/community?category=${cat.value.toLowerCase()}`}
                  className={`px-3 py-1.5 rounded-lg border transition-colors ${
                    isSelected
                      ? "bg-brand/15 border-brand text-brand font-bold"
                      : "bg-panel border-line text-slate-400 hover:text-white hover:border-slate-500"
                  }`}
                >
                  {cat.label}
                </Link>
              );
            })}
          </div>

          {/* Discussions list */}
          <div className="space-y-3">
            {discussions.length === 0 ? (
              <div className="p-12 text-center rounded-xl border border-line bg-panel/60 font-mono text-xs text-slate-400 space-y-3">
                <MessageSquare className="w-8 h-8 text-slate-600 mx-auto" />
                <p>No discussions found in this category.</p>
                {currentUser && (
                  <Link
                    href="/community/new"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-brand text-ground font-bold text-xs "
                  >
                    <Plus className="w-3.5 h-3.5" /> Be the first to start a thread
                  </Link>
                )}
              </div>
            ) : (
              discussions.map((d) => (
                <article
                  key={d.id}
                  className={`p-4 sm:p-5 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg group ${
                    d.isPinned
                      ? "border-brand/60 bg-panel/95"
                      : "border-line bg-panel/80 hover:bg-card hover:border-brand/40"
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {d.isPinned && (
                        <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-brand/20 text-brand border border-brand/50 flex items-center gap-1 font-bold">
                          <Pin className="w-2.5 h-2.5" /> PINNED
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded text-[11px] font-mono uppercase bg-ground border border-line text-slate-300 font-bold">
                        {d.category}
                      </span>
                      <span className="text-[11px] font-mono text-slate-500">
                        {new Date(d.createdAt).toLocaleDateString("en-US")}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-slate-100 group-hover:text-brand transition-colors ">
                      <Link href={`/community/discussions/${d.slug}`}>{d.title}</Link>
                    </h3>

                    <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
                      <div className="w-4 h-4 rounded-full bg-ground border border-line flex items-center justify-center text-[11px] text-brand font-bold font-mono">
                        {d.author.name.charAt(0)}
                      </div>
                      <span>
                        By <strong className="text-slate-200">{d.author.name}</strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-xs font-mono text-slate-400 sm:text-right flex-shrink-0">
                    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-ground border border-line">
                      <MessageSquare className="w-3.5 h-3.5 text-brand" />
                      <span>{d._count.replies} replies</span>
                    </div>

                    <Link
                      href={`/community/discussions/${d.slug}`}
                      className="p-2 rounded bg-ground border border-line group-hover:border-brand text-slate-400 group-hover:text-brand transition-colors"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </article>
              ))
            )}
          </div>
        </div>

        {/* Sidebar Column: Leaderboard + Rules of Engagement */}
        <div className="space-y-6">
          <OperatorLeaderboardWidget topOperators={topOperators} />
          <CommunityGuidelinesWidget />
        </div>
      </div>
    </div>
  );
}

import { db } from "@/lib/db";

export const REPUTATION_WEIGHTS = {
  CVE_RECORD: 100,
  ARTICLE: 75,
  WRITEUP: 50,
  KNOWLEDGE_DOC: 40,
  DISCUSSION_REPLY: 15,
  DISCUSSION: 10,
  COMMENT: 5,
};

export interface RankTier {
  name: string;
  title: string;
  minPoints: number;
  color: string;
  badgeClass: string;
  glowClass: string;
  icon: string;
}

export const RANK_TIERS: RankTier[] = [
  {
    name: "OMNISCIENT",
    title: "Omniscient 0-Day",
    minPoints: 1000,
    color: "#ffb627",
    badgeClass: "bg-red-950/80 text-danger border-danger/50",
    glowClass: "",
    icon: "👑",
  },
  {
    name: "ELITE",
    title: "SecOps Elite",
    minPoints: 500,
    color: "#6fe3a1",
    badgeClass: "bg-card text-brand border-brand/50",
    glowClass: "",
    icon: "🛡️",
  },
  {
    name: "PRO",
    title: "Pro Hacker",
    minPoints: 250,
    color: "#4fd8d2",
    badgeClass: "bg-cyan-950/60 text-info border-info/50",
    glowClass: "",
    icon: "⚡",
  },
  {
    name: "OPERATOR",
    title: "Field Operator",
    minPoints: 100,
    color: "#ff9f6b",
    badgeClass: "bg-amber-950/60 text-warn border-warn/50",
    glowClass: "",
    icon: "🔧",
  },
  {
    name: "INITIATE",
    title: "Security Initiate",
    minPoints: 0,
    color: "#b5afdc",
    badgeClass: "bg-slate-900/80 text-slate-400 border-line",
    glowClass: "",
    icon: "🔰",
  },
];

export function getRankFromPoints(points: number): RankTier {
  for (const tier of RANK_TIERS) {
    if (points >= tier.minPoints) {
      return tier;
    }
  }
  return RANK_TIERS[RANK_TIERS.length - 1];
}

export interface OperatorStats {
  cves: number;
  articles: number;
  writeups: number;
  kbDocs: number;
  replies: number;
  discussions: number;
  comments: number;
}

export function computePoints(stats: OperatorStats): number {
  return (
    stats.cves * REPUTATION_WEIGHTS.CVE_RECORD +
    stats.articles * REPUTATION_WEIGHTS.ARTICLE +
    stats.writeups * REPUTATION_WEIGHTS.WRITEUP +
    stats.kbDocs * REPUTATION_WEIGHTS.KNOWLEDGE_DOC +
    stats.replies * REPUTATION_WEIGHTS.DISCUSSION_REPLY +
    stats.discussions * REPUTATION_WEIGHTS.DISCUSSION +
    stats.comments * REPUTATION_WEIGHTS.COMMENT
  );
}

export interface OperatorLeaderboardEntry {
  id: string;
  name: string;
  role: string;
  avatar: string | null;
  createdAt: Date;
  points: number;
  rank: RankTier;
  stats: OperatorStats;
  primaryBadge: string;
}

export async function getLeaderboard(limit = 20): Promise<OperatorLeaderboardEntry[]> {
  const users = await db.user.findMany({
    where: { status: "ACTIVE" },
    select: {
      id: true,
      name: true,
      role: true,
      avatar: true,
      createdAt: true,
      _count: {
        select: {
          cveRecords: true,
          articles: true,
          writeups: true,
          knowledgeDocs: true,
          discussionReplies: true,
          discussions: true,
          comments: true,
        },
      },
    },
  });

  const entries: OperatorLeaderboardEntry[] = users.map((u) => {
    const stats: OperatorStats = {
      cves: u._count.cveRecords,
      articles: u._count.articles,
      writeups: u._count.writeups,
      kbDocs: u._count.knowledgeDocs,
      replies: u._count.discussionReplies,
      discussions: u._count.discussions,
      comments: u._count.comments,
    };

    const points = computePoints(stats);
    const rank = getRankFromPoints(points);

    // Dynamic achievement badge based on primary contribution
    let primaryBadge = "Community Member";
    if (stats.cves > 0) primaryBadge = "CVE Researcher";
    else if (stats.writeups > 1) primaryBadge = "CTF Specialist";
    else if (stats.articles > 1) primaryBadge = "Lead Author";
    else if (stats.kbDocs > 0) primaryBadge = "Tactical Architect";
    else if (stats.replies > 2) primaryBadge = "Top Responder";

    return {
      id: u.id,
      name: u.name,
      role: u.role,
      avatar: u.avatar,
      createdAt: u.createdAt,
      points,
      rank,
      stats,
      primaryBadge,
    };
  });

  // Sort descending by points, then by replies/contributions
  entries.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    return b.stats.replies - a.stats.replies;
  });

  return entries.slice(0, limit);
}

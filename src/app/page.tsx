import Link from "next/link";
import Image from "next/image";
import { db } from "@/lib/db";
import {
  ShieldAlert,
  Terminal,
  BookOpen,
  ArrowRight,
  MessageSquare,
  Search,
  FileText,
  Flag,
  Users,
  CheckCircle2,
} from "lucide-react";
import { FeaturedIntelSection } from "@/components/home/FeaturedIntelSection";
import { LabKnowledgeSection } from "@/components/home/LabKnowledgeSection";

/** Resolve a query, falling back to an empty value if the database is unreachable. */
async function safe<T>(query: Promise<T>, fallback: T): Promise<T> {
  try {
    return await query;
  } catch (err) {
    console.error("Home page query failed:", err);
    return fallback;
  }
}

const pillars = [
  {
    icon: FileText,
    title: "Research & articles",
    body: "Long-form technical analysis, defensive architecture and original research.",
    href: "/articles",
  },
  {
    icon: Flag,
    title: "Lab write-ups",
    body: "Step-by-step HTB, TryHackMe and CTF walkthroughs with lessons learned.",
    href: "/writeups",
  },
  {
    icon: ShieldAlert,
    title: "CVE tracker",
    body: "Structured advisories with CVSS scoring, impact and detection logic.",
    href: "/vulnerabilities",
  },
  {
    icon: Terminal,
    title: "Cheatsheets",
    body: "Copy-ready command references for recon, exploitation and post-exploitation.",
    href: "/cheatsheets",
  },
];

export default async function HomePage() {
  const [
    featuredArticles,
    recentCVEs,
    recentWriteups,
    kbDocs,
    discussions,
    categories,
    articleCount,
    writeupCount,
    cveCount,
    memberCount,
  ] = await Promise.all([
    safe(
      db.article.findMany({
        where: { status: "PUBLISHED", visibility: { in: ["PUBLIC", "PRIVATE"] }, isFeatured: true },
        include: { author: true, category: true, tags: { include: { tag: true } } },
        take: 3,
        orderBy: { publishedAt: "desc" },
      }),
      []
    ),
    safe(
      db.cVERecord.findMany({
        where: { isPublished: true },
        take: 4,
        orderBy: { publishedAt: "desc" },
      }),
      []
    ),
    safe(
      db.writeUp.findMany({
        where: { status: "PUBLISHED" },
        take: 3,
        orderBy: { publishedAt: "desc" },
      }),
      []
    ),
    safe(
      db.knowledgeDocument.findMany({
        where: { visibility: "PUBLIC" },
        take: 4,
        orderBy: { updatedAt: "desc" },
      }),
      []
    ),
    safe(
      db.discussion.findMany({
        take: 3,
        include: { author: true, _count: { select: { replies: true } } },
        orderBy: { createdAt: "desc" },
      }),
      []
    ),
    safe(
      db.category.findMany({
        take: 8,
        include: { _count: { select: { articles: true } } },
      }),
      []
    ),
    safe(db.article.count({ where: { status: "PUBLISHED" } }), 0),
    safe(db.writeUp.count({ where: { status: "PUBLISHED" } }), 0),
    safe(db.cVERecord.count({ where: { isPublished: true } }), 0),
    safe(db.user.count(), 0),
  ]);

  const stats = [
    { label: "Articles", value: articleCount },
    { label: "Write-ups", value: writeupCount },
    { label: "CVEs tracked", value: cveCount },
    { label: "Members", value: memberCount },
  ];

  return (
    <div className="pb-20">
      {/* ---------- Hero ---------- */}
      <section className="relative overflow-hidden border-b border-[var(--surface-border)]">
        <div className="absolute inset-0 hero-grid-bg pointer-events-none" aria-hidden />
        <div
          className="absolute -top-40 left-1/2 -translate-x-1/2 w-[56rem] max-w-[140vw] h-[28rem] rounded-full bg-[radial-gradient(closest-side,var(--htb-green-glow),transparent)] opacity-60 pointer-events-none"
          aria-hidden
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-16 sm:pt-20 sm:pb-24 grid lg:grid-cols-[1.25fr_0.75fr] gap-12 items-center">
          <div className="space-y-7">
            <span className="section-eyebrow">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--htb-green)] animate-pulse" />
              Security research for professionals
            </span>

            <h1 className="text-[2.15rem] leading-[1.1] sm:text-5xl lg:text-[3.6rem] font-extrabold tracking-tight text-[var(--foreground-bright)]">
              Write-ups and research <br className="hidden sm:block" />
              <span className="hero-title-accent">built by practitioners.</span>
            </h1>

            <p className="text-base sm:text-lg leading-relaxed text-[var(--foreground)] max-w-2xl">
              In-depth CVE analysis, red-team methodology, Hack The Box and TryHackMe walkthroughs, and operational
              cheatsheets — peer-reviewed and written for the security community.
            </p>

            <form action="/search" method="GET" role="search" className="max-w-xl">
              <label htmlFor="hero-search" className="sr-only">
                Search the library
              </label>
              <div className="flex items-center gap-2 p-1.5 pl-4 rounded-full border border-[var(--surface-border)] bg-[var(--surface-card)] shadow-sm focus-within:border-[var(--htb-green)] transition-colors">
                <Search className="w-4 h-4 text-[var(--foreground-muted)] flex-shrink-0" />
                <input
                  id="hero-search"
                  name="q"
                  type="search"
                  placeholder="Search CVEs, machines, techniques…"
                  className="bare-input flex-1 min-w-0 bg-transparent py-2 text-sm sm:text-base text-[var(--foreground-bright)] placeholder:text-[var(--foreground-muted)] focus:outline-none"
                />
                <button type="submit" className="btn-primary">
                  <span className="hidden sm:inline">Search</span>
                  <ArrowRight className="w-4 h-4 sm:hidden" />
                </button>
              </div>
            </form>

            <div className="flex flex-wrap gap-3">
              <Link href="/writeups" className="btn-primary btn-lg">
                Browse write-ups <ArrowRight className="w-4 h-4" />
              </Link>
              <Link href="/cheatsheets" className="btn-secondary btn-lg">
                <Terminal className="w-4 h-4 text-[var(--htb-green)]" /> Cheatsheets
              </Link>
            </div>

            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-px rounded-2xl overflow-hidden border border-[var(--surface-border)] bg-[var(--surface-border)] max-w-2xl">
              {stats.map((s) => (
                <div key={s.label} className="bg-[var(--surface-card)] px-4 py-3.5">
                  <dt className="text-xs text-[var(--foreground-muted)]">{s.label}</dt>
                  <dd className="text-xl sm:text-2xl font-bold text-[var(--foreground-bright)] tabular-nums">
                    {s.value.toLocaleString()}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Emblem */}
          <div className="relative hidden md:flex justify-center lg:justify-end">
            <div className="relative w-72 h-72 lg:w-[22rem] lg:h-[22rem]">
              <div className="absolute inset-0 rounded-[2.5rem] rotate-6 border border-[var(--surface-border)] bg-[var(--surface)]" />
              <div className="absolute inset-0 rounded-[2.5rem] -rotate-3 border border-[var(--surface-border)] bg-[var(--surface-card)] shadow-2xl overflow-hidden">
                <Image src="/logo.png" alt="Index 389 emblem" fill sizes="352px" className="object-cover" priority />
              </div>
              <div className="absolute -bottom-5 -left-6 card px-4 py-3 shadow-xl flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-[var(--htb-green)]" />
                <div>
                  <p className="text-sm font-semibold text-[var(--foreground-bright)]">Peer-reviewed</p>
                  <p className="text-xs text-[var(--foreground-muted)]">Verified in lab environments</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="space-y-20 pt-14">
        {/* ---------- What you'll find ---------- */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {pillars.map(({ icon: Icon, title, body, href }) => (
              <Link key={href} href={href} className="card card-hover p-5 group block">
                <span className="nav-menu-icon mb-4">
                  <Icon className="w-4 h-4" />
                </span>
                <h3 className="text-base font-semibold text-[var(--foreground-bright)] flex items-center gap-1.5">
                  {title}
                  <ArrowRight className="w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                </h3>
                <p className="text-sm text-[var(--foreground-muted)] leading-relaxed mt-1.5">{body}</p>
              </Link>
            ))}
          </div>
        </section>

        {/* ---------- Categories ---------- */}
        {categories.length > 0 && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
            <div className="flex items-end justify-between gap-4">
              <div>
                <span className="section-eyebrow">Topics</span>
                <h2 className="text-2xl font-bold tracking-tight mt-1">Explore by category</h2>
              </div>
              <Link href="/articles" className="text-sm font-medium text-[var(--htb-green)] hover:underline whitespace-nowrap">
                All articles →
              </Link>
            </div>
            <div className="scroll-row -mx-4 px-4 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-3 lg:grid-cols-4 sm:gap-3">
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/categories/${cat.slug}`}
                  className="card card-hover px-4 py-3 flex items-center justify-between gap-4 min-w-[11rem]"
                >
                  <span className="text-sm font-medium text-[var(--foreground-bright)] truncate">{cat.name}</span>
                  <span className="text-xs tabular-nums px-2 py-0.5 rounded-full bg-[var(--surface-elevated)] text-[var(--foreground-muted)]">
                    {cat._count.articles}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* ---------- Featured research & CVEs ---------- */}
        {(featuredArticles.length > 0 || recentCVEs.length > 0) && (
          <FeaturedIntelSection featuredArticles={featuredArticles} recentCVEs={recentCVEs} />
        )}

        {/* ---------- Labs & knowledge ---------- */}
        {(recentWriteups.length > 0 || kbDocs.length > 0) && (
          <LabKnowledgeSection recentWriteups={recentWriteups} kbDocs={kbDocs} />
        )}

        {/* ---------- Community ---------- */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <div className="flex items-end justify-between gap-4">
            <div>
              <span className="section-eyebrow">
                <Users className="w-3.5 h-3.5" /> Community
              </span>
              <h2 className="text-2xl font-bold tracking-tight mt-1">Latest discussions</h2>
            </div>
            <Link href="/community" className="text-sm font-medium text-[var(--htb-green)] hover:underline whitespace-nowrap">
              Join the conversation →
            </Link>
          </div>

          {discussions.length === 0 ? (
            <div className="card p-8 text-center text-sm text-[var(--foreground-muted)]">
              No discussions yet.{" "}
              <Link href="/community/new" className="text-[var(--htb-green)] hover:underline">
                Start the first one
              </Link>
              .
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {discussions.map((d) => (
                <Link key={d.id} href={`/community/discussions/${d.slug}`} className="card card-hover p-5 block space-y-3">
                  <span className="inline-block text-[11px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full bg-[var(--surface-elevated)] text-[var(--htb-green)]">
                    {d.category}
                  </span>
                  <h3 className="text-base font-semibold text-[var(--foreground-bright)] line-clamp-2 leading-snug">
                    {d.title}
                  </h3>
                  <div className="flex items-center justify-between text-xs text-[var(--foreground-muted)]">
                    <span className="truncate">By {d.author.name}</span>
                    <span className="inline-flex items-center gap-1 flex-shrink-0">
                      <MessageSquare className="w-3.5 h-3.5" /> {d._count.replies}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* ---------- Newsletter ---------- */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6 sm:p-10">
            <div
              className="absolute -right-24 -top-24 w-72 h-72 rounded-full bg-[radial-gradient(closest-side,var(--htb-green-glow),transparent)] pointer-events-none"
              aria-hidden
            />
            <div className="relative grid lg:grid-cols-2 gap-6 items-center">
              <div className="space-y-2">
                <span className="section-eyebrow">
                  <BookOpen className="w-3.5 h-3.5" /> Newsletter
                </span>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Get new research in your inbox</h2>
                <p className="text-sm sm:text-base text-[var(--foreground)] leading-relaxed max-w-lg">
                  Zero-day breakdowns, verified exploit analysis and defensive guides. No spam, one-click unsubscribe.
                </p>
              </div>
              <form action="/api/newsletter/subscribe" method="POST" className="flex flex-col sm:flex-row gap-2 w-full lg:justify-end">
                <label htmlFor="newsletter-email" className="sr-only">
                  Email address
                </label>
                <input
                  id="newsletter-email"
                  type="email"
                  name="email"
                  required
                  autoComplete="email"
                  placeholder="you@company.com"
                  className="h-12 px-5 rounded-full bg-[var(--surface)] border border-[var(--surface-border)] text-sm text-[var(--foreground-bright)] placeholder:text-[var(--foreground-muted)] focus:outline-none focus:border-[var(--htb-green)] w-full sm:w-80"
                />
                <button type="submit" className="btn-primary btn-lg justify-center h-12">
                  Subscribe
                </button>
              </form>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

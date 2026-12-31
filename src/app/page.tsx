import Image from "next/image";
import Link from "next/link";
import { MessageSquare, Search } from "lucide-react";
import { db } from "@/lib/db";
import { coverFor } from "@/lib/covers";
import { Badge, LockedBadge, humanize } from "@/components/listing/ListingUI";
import { formatDate } from "@/components/reading/ReadingLayout";
import { MachineSelect, type Machine } from "@/components/home/MachineSelect";

/** Resolve a query, falling back to an empty value if the database is unreachable. */
async function safe<T>(query: Promise<T>, fallback: T): Promise<T> {
  try {
    return await query;
  } catch (err) {
    console.error("Home page query failed:", err);
    return fallback;
  }
}

export default async function HomePage() {
  const writeups = await safe(
    db.writeUp.findMany({ where: { status: "PUBLISHED" }, take: 6, orderBy: { publishedAt: "desc" } }),
    []
  );
  // A write-up is private when the article with the same slug is private.
  const lockedArticles = await safe(
    db.article.findMany({
      where: { slug: { in: writeups.map((w) => w.slug) }, visibility: "PRIVATE" },
      select: { slug: true },
    }),
    []
  );
  const locked = new Set(lockedArticles.map((a) => a.slug));
  const machines: Machine[] = writeups.flatMap((w) => {
    const cover = coverFor(w.slug, w.coverImage);
    return cover
      ? [{ slug: w.slug, name: w.machineName || w.title, title: w.title, overview: w.overview, difficulty: w.difficulty, platform: w.platform, os: w.os, cover, locked: locked.has(w.slug) }]
      : [];
  });

  const [articles, cves, kbDocs, discussions, categories, writeupCount] = await Promise.all([
    safe(
      // Most write-ups also exist as articles; skip the ones already on the stage above.
      db.article.findMany({
        where: {
          status: "PUBLISHED",
          visibility: { in: ["PUBLIC", "PRIVATE"] },
          slug: { notIn: machines.map((m) => m.slug) },
        },
        include: { author: true, category: true },
        take: 4,
        orderBy: [{ isFeatured: "desc" }, { publishedAt: "desc" }],
      }),
      []
    ),
    safe(db.cVERecord.findMany({ where: { isPublished: true }, take: 4, orderBy: { publishedAt: "desc" } }), []),
    safe(db.knowledgeDocument.findMany({ where: { visibility: "PUBLIC" }, take: 8, orderBy: { updatedAt: "desc" } }), []),
    safe(
      db.discussion.findMany({
        take: 3,
        include: { author: true, _count: { select: { replies: true } } },
        orderBy: { createdAt: "desc" },
      }),
      []
    ),
    safe(db.category.findMany({ take: 10, include: { _count: { select: { articles: true } } } }), []),
    safe(db.writeUp.count({ where: { status: "PUBLISHED" } }), 0),
  ]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 lg:pt-14 pb-20 space-y-20 lg:space-y-28">
      {/* ---------- Intro and machine select ---------- */}
      <section>
        <div className="grid lg:grid-cols-[minmax(0,1fr)_26rem] gap-6 lg:gap-12 lg:items-end mb-8 lg:mb-10">
          <h1 className="hero-title">Lab machines, broken into step by step</h1>
          <div>
            <p className="leading-relaxed">
              Hack The Box and TryHackMe walkthroughs, CVE analysis and copy-ready cheatsheets for people learning
              offensive security.
            </p>
            <form action="/search" method="GET" role="search" className="pixel mt-4 flex items-stretch bg-card">
              <label htmlFor="hero-search" className="sr-only">
                Search the library
              </label>
              <Search className="w-4 h-4 ml-4 self-center text-slate-400 flex-shrink-0" aria-hidden />
              <input
                id="hero-search"
                name="q"
                type="search"
                placeholder="Search machines, CVEs, tools"
                className="bare-input flex-1 min-w-0 bg-transparent px-3 h-12 text-base text-white placeholder:text-slate-400"
              />
              <button type="submit" className="btn-primary !h-auto !rounded-none !px-5">
                Search
              </button>
            </form>
          </div>
        </div>

        {machines.length > 0 && <MachineSelect machines={machines} />}
        <Link href="/writeups" className="more-link mt-5">
          See all {writeupCount} write-ups
        </Link>
      </section>

      {/* ---------- Articles beside the CVE tracker ---------- */}
      <div className="grid lg:grid-cols-[minmax(0,1fr)_21rem] gap-x-12 gap-y-16">
        {articles.length > 0 && (
          <section>
            <h2 className="section-title mb-6">More to read</h2>
            <ul className="space-y-3">
              {articles.map((a) => {
                const cover = coverFor(a.slug, a.coverImage);
                return (
                  <li key={a.id} className="tile pixel group relative flex flex-col sm:flex-row sm:items-center gap-x-6">
                    {cover && (
                      <Image src={cover} alt="" width={1376} height={768} unoptimized className="w-full sm:w-64 sm:self-stretch object-cover flex-shrink-0" />
                    )}
                    <div className={`p-5 min-w-0 ${cover ? "sm:pl-0" : ""}`}>
                      <h3 className="text-lg leading-snug group-hover:text-brand">
                        <Link href={`/articles/${a.slug}`} className="after:absolute after:inset-0">
                          {a.title}
                        </Link>
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed line-clamp-2">{a.summary}</p>
                      <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-400">
                        {a.visibility === "PRIVATE" && <LockedBadge />}
                        <span>{a.author.name}</span>
                        <span>{a.readingTimeMinutes} min read</span>
                        {a.publishedAt && <span>{formatDate(a.publishedAt)}</span>}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
            <Link href="/articles" className="more-link mt-4">
              See all articles
            </Link>
          </section>
        )}

        <div className="space-y-14">
          {cves.length > 0 && (
            <section>
              <h2 className="section-title mb-6">CVE tracker</h2>
              <ul className="space-y-6">
                {cves.map((c) => (
                  <li key={c.id} className="group relative grid grid-cols-[4.25rem_minmax(0,1fr)] gap-4">
                    <span
                      className={`pixel h-17 grid place-items-center font-display text-2xl text-ground ${
                        c.cvssScore >= 9 ? "bg-danger" : c.cvssScore >= 7 ? "bg-warn" : "bg-info"
                      }`}
                      title="CVSS score"
                    >
                      {c.cvssScore.toFixed(1)}
                    </span>
                    <span>
                      <span className="block text-sm text-slate-400">{c.cveId}</span>
                      <Link href={`/vulnerabilities/${c.cveId}`} className="font-semibold leading-snug text-white group-hover:text-brand after:absolute after:inset-0">
                        {c.title}
                      </Link>
                    </span>
                  </li>
                ))}
              </ul>
              <Link href="/vulnerabilities" className="more-link mt-4">
                See all CVEs
              </Link>
            </section>
          )}

          {categories.length > 0 && (
            <section>
              <h2 className="section-title mb-5">Topics</h2>
              <ul className="flex flex-wrap gap-2">
                {categories.map((cat) => (
                  <li key={cat.id}>
                    <Link href={`/categories/${cat.slug}`} className="tile pixel flex items-center gap-2 px-4 min-h-11 text-sm font-medium text-white hover:text-brand">
                      {cat.name}
                      <span className="text-slate-400 tabular-nums">{cat._count.articles}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>

      {/* ---------- Cheatsheets ---------- */}
      {kbDocs.length > 0 && (
        <section className="pixel bg-panel p-6 sm:p-10">
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3 mb-7">
            <div>
              <h2 className="section-title">Cheatsheets</h2>
              <p className="mt-2">Commands you can copy while you work.</p>
            </div>
            <Link href="/cheatsheets" className="more-link">
              Open the full command list
            </Link>
          </div>
          <ul className="grid sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-5">
            {kbDocs.map((d) => (
              <li key={d.id}>
                <Link href={`/knowledge/${d.slug}`} className="group block">
                  <span className="block font-semibold leading-snug text-white group-hover:text-brand">
                    {d.title.replace(/\s*\(Pentest Cheatsheet\)$/i, "")}
                  </span>
                  <span className="block mt-1 text-sm text-info">{d.folder}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ---------- Community and newsletter ---------- */}
      <div className="grid lg:grid-cols-2 gap-x-12 gap-y-16 items-start">
        <section>
          <h2 className="section-title mb-6">Latest discussions</h2>
          {discussions.length === 0 ? (
            <p>
              No discussions yet.{" "}
              <Link href="/community/new" className="text-brand underline underline-offset-4">
                Start the first one
              </Link>
            </p>
          ) : (
            <ul className="space-y-3">
              {discussions.map((d) => (
                <li key={d.id} className="tile pixel group relative p-5 flex items-start justify-between gap-5">
                  <div className="min-w-0">
                    <h3 className="text-base leading-snug group-hover:text-brand mb-3">
                      <Link href={`/community/discussions/${d.slug}`} className="after:absolute after:inset-0">
                        {d.title}
                      </Link>
                    </h3>
                    <span className="flex flex-wrap items-center gap-3 text-sm text-slate-400">
                      <Badge>{humanize(d.category)}</Badge> {d.author.name}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-sm text-slate-400 flex-shrink-0" title="Replies">
                    <MessageSquare className="w-4 h-4" aria-hidden /> {d._count.replies}
                    <span className="sr-only">replies</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
          <Link href="/community" className="more-link mt-4">
            Join the conversation
          </Link>
        </section>

        <section className="pixel on-brand bg-brand p-6 sm:p-10">
          <h2 className="section-title">Get new write-ups by email</h2>
          <p className="mt-3 max-w-lg leading-relaxed">
            Exploit breakdowns and defensive guides when they are published. Unsubscribe with one click.
          </p>
          <form action="/api/newsletter/subscribe" method="POST" className="mt-6 flex flex-col sm:flex-row gap-2">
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
              className="h-12 px-4 bg-white text-base text-ground placeholder:text-slate-600 w-full rounded-md"
            />
            <button type="submit" className="h-12 px-6 bg-ground text-white font-semibold hover:bg-card transition-colors flex-shrink-0 rounded-md">
              Subscribe
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}

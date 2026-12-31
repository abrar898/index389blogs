import { redirect } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { getUserSubscriptionDetails } from "@/lib/subscription";
import { User, Shield, BookOpen, Flag, FileText, Globe, GitBranch, LogOut, ArrowRight, CreditCard, Sparkles, Zap } from "lucide-react";

export const metadata = {
  title: "Operator Profile & Dashboard — CyberVault",
};

export default async function ProfilePage() {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    redirect("/login?redirectTo=/profile");
  }

  const subDetails = await getUserSubscriptionDetails(currentUser.id);

  const user = await db.user.findUnique({
    where: { id: currentUser.id },
    include: {
      profile: true,
      articles: {
        orderBy: { updatedAt: "desc" },
        take: 5,
      },
      writeups: {
        take: 5,
        orderBy: { updatedAt: "desc" },
      },
      knowledgeDocs: {
        take: 5,
        orderBy: { updatedAt: "desc" },
      },
    },
  });

  if (!user) redirect("/login");

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      {/* Profile Header */}
      <div className="p-8 rounded-2xl border border-line bg-panel/90 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <div className="w-16 h-16 rounded-2xl bg-ground border border-line flex items-center justify-center font-mono font-bold text-2xl text-brand">
            {user.name.charAt(0)}
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-4xl font-bold text-slate-100">{user.name}</h1>
              <span className="px-2 py-0.5 whitespace-nowrap rounded text-[11px] font-mono bg-brand/15 border border-brand/40 text-brand uppercase font-bold">
                {user.role}
              </span>
            </div>
            <p className="text-xs text-slate-400 ">{user.email}</p>
            {user.bio && <p className="text-xs text-slate-300 max-w-xl font-sans">{user.bio}</p>}
          </div>
        </div>

        <div className="flex items-center gap-3">
          {["ADMIN", "EDITOR", "AUTHOR"].includes(user.role) && (
            <Link
              href="/dashboard/articles/new"
              className="px-4 py-2 rounded-lg bg-brand hover:bg-brand-hover text-ground text-xs font-bold transition-colors"
            >
              Write Article
            </Link>
          )}
          {user.role === "ADMIN" && (
            <Link
              href="/admin"
              className="px-4 py-2 rounded-lg bg-ground hover:bg-line border border-line text-slate-200 text-xs font-semibold transition-colors"
            >
              Admin Console
            </Link>
          )}
        </div>
      </div>

      {/* Pro Operator Subscription Status Banner */}
      <div className="p-6 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] shadow-lg">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold text-[var(--foreground-bright)] uppercase tracking-wider flex items-center gap-1.5">
                <CreditCard className="w-4 h-4 text-brand" />
                <span>Subscription & Pro Access</span>
              </span>
              {subDetails.isSubscribed ? (
                <span className="px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-brand/15 text-brand border border-brand uppercase">
                  ⚡ ACTIVE PRO OPERATOR
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-[var(--surface-elevated)] text-[var(--foreground-muted)] border border-[var(--surface-border)] uppercase">
                  FREE TIER
                </span>
              )}
            </div>
            <p className="text-xs text-[var(--foreground-muted)] font-sans">
              {subDetails.isSubscribed
                ? `Active ${subDetails.plan === "YEARLY" ? "Yearly" : "Monthly"} Pass via ${subDetails.cardBrand || "Mastercard"} (•••• ${subDetails.cardLast4 || "Card"}). You have unrestricted access to all private writeups.`
                : "You currently have a Free account. Upgrade to Pro ($2/month) to unlock all restricted lab walkthroughs and zero-day research."}
            </p>
            {subDetails.isSubscribed && subDetails.expiresAt && (
              <div className="text-[11px] font-mono text-[var(--foreground-muted)] pt-1">
                Expires: <strong className="text-[var(--foreground-bright)]">{subDetails.expiresAt.toLocaleDateString("en-US")}</strong> ({subDetails.daysRemaining} days remaining)
              </div>
            )}
          </div>

          <div>
            {subDetails.isSubscribed ? (
              <Link
                href="/writeups"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-brand text-ground text-xs font-bold uppercase tracking-wider hover:brightness-110 transition-all shadow-md"
              >
                <span>Read Private Writeups &rarr;</span>
              </Link>
            ) : (
              <Link
                href="/subscribe"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-brand to-brand-hover text-ground text-xs font-bold uppercase tracking-wider hover:brightness-110 transition-all whitespace-nowrap"
              >
                <Zap className="w-3.5 h-3.5 fill-current" />
                <span>Unlock Pro — $2/month</span>
              </Link>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Authored Articles */}
        <div className="p-6 rounded-xl border border-line bg-panel/70 space-y-4 shadow-lg">
          <div className="flex items-center justify-between border-b border-line pb-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
              <FileText className="w-4 h-4 text-brand" /> Articles ({user.articles.length})
            </h2>
            <Link href="/dashboard/articles" className="text-[11px] text-brand hover:underline">
              Manage &rarr;
            </Link>
          </div>
          <div className="space-y-2">
            {user.articles.length === 0 ? (
              <p className="text-xs text-slate-500 ">No articles authored yet.</p>
            ) : (
              user.articles.map((a) => (
                <div key={a.id} className="space-y-1">
                  <Link href={`/articles/${a.slug}`} className="text-xs font-semibold text-slate-200 hover:text-brand transition-colors line-clamp-1">
                    {a.title}
                  </Link>
                  <span className="text-[11px] font-mono text-slate-400 block">
                    Status: {a.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Private & Knowledge Notes */}
        <div className="p-6 rounded-xl border border-line bg-panel/70 space-y-4 shadow-lg">
          <div className="flex items-center justify-between border-b border-line pb-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-info" /> Knowledge Notes ({user.knowledgeDocs.length})
            </h2>
            <Link href="/knowledge" className="text-[11px] text-brand hover:underline">
              All Notes &rarr;
            </Link>
          </div>
          <div className="space-y-2">
            {user.knowledgeDocs.length === 0 ? (
              <p className="text-xs text-slate-500 ">No notes recorded yet.</p>
            ) : (
              user.knowledgeDocs.map((doc) => (
                <div key={doc.id} className="space-y-1">
                  <Link href={`/knowledge/${doc.slug}`} className="text-xs font-semibold text-slate-200 hover:text-brand transition-colors line-clamp-1">
                    {doc.title}
                  </Link>
                  <span className="text-[11px] font-mono text-slate-400 block">
                    {doc.visibility} • {doc.folder}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Authored Write-ups */}
        <div className="p-6 rounded-xl border border-line bg-panel/70 space-y-4 shadow-lg">
          <div className="flex items-center justify-between border-b border-line pb-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
              <Flag className="w-4 h-4 text-brand" /> Lab Write-ups ({user.writeups.length})
            </h2>
            <Link href="/writeups" className="text-[11px] text-brand hover:underline">
              Browse &rarr;
            </Link>
          </div>
          <div className="space-y-2">
            {user.writeups.length === 0 ? (
              <p className="text-xs text-slate-500 ">No lab write-ups created yet.</p>
            ) : (
              user.writeups.map((w) => (
                <div key={w.id} className="space-y-1">
                  <Link href={`/writeups/${w.slug}`} className="text-xs font-semibold text-slate-200 hover:text-brand transition-colors line-clamp-1">
                    {w.title}
                  </Link>
                  <span className="text-[11px] font-mono text-slate-400 block">
                    {w.platform} • {w.difficulty}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

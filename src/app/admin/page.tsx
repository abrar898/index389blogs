import { redirect } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { isAdmin } from "@/lib/permissions/rbac";
import {
  Shield,
  Users,
  FileText,
  ShieldAlert,
  Flag,
  BookOpen,
  Activity,
  ArrowRight,
  MessageSquare,
  Lock,
  CreditCard,
  Wallet,
  Smartphone,
} from "lucide-react";
import { AdminTelemetrySection } from "@/components/admin/AdminTelemetrySection";
import { approvePayment, rejectPayment } from "@/lib/payments";

export const metadata = {
  title: "Admin Console & Platform Intelligence — CyberVault",
};

export default async function AdminDashboardPage() {
  const currentUser = await getCurrentUser();

  if (!currentUser || !isAdmin(currentUser)) {
    redirect("/login?redirectTo=/admin");
  }

  // Fetch real statistics from database
  const [
    userCount,
    articleCount,
    cveCount,
    writeupCount,
    kbCount,
    commentCount,
    auditLogs,
    recentUsers,
  ] = await Promise.all([
    db.user.count(),
    db.article.count(),
    db.cVERecord.count(),
    db.writeUp.count(),
    db.knowledgeDocument.count(),
    db.comment.count(),
    db.auditLog.findMany({
      take: 8,
      include: { user: true },
      orderBy: { createdAt: "desc" },
    }),
    db.user.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      select: { id: true, name: true, email: true, role: true, status: true, createdAt: true },
    }),
  ]);

  let recentPayments: any[] = [];
  try {
    const [pending, recent] = await Promise.all([
      (db as any).subscriptionPayment.findMany({
        where: { status: "PENDING" },
        orderBy: { createdAt: "asc" },
        include: { user: true },
      }),
      (db as any).subscriptionPayment.findMany({
        where: { status: { not: "PENDING" } },
        take: 6,
        orderBy: { createdAt: "desc" },
        include: { user: true },
      }),
    ]);
    recentPayments = [...pending, ...recent];
  } catch (e) {
    console.warn("Could not query subscription payments:", e);
  }

  const stats = [
    { label: "Total Operators", value: userCount, icon: Users, color: "text-brand", href: "/admin/users" },
    { label: "Articles & Papers", value: articleCount, icon: FileText, color: "text-info", href: "/dashboard/articles" },
    { label: "CVE Advisories", value: cveCount, icon: ShieldAlert, color: "text-danger", href: "/vulnerabilities" },
    { label: "Lab Write-ups", value: writeupCount, icon: Flag, color: "text-warn", href: "/writeups" },
    { label: "Knowledge Docs", value: kbCount, icon: BookOpen, color: "text-brand", href: "/knowledge" },
    { label: "Comments & Reviews", value: commentCount, icon: MessageSquare, color: "text-info", href: "/admin/comments" },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Admin Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-line gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-brand mb-1">
            <Shield className="w-4 h-4" />
            <span>PRIMARY MANAGEMENT NODE</span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-100">
            Admin console
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Real-time database statistics, access control audits, and publication orchestration.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/admin/users"
            className="px-3.5 py-2 rounded-lg bg-panel border border-line hover:border-brand text-xs text-slate-200 font-semibold transition-colors"
          >
            Manage Roles & Users
          </Link>
          <Link
            href="/dashboard/articles/new"
            className="px-3.5 py-2 rounded-lg bg-brand hover:bg-brand-hover text-ground text-xs font-bold transition-colors"
          >
            New Publication
          </Link>
        </div>
      </div>

      {/* Real Statistics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Link
              key={s.label}
              href={s.href}
              className="p-5 rounded-xl border border-line bg-panel/90 hover:border-brand/60 transition-all space-y-2 block shadow-lg group"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono text-slate-400 uppercase tracking-wider block">
                  {s.label}
                </span>
                <Icon className={`w-4 h-4 ${s.color} transition-transform group-hover:scale-110`} />
              </div>
              <p className="text-2xl font-extrabold text-slate-100">{s.value}</p>
            </Link>
          );
        })}
      </div>

      {/* Recent SadaPay & Pro Operator Payments */}
      <div className="p-6 rounded-2xl border border-line bg-panel/90 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-line gap-2">
          <div className="flex items-center gap-2">
            <Wallet className="w-5 h-5 text-emerald-400" />
            <h2 className="text-base font-bold text-slate-100 uppercase tracking-wide">
              Incoming SadaPay & Pro Payments
            </h2>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
            <span>Confirm each payment against your SadaPay app before approving.</span>
          </div>
        </div>

        {recentPayments.length === 0 ? (
          <div className="p-6 text-center rounded-xl bg-ground/60 border border-line font-mono text-xs text-slate-500">
            No subscription payments recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs">
              <thead>
                <tr className="border-b border-line text-slate-400">
                  <th className="py-2.5 px-3">Operator</th>
                  <th className="py-2.5 px-3">Method</th>
                  <th className="py-2.5 px-3">Transaction ID (TRX)</th>
                  <th className="py-2.5 px-3">Sender Details</th>
                  <th className="py-2.5 px-3">Amount & Plan</th>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/50 text-slate-200">
                {recentPayments.map((p) => (
                  <tr key={p.id} className="hover:bg-card/60 transition-colors">
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-slate-100">{p.user?.name || "Subscriber"}</div>
                      <div className="text-[11px] text-slate-400">{p.user?.email}</div>
                    </td>
                    <td className="py-2.5 px-3">
                      {p.paymentMethod === "SADAPAY_DIRECT" || p.paymentMethod === "SADAPAY_LINK" ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-danger-soft/20 text-danger-soft border border-danger-soft/40">
                          <Smartphone className="w-3 h-3" /> SadaPay
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                          <CreditCard className="w-3 h-3" /> Mastercard
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-mono font-bold text-emerald-400">
                      {p.transactionId}
                    </td>
                    <td className="py-2.5 px-3 text-[11px] text-slate-300">
                      {p.senderName || (p.cardLast4 ? `Card •••• ${p.cardLast4}` : "—")}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-bold text-slate-100">
                        {p.currency === "PKR" ? `Rs. ${p.amount.toLocaleString()} PKR` : `$${p.amount.toFixed(2)} USD`}
                      </div>
                      <div className="text-[11px] text-slate-400 uppercase">{p.plan}</div>
                    </td>
                    <td className="py-2.5 px-3 text-[11px] text-slate-400">
                      {new Date(p.createdAt).toLocaleDateString("en-US")}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      {p.status === "PENDING" ? (
                        <div className="inline-flex gap-1.5">
                          <form action={approvePayment}>
                            <input type="hidden" name="id" value={p.id} />
                            <button className="px-2.5 py-1 rounded text-[11px] font-bold bg-brand text-ground hover:brightness-110">Approve</button>
                          </form>
                          <form action={rejectPayment}>
                            <input type="hidden" name="id" value={p.id} />
                            <button className="px-2.5 py-1 rounded text-[11px] font-bold border border-rose-500/50 text-rose-300 hover:bg-rose-500/10">Reject</button>
                          </form>
                        </div>
                      ) : (
                        <span className={`px-2 py-0.5 rounded text-[11px] font-bold border uppercase ${p.status === "COMPLETED" ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40" : "bg-rose-500/15 text-rose-300 border-rose-500/40"}`}>
                          {p.status}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Combined Platform Telemetry & Registered Operators */}
      <AdminTelemetrySection
        auditLogs={auditLogs}
        recentUsers={recentUsers}
      />
    </div>
  );
}

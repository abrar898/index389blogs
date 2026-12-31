import { redirect } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { isAdmin } from "@/lib/permissions/rbac";
import { Users, ArrowLeft, Shield, Check, AlertCircle } from "lucide-react";

export const metadata = {
  title: "Operator Role Management — CyberVault",
};

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ success?: string }>;
}) {
  const { success } = await searchParams;
  const currentUser = await getCurrentUser();

  if (!currentUser || !isAdmin(currentUser)) {
    redirect("/login?redirectTo=/admin/users");
  }

  const users = await db.user.findMany({
    include: {
      _count: { select: { articles: true, writeups: true, knowledgeDocs: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Back button */}
      <Link
        href="/admin"
        className="inline-flex items-center gap-2 text-xs text-slate-400 hover:text-brand transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Admin Overview
      </Link>

      {/* Header */}
      <div className="pb-4 border-b border-line">
        <h1 className="text-4xl font-bold text-slate-100 flex items-center gap-2">
          <Users className="w-6 h-6 text-brand" />
          Users and roles
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Promote or restrict operators between ADMIN, EDITOR, AUTHOR, READER, and MODERATOR tiers.
        </p>
      </div>

      {success && (
        <div className="p-3 rounded-lg bg-brand/15 border border-brand/40 text-brand text-xs font-mono flex items-center gap-2">
          <Check className="w-4 h-4 text-fix" />
          <span>Operator permissions updated successfully and logged in security audit trail.</span>
        </div>
      )}

      {/* Users table */}
      <div className="rounded-xl border border-line bg-panel/90 shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-ground border-b border-line text-slate-400 uppercase">
              <tr>
                <th className="p-4">Operator</th>
                <th className="p-4">Current Role</th>
                <th className="p-4">Status</th>
                <th className="p-4">Authored Content</th>
                <th className="p-4">Change Role & Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-card transition-colors">
                  <td className="p-4">
                    <p className="font-bold text-slate-100">{u.name}</p>
                    <span className="text-[11px] text-slate-400">{u.email}</span>
                  </td>

                  <td className="p-4">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                        u.role === "ADMIN"
                          ? "bg-danger/15 border border-danger/40 text-danger"
                          : u.role === "EDITOR"
                          ? "bg-purple-950/60 border border-purple-700/60 text-purple-300"
                          : u.role === "AUTHOR"
                          ? "bg-info/15 border border-info/40 text-info"
                          : "bg-ground border border-line text-slate-300"
                      }`}
                    >
                      {u.role}
                    </span>
                  </td>

                  <td className="p-4">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                        u.status === "ACTIVE"
                          ? "bg-fix/15 text-fix border border-fix/40"
                          : "bg-danger/15 text-danger border border-danger/40"
                      }`}
                    >
                      {u.status}
                    </span>
                  </td>

                  <td className="p-4 text-slate-400">
                    {u._count.articles} articles • {u._count.writeups} labs • {u._count.knowledgeDocs} notes
                  </td>

                  <td className="p-4">
                    <form
                      action={`/api/admin/users/${u.id}/role`}
                      method="POST"
                      className="flex items-center gap-2"
                    >
                      <select
                        name="role"
                        defaultValue={u.role}
                        className="px-2 py-1 rounded bg-ground border border-line text-slate-200 text-xs focus:outline-none focus:border-brand"
                      >
                        <option value="READER">READER</option>
                        <option value="AUTHOR">AUTHOR</option>
                        <option value="EDITOR">EDITOR</option>
                        <option value="MODERATOR">MODERATOR</option>
                        <option value="ADMIN">ADMIN</option>
                      </select>

                      <select
                        name="status"
                        defaultValue={u.status}
                        className="px-2 py-1 rounded bg-ground border border-line text-slate-200 text-xs focus:outline-none focus:border-brand"
                      >
                        <option value="ACTIVE">ACTIVE</option>
                        <option value="SUSPENDED">SUSPENDED</option>
                      </select>

                      <button
                        type="submit"
                        className="px-2.5 py-1 rounded bg-line hover:bg-brand hover:text-ground text-slate-200 text-xs font-semibold transition-colors"
                      >
                        Apply
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

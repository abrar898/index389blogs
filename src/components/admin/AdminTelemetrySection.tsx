"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Activity,
  Users,
  Shield,
  Layers,
  ArrowRight,
  Clock,
  Terminal,
  UserCheck,
} from "lucide-react";

export interface AuditLogItem {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  createdAt: Date | string;
  user: { name: string } | null;
}

export interface RecentUserItem {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  createdAt: Date | string;
}

interface AdminTelemetrySectionProps {
  auditLogs: AuditLogItem[];
  recentUsers: RecentUserItem[];
}

type TabType = "ALL" | "AUDIT" | "USERS";

export function AdminTelemetrySection({
  auditLogs,
  recentUsers,
}: AdminTelemetrySectionProps) {
  const [activeTab, setActiveTab] = useState<TabType>("ALL");

  const totalCount = auditLogs.length + recentUsers.length;

  const getActionColor = (action: string) => {
    if (action.includes("DELETE") || action.includes("SUSPEND")) {
      return "text-danger bg-red-950/70 border-danger/40";
    }
    if (action.includes("LOGIN") || action.includes("SUCCESS")) {
      return "text-brand bg-emerald-950/70 border-brand/40";
    }
    if (action.includes("REGISTER") || action.includes("CREATE")) {
      return "text-info bg-cyan-950/70 border-info/40";
    }
    return "text-warn bg-amber-950/70 border-warn/40";
  };

  const getRoleBadge = (role: string) => {
    switch (role.toUpperCase()) {
      case "ADMIN":
        return "bg-danger/15 border border-danger/50 text-danger";
      case "AUTHOR":
        return "bg-info/15 border border-info/50 text-info";
      case "EDITOR":
        return "bg-warn/15 border border-warn/50 text-warn";
      case "READER":
      default:
        return "bg-panel border border-line text-slate-300";
    }
  };

  return (
    <div className="p-5 sm:p-6 rounded-2xl border border-line bg-panel/90 shadow-xl space-y-5">
      {/* Unified Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-line pb-4 gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-xs sm:text-sm font-bold tracking-wider text-slate-100 flex items-center gap-2 uppercase">
            <Activity className="w-4 h-4 text-brand animate-pulse" />
            <span>PLATFORM TELEMETRY & OPERATOR REGISTRY</span>
          </h2>

          {/* Filter Tabs */}
          <div className="flex items-center gap-1 bg-ground p-1 rounded-lg border border-line">
            <button
              type="button"
              onClick={() => setActiveTab("ALL")}
              className={`px-2.5 py-1 rounded text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === "ALL"
                  ? "bg-card text-brand border border-brand/40"
                  : "text-slate-400 hover:text-slate-200 hover:bg-card/60"
              }`}
            >
              <Layers className="w-3 h-3" />
              <span>All Activity</span>
              <span className="text-[11px] opacity-70">({totalCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("AUDIT")}
              className={`px-2.5 py-1 rounded text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === "AUDIT"
                  ? "bg-card text-brand border border-brand/40"
                  : "text-slate-400 hover:text-slate-200 hover:bg-card/60"
              }`}
            >
              <Terminal className="w-3 h-3" />
              <span>Audit Logs</span>
              <span className="text-[11px] opacity-70">({auditLogs.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("USERS")}
              className={`px-2.5 py-1 rounded text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === "USERS"
                  ? "bg-card text-info border border-info/40"
                  : "text-slate-400 hover:text-slate-200 hover:bg-card/60"
              }`}
            >
              <Users className="w-3 h-3" />
              <span>Registered Operators</span>
              <span className="text-[11px] opacity-70">({recentUsers.length})</span>
            </button>
          </div>
        </div>

        {/* Dynamic Link */}
        <Link
          href="/admin/users"
          className="text-xs text-brand hover:underline flex items-center gap-1 font-semibold self-start sm:self-auto"
        >
          Manage All Users ({recentUsers.length}) <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Unified Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-3.5">
        {/* Render Audit Logs if ALL or AUDIT */}
        {(activeTab === "ALL" || activeTab === "AUDIT") &&
          auditLogs.map((log) => (
            <div
              key={log.id}
              className="p-3 sm:p-3.5 rounded-xl bg-ground/90 border border-line hover:border-brand/40 hover:bg-card/60 transition-all text-xs font-mono flex items-center justify-between gap-3 group"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className={`px-1.5 py-0.2 rounded text-[11px] font-bold border ${getActionColor(
                      log.action
                    )}`}
                  >
                    {log.action}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 truncate">
                  Target: <span className="text-slate-300 font-bold">{log.entityType}</span>{" "}
                  {log.entityId ? <span className="text-slate-500">[{log.entityId}]</span> : ""}
                </p>
              </div>

              <div className="text-right flex-shrink-0 space-y-0.5">
                <span className="block text-slate-200 font-bold group-hover:text-brand transition-colors">
                  {log.user?.name || "System"}
                </span>
                <span className="text-[11px] text-slate-500 flex items-center justify-end gap-1">
                  <Clock className="w-2.5 h-2.5" />
                  {new Date(log.createdAt).toLocaleTimeString()}
                </span>
              </div>
            </div>
          ))}

        {/* Render Users if ALL or USERS */}
        {(activeTab === "ALL" || activeTab === "USERS") &&
          recentUsers.map((u) => (
            <div
              key={u.id}
              className="p-3 sm:p-3.5 rounded-xl bg-ground/90 border border-line hover:border-info/40 hover:bg-card/60 transition-all text-xs font-mono flex items-center justify-between gap-3 group"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-panel border border-line flex items-center justify-center font-bold text-info text-xs flex-shrink-0">
                  {u.name.charAt(0)}
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-slate-200 group-hover:text-info transition-colors truncate">
                    {u.name}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">{u.email}</p>
                </div>
              </div>

              <div className="text-right flex-shrink-0 space-y-1">
                <span
                  className={`inline-block px-2 py-0.5 rounded text-[11px] font-bold uppercase ${getRoleBadge(
                    u.role
                  )}`}
                >
                  {u.role}
                </span>
                <span className="block text-[11px] text-slate-500">
                  {new Date(u.createdAt).toLocaleDateString("en-US")}
                </span>
              </div>
            </div>
          ))}
      </div>
    </div>
  );
}

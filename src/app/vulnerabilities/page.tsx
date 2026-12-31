import Link from "next/link";
import { db } from "@/lib/db";
import { ShieldAlert, Search, Filter, ShieldCheck, AlertTriangle } from "lucide-react";

export const metadata = {
  title: "Vulnerability Database & CVE Intelligence",
  description: "Track critical CVEs, CVSS scores, vendor advisories, detection rules, and exploitability analysis.",
};

export default async function VulnerabilitiesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; severity?: string }>;
}) {
  const { q, severity } = await searchParams;

  const whereClause: any = { isPublished: true };

  if (q) {
    whereClause.OR = [
      { cveId: { contains: q } },
      { title: { contains: q } },
      { affectedProducts: { contains: q } },
    ];
  }

  if (severity) {
    whereClause.severity = severity.toUpperCase();
  }

  const cves = await db.cVERecord.findMany({
    where: whereClause,
    include: { author: true },
    orderBy: { cvssScore: "desc" },
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      {/* Header */}
      <div className="border-b border-line pb-6">
        <div className="flex items-center gap-2 text-xs font-mono text-brand mb-2 font-bold">
          <ShieldAlert className="w-4 h-4 text-danger" />
          <span>NATIONAL VULNERABILITY DATABASE & RESEARCH REPOSITORY</span>
        </div>
        <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-100 flex items-center gap-2">
          CVE tracker
        </h1>
        <p className="text-sm text-slate-300 mt-2 max-w-2xl font-sans">
          Verified security advisories, CVSS vectors, exploitation likelihood (CISA KEV status), and mitigation engineering.
        </p>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between p-4 rounded-xl border border-line bg-panel">
        <form method="GET" className="flex items-center gap-2 w-full sm:w-96">
          <div className="relative w-full">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-brand" />
            <input
              type="text"
              name="q"
              defaultValue={q || ""}
              placeholder="Filter by CVE ID, software, or keyword..."
              className="w-full pl-9 pr-4 py-2 rounded-lg bg-ground border border-line text-xs font-mono text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-brand"
            />
          </div>
          <button
            type="submit"
            className="px-3.5 py-2 rounded-lg bg-card hover:bg-line border border-line hover:border-brand/50 text-xs text-brand font-bold"
          >
            Search
          </button>
        </form>

        {/* Severity filters */}
        <div className="flex items-center gap-1.5 text-xs font-mono w-full sm:w-auto overflow-x-auto">
          <span className="text-slate-400 mr-1 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5 text-brand" /> Severity:
          </span>
          {["ALL", "CRITICAL", "HIGH", "MEDIUM", "LOW"].map((sev) => {
            const isSelected = (!severity && sev === "ALL") || severity?.toUpperCase() === sev;
            return (
              <Link
                key={sev}
                href={sev === "ALL" ? "/vulnerabilities" : `/vulnerabilities?severity=${sev.toLowerCase()}`}
                className={`px-2.5 py-1 rounded text-[11px] uppercase transition-colors font-bold ${
                  isSelected
                    ? "bg-brand text-ground"
                    : "bg-card text-slate-300 hover:text-brand border border-line"
                }`}
              >
                {sev}
              </Link>
            );
          })}
        </div>
      </div>

      {/* CVE Table / Cards */}
      <div className="space-y-4">
        {cves.length === 0 ? (
          <div className="p-8 text-center rounded-xl border border-line bg-panel">
            <p className="text-slate-400 text-sm ">No vulnerability records match your criteria.</p>
          </div>
        ) : (
          cves.map((cve) => (
            <div
              key={cve.id}
              className="p-6 rounded-xl border border-line bg-panel hover:border-brand/60 transition-all space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Link
                    href={`/vulnerabilities/${cve.cveId}`}
                    className="text-lg font-bold text-brand hover:underline transition-colors"
                  >
                    {cve.cveId}
                  </Link>
                  <span
                    className={`px-2.5 py-0.5 rounded text-xs font-mono font-bold ${
                      cve.severity === "CRITICAL"
                        ? "bg-red-950 border border-danger/50 text-danger"
                        : cve.severity === "HIGH"
                        ? "bg-amber-950 border border-warn/50 text-warn"
                        : "bg-card border border-brand/40 text-brand"
                    }`}
                  >
                    CVSS {cve.cvssScore.toFixed(1)} {cve.severity}
                  </span>
                  {cve.knownExploited && (
                    <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-red-900/60 text-red-200 border border-red-700 animate-pulse font-bold">
                      CISA KEV EXPLOITED
                    </span>
                  )}
                  {cve.patchAvailable && (
                    <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-card text-brand border border-brand/40 flex items-center gap-1 font-bold">
                      <ShieldCheck className="w-3 h-3" /> PATCH VERIFIED
                    </span>
                  )}
                </div>

                <span className="text-xs font-mono text-slate-400">
                  Published: {new Date(cve.publishedAt).toLocaleDateString("en-US")}
                </span>
              </div>

              <div>
                <h3 className="text-base font-bold text-slate-100 hover:text-brand transition-colors ">
                  <Link href={`/vulnerabilities/${cve.cveId}`}>{cve.title}</Link>
                </h3>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed font-sans">{cve.summary}</p>
              </div>

              {/* Product and CWE Details */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-3 border-t border-line text-xs font-mono text-slate-400">
                <div>
                  <span className="text-slate-500 block text-[11px] uppercase">Affected Software</span>
                  <span className="text-slate-200">{cve.affectedProducts}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px] uppercase">Vulnerable Versions</span>
                  <span className="text-warn">{cve.affectedVersions}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px] uppercase">CWE Classification</span>
                  <span className="text-slate-200 truncate block">{cve.cweId || "N/A"}</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 text-xs font-mono">
                <span className="text-slate-400 text-[11px]">
                  Vector: {cve.cvssVector || "Unspecified"}
                </span>
                <Link
                  href={`/vulnerabilities/${cve.cveId}`}
                  className="text-brand hover:underline font-bold flex items-center gap-1"
                >
                  Full Technical Analysis &rarr;
                </Link>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

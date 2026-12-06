import Link from "next/link";
import Image from "next/image";
import { Rss } from "lucide-react";

const columns = [
  {
    title: "Publications",
    links: [
      { label: "Technical articles", href: "/articles" },
      { label: "Vulnerability research", href: "/research" },
      { label: "CVE directory", href: "/vulnerabilities" },
      { label: "Lab & CTF write-ups", href: "/writeups" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Pentest cheatsheets", href: "/cheatsheets" },
      { label: "Knowledge base", href: "/knowledge" },
      { label: "Community", href: "/community" },
      { label: "Search", href: "/search" },
    ],
  },
  {
    title: "Policy",
    links: [
      { label: "Editorial policy", href: "/editorial-policy" },
      { label: "Responsible disclosure", href: "/responsible-disclosure" },
      { label: "Privacy policy", href: "/privacy" },
      { label: "Terms of service", href: "/terms" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="site-footer w-full mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-8">
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-x-6 gap-y-10">
          {/* Brand */}
          <div className="col-span-2 md:col-span-4 lg:col-span-2 space-y-4 max-w-sm">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl overflow-hidden ring-1 ring-white/10">
                <Image src="/logo.png" alt="" width={36} height={36} className="w-full h-full object-cover" />
              </span>
              <span className="font-semibold text-base tracking-tight !text-white">
                Index <span className="text-[var(--htb-green)]">389</span>
              </span>
            </Link>
            <p className="text-sm leading-relaxed">
              An independent publication for security practitioners — vulnerability research, lab write-ups and
              field-tested methodology, written by and for the professional community.
            </p>
            <div className="flex items-center gap-3 pt-1">
              <Link
                href="/api/rss"
                className="inline-flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-full ring-1 ring-white/10 hover:ring-white/25"
              >
                <Rss className="w-3.5 h-3.5" /> RSS feed
              </Link>
              <span className="inline-flex items-center gap-2 text-xs">
                <span className="w-2 h-2 rounded-full bg-[var(--htb-green)] shadow-[0_0_8px_var(--htb-green)]" />
                All systems operational
              </span>
            </div>
          </div>

          {columns.map((col) => (
            <div key={col.title}>
              <h4 className="text-sm font-semibold mb-4">{col.title}</h4>
              <ul className="space-y-2.5 text-sm">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="inline-flex items-center gap-1">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
          <p>© {new Date().getFullYear()} Index 389 Security Research. All rights reserved.</p>
          <p>For education and authorized security testing only.</p>
        </div>
      </div>
    </footer>
  );
}

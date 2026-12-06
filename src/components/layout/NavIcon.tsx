import {
  BookOpen,
  CheckSquare,
  FileText,
  Folder,
  Shield,
  Terminal,
  Users,
  Zap,
} from "lucide-react";

export interface NavLinkItem {
  label: string;
  href: string;
  iconName?: string;
  description?: string;
}

export function NavIcon({ name, className = "w-4 h-4" }: { name?: string; className?: string }) {
  switch (name) {
    case "articles":
      return <FileText className={className} aria-hidden />;
    case "research":
      return <CheckSquare className={className} aria-hidden />;
    case "vulnerabilities":
      return <Folder className={className} aria-hidden />;
    case "writeups":
      return <Shield className={className} aria-hidden />;
    case "knowledge":
      return <BookOpen className={className} aria-hidden />;
    case "community":
      return <Users className={className} aria-hidden />;
    case "pricing":
      return <Zap className={className} aria-hidden />;
    case "cheatsheets":
      return <Terminal className={className} aria-hidden />;
    default:
      return <Folder className={className} aria-hidden />;
  }
}

export function isActivePath(pathname: string | null, href: string) {
  if (!pathname) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

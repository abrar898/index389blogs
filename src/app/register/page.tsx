import Link from "next/link";
import {
  Shield,
  User,
  Lock,
  Mail,
  ArrowRight,
  AlertCircle,
  GraduationCap,
  PenTool,
} from "lucide-react";

export const metadata = {
  title: "Register Account — CyberVault",
  description:
    "Create a verified CyberVault operator profile to read research, submit write-ups, and participate in technical disclosures.",
};

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg p-6 sm:p-8 rounded-2xl border border-line bg-panel/95 shadow-2xl space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-xl bg-ground border border-line flex items-center justify-center text-brand mx-auto">
            <Shield className="w-6 h-6" />
          </div>
          <h1 className="text-4xl font-bold text-slate-100">
            Create an account
          </h1>
          <p className="text-xs text-slate-400 ">
            Join the community as a Student operator or an Author to publish research and write-ups.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-danger/15 border border-danger/40 text-danger text-xs font-mono flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-danger flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form action="/api/auth/register" method="POST" className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs text-slate-300">Callsign / Full Name</label>
            <div className="relative">
              <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                name="name"
                required
                placeholder="Agent Zero"
                className="w-full pl-9 pr-4 py-2.5 rounded-lg bg-ground border border-line text-xs font-mono text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-brand"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs text-slate-300">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="email"
                name="email"
                required
                placeholder="agent@domain.local"
                className="w-full pl-9 pr-4 py-2.5 rounded-lg bg-ground border border-line text-xs font-mono text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-brand"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs text-slate-300">
              Password (min 8 characters)
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="password"
                name="password"
                required
                minLength={8}
                placeholder="••••••••••••••••"
                className="w-full pl-9 pr-4 py-2.5 rounded-lg bg-ground border border-line text-xs font-mono text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-brand"
              />
            </div>
          </div>

          {/* Role Selection: Student / Reader vs Author / Researcher */}
          <div className="space-y-2 pt-1">
            <label className="block text-xs font-bold text-slate-200">
              Select Operator Role <span className="text-brand">*</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Option 1: Student / Reader */}
              <label className="relative flex flex-col p-3.5 rounded-xl border border-line bg-ground hover:border-brand/50 cursor-pointer transition-all has-[:checked]:border-brand has-[:checked]:bg-card has-[:checked]: group">
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2 text-xs font-mono font-bold text-slate-100 group-has-[:checked]:text-brand">
                    <GraduationCap className="w-4 h-4 text-brand" />
                    <span>Student / Reader</span>
                  </div>
                  <input
                    type="radio"
                    name="role"
                    value="READER"
                    defaultChecked
                    className="accent-brand"
                  />
                </div>
                <p className="text-[11px] text-slate-400 font-sans leading-relaxed">
                  Read vulnerability research, solve lab machines, join discussions, and save bookmarks.
                </p>
                <span className="mt-2 text-[11px] font-mono text-brand uppercase font-bold">
                  Reader Access
                </span>
              </label>

              {/* Option 2: Author / Researcher */}
              <label className="relative flex flex-col p-3.5 rounded-xl border border-line bg-ground hover:border-info/50 cursor-pointer transition-all has-[:checked]:border-info has-[:checked]:bg-card has-[:checked]: group">
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2 text-xs font-mono font-bold text-slate-100 group-has-[:checked]:text-info">
                    <PenTool className="w-4 h-4 text-info" />
                    <span>Author / Researcher</span>
                  </div>
                  <input
                    type="radio"
                    name="role"
                    value="AUTHOR"
                    className="accent-info"
                  />
                </div>
                <p className="text-[11px] text-slate-400 font-sans leading-relaxed">
                  Publish offensive articles, write CTF lab walkthroughs, create cheat sheets, and triage CVEs.
                </p>
                <span className="mt-2 text-[11px] font-mono text-info uppercase font-bold">
                  Publishing & Labs
                </span>
              </label>
            </div>
            <p className="text-[11px] text-slate-500 pt-0.5">
              * Administrator roles are assigned strictly by platform secops governance.
            </p>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-brand hover:bg-brand-hover text-ground font-bold text-xs uppercase tracking-wider transition-colors flex items-center justify-center gap-2"
          >
            <span>Register Profile</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="text-center text-xs font-mono text-slate-400">
          Already registered?{" "}
          <Link href="/login" className="text-brand hover:underline">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}

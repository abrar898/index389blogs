import Link from "next/link";
import { Shield, Lock, Mail, ArrowRight, AlertCircle } from "lucide-react";

export const metadata = {
  title: "Sign In — CyberVault",
  description: "Sign in to access your CyberVault dashboard, private notes, and contributions.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; redirectTo?: string }>;
}) {
  const { error, redirectTo } = await searchParams;

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md p-8 rounded-2xl border border-line bg-panel/95 shadow-2xl space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-xl bg-ground border border-line flex items-center justify-center text-brand mx-auto">
            <Shield className="w-6 h-6" />
          </div>
          <h1 className="text-4xl font-bold text-slate-100">
            Sign in
          </h1>
          <p className="text-xs text-slate-400 ">
            Access publication console and privileged intelligence.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-danger/15 border border-danger/40 text-danger text-xs font-mono flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-danger flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form action="/api/auth/login" method="POST" className="space-y-4">
          <input type="hidden" name="redirectTo" value={redirectTo || "/"} />

          <div className="space-y-1.5">
            <label className="block text-xs text-slate-300">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="email"
                name="email"
                required
                placeholder="operator@index389.com"
                className="w-full pl-9 pr-4 py-2.5 rounded-lg bg-ground border border-line text-xs font-mono text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-brand"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs text-slate-300">Access Key / Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="password"
                name="password"
                required
                placeholder="••••••••••••••••"
                className="w-full pl-9 pr-4 py-2.5 rounded-lg bg-ground border border-line text-xs font-mono text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-brand"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-brand hover:bg-brand-hover text-ground font-bold text-xs uppercase tracking-wider transition-colors flex items-center justify-center gap-2"
          >
            <span>Authenticate Session</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="text-center text-xs font-mono text-slate-400">
          Don't have an operator profile?{" "}
          <Link href="/register" className="text-brand hover:underline">
            Register here
          </Link>
        </div>
      </div>
    </div>
  );
}

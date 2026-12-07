"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, CreditCard, Lock } from "lucide-react";
import { PLANS, formatPkr, formatUsd, type PlanId } from "@/lib/pricing";

const INCLUDED = [
  "Every private write-up and research post",
  "Full exploit chains, payloads and diagrams",
  "DOCX and PDF exports",
  "No passcodes — access follows your account",
];

export function PlanPicker({
  checkout,
  isLoggedIn,
  isSubscribed,
}: {
  checkout: Record<PlanId, string | null>;
  isLoggedIn: boolean;
  isSubscribed: boolean;
}) {
  const [plan, setPlan] = useState<PlanId>("MONTHLY");
  const p = PLANS[plan];
  const url = checkout[plan];

  return (
    <div className="rounded-3xl border border-[#9fef00]/30 bg-gradient-to-b from-[#9fef00]/[0.07] to-[#0f1a2b] p-6 sm:p-8 shadow-[0_0_60px_-20px_rgba(159,239,0,0.35)]">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-bold uppercase tracking-wider text-[#9fef00]">Pro</p>
        <div role="radiogroup" aria-label="Billing period" className="inline-flex p-1 rounded-full bg-black/30 border border-white/10">
          {(Object.keys(PLANS) as PlanId[]).map((id) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={plan === id}
              onClick={() => setPlan(id)}
              className={`px-3.5 h-8 rounded-full text-xs font-semibold transition-colors ${
                plan === id ? "bg-[#9fef00] text-[#0b121e]" : "text-slate-300 hover:text-white"
              }`}
            >
              {PLANS[id].label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6">
        <div className="flex items-end gap-2">
          <span className="text-5xl sm:text-6xl font-extrabold tracking-tight text-white">{formatUsd(p.usd)}</span>
          <span className="pb-2 text-slate-400">/ {p.per}</span>
        </div>
        <p className="mt-1.5 text-sm text-slate-300">
          ≈ <span className="font-semibold text-white">{formatPkr(p.pkr)}</span> / {p.per}
          {p.note && <span className="ml-2 px-2 py-0.5 rounded-full bg-[#9fef00]/15 text-[#9fef00] text-xs font-semibold">{p.note}</span>}
        </p>
      </div>

      <ul className="mt-6 space-y-2.5">
        {INCLUDED.map((f) => (
          <li key={f} className="flex gap-2.5 text-sm text-slate-200">
            <Check className="w-4 h-4 mt-0.5 flex-shrink-0 text-[#9fef00]" />
            {f}
          </li>
        ))}
      </ul>

      <div className="mt-7">
        {isSubscribed ? (
          <Link href="/writeups" className="btn-primary w-full h-12 justify-center rounded-xl text-base">
            You&apos;re Pro — browse write-ups <ArrowRight className="w-4 h-4" />
          </Link>
        ) : !isLoggedIn ? (
          <Link href="/login?redirectTo=/subscribe" className="btn-primary w-full h-12 justify-center rounded-xl text-base">
            Sign in to subscribe <ArrowRight className="w-4 h-4" />
          </Link>
        ) : url ? (
          <a href={url} className="btn-primary w-full h-12 justify-center rounded-xl text-base">
            <CreditCard className="w-4 h-4" /> Pay {formatUsd(p.usd)} by card
          </a>
        ) : (
          <button type="button" disabled className="btn-primary w-full h-12 justify-center rounded-xl text-base opacity-60 cursor-not-allowed">
            <CreditCard className="w-4 h-4" /> Card payments open soon
          </button>
        )}
        <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-slate-400">
          <Lock className="w-3.5 h-3.5" /> Visa &amp; Mastercard, including SadaPay and NayaPay cards
        </p>
      </div>
    </div>
  );
}

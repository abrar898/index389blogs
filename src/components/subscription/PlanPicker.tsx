"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Clock, CreditCard, ExternalLink, Lock } from "lucide-react";
import { PLANS, formatPkr, formatUsd, type PlanId } from "@/lib/pricing";
import { submitPaymentClaim, type ClaimState } from "@/lib/payments";

const INCLUDED = [
  "Every private write-up and research post",
  "Full exploit chains, payloads and diagrams",
  "DOCX and PDF exports",
  "No passcodes — access follows your account",
];

export type PendingClaim = { plan: PlanId; reference: string } | null;

export function PlanPicker({
  checkout,
  isLoggedIn,
  isSubscribed,
  pending,
}: {
  checkout: Record<PlanId, string | null>;
  isLoggedIn: boolean;
  isSubscribed: boolean;
  pending: PendingClaim;
}) {
  const [plan, setPlan] = useState<PlanId>(pending?.plan ?? "MONTHLY");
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
          <span className="font-semibold text-white">{formatPkr(p.pkr)}</span> / {p.per}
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
        ) : pending ? (
          <div className="flex gap-3 p-4 rounded-xl border border-amber-400/30 bg-amber-400/10 text-sm text-amber-100">
            <Clock className="w-5 h-5 flex-shrink-0 text-amber-300" />
            <div>
              <p className="font-semibold text-amber-200">Payment received — confirming</p>
              <p className="mt-1 text-amber-100/80">
                We&apos;re checking transaction <span className="font-mono">{pending.reference}</span>. Pro switches on as soon as it&apos;s confirmed, usually within a few hours.
              </p>
            </div>
          </div>
        ) : !isLoggedIn ? (
          <Link href="/login?redirectTo=/subscribe" className="btn-primary w-full h-12 justify-center rounded-xl text-base">
            Sign in to subscribe <ArrowRight className="w-4 h-4" />
          </Link>
        ) : url ? (
          <PayAndConfirm plan={plan} url={url} />
        ) : (
          <button type="button" disabled className="btn-primary w-full h-12 justify-center rounded-xl text-base opacity-60 cursor-not-allowed">
            <CreditCard className="w-4 h-4" /> Card payments open soon
          </button>
        )}
        <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-slate-400">
          <Lock className="w-3.5 h-3.5" /> Secure checkout by SadaPay · Visa, Mastercard, Apple Pay, Google Pay
        </p>
      </div>
    </div>
  );
}

function PayAndConfirm({ plan, url }: { plan: PlanId; url: string }) {
  const [state, action, submitting] = useActionState<ClaimState, FormData>(submitPaymentClaim, {});
  const p = PLANS[plan];

  return (
    <div className="space-y-5">
      <a href={url} target="_blank" rel="noopener noreferrer" className="btn-primary w-full h-12 justify-center rounded-xl text-base">
        <span className="grid place-items-center w-5 h-5 rounded-full bg-[#0b121e] text-[#9fef00] text-[11px] font-bold">1</span>
        Pay {formatPkr(p.pkr)} by card <ExternalLink className="w-4 h-4" />
      </a>

      <form action={action} className="space-y-3 pt-5 border-t border-white/10">
        <input type="hidden" name="plan" value={plan} />
        <p className="flex items-center gap-2 text-sm font-semibold text-white">
          <span className="grid place-items-center w-5 h-5 rounded-full bg-white/10 text-[11px]">2</span>
          Paid? Confirm your payment
        </p>
        <label className="block">
          <span className="filter-label">Transaction ID from your receipt</span>
          <input name="reference" required autoComplete="off" spellCheck={false} placeholder="e.g. 7F3K2Q9X" className="filter-field h-11 w-full font-mono uppercase" />
        </label>
        <label className="block">
          <span className="filter-label">Name on the card (optional)</span>
          <input name="payerName" autoComplete="cc-name" className="filter-field h-11 w-full" />
        </label>
        {state.error && <p role="alert" className="text-sm text-rose-300">{state.error}</p>}
        <button type="submit" disabled={submitting} className="btn-ghost-dark w-full h-11 justify-center rounded-xl disabled:opacity-60">
          {submitting ? "Sending…" : "Confirm payment"}
        </button>
      </form>
    </div>
  );
}

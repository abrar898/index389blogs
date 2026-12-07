import { Metadata } from "next";
import { Check, Minus, ShieldCheck, Zap, FileDown, Lock } from "lucide-react";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { isUserSubscribed } from "@/lib/subscription";
import { PLANS, checkoutUrls, formatPkr, formatUsd } from "@/lib/pricing";
import { PlanPicker } from "@/components/subscription/PlanPicker";

export const dynamic = "force-dynamic";

const monthly = PLANS.MONTHLY;

export const metadata: Metadata = {
  title: "Pro | Index 389",
  description: `Index 389 Pro — every private write-up and research post for ${formatUsd(monthly.usd)} a month (${formatPkr(monthly.pkr)}). Pay by Visa or Mastercard, including SadaPay and NayaPay cards.`,
};

const PERKS = [
  { icon: Lock, title: "Every locked post", body: "Private write-ups and research open instantly — no passcodes." },
  { icon: Zap, title: "Full exploit chains", body: "Payloads, PoCs and diagrams kept out of the free versions." },
  { icon: FileDown, title: "DOCX & PDF exports", body: "Download write-ups for notes, reports and offline study." },
  { icon: ShieldCheck, title: "Cancel any time", body: "Monthly billing, no contract. Access runs to the end of the period." },
];

const COMPARE: [string, boolean, boolean][] = [
  ["Public articles & write-ups", true, true],
  ["Cheatsheets & knowledge base", true, true],
  ["Private write-ups & research", false, true],
  ["Full exploit chains & payloads", false, true],
  ["DOCX / PDF exports", false, true],
  ["Pro badge on your profile", false, true],
];

const FAQ = [
  {
    q: "How much is it in rupees?",
    a: `${formatPkr(monthly.pkr)} a month (about ${formatUsd(monthly.usd)}). You pay in rupees on SadaPay's checkout, so Pakistani cards aren't charged for currency conversion.`,
  },
  {
    q: "Can I pay with SadaPay or NayaPay?",
    a: "Yes. Both are Mastercard debit cards, so they work like any other Visa or Mastercard. Just make sure online payments are turned on in your banking app.",
  },
  {
    q: "How does paying work?",
    a: "Tap Pay, complete the payment on SadaPay, then paste the transaction ID from your receipt back here. Pro switches on as soon as we confirm it — usually within a few hours.",
  },
  {
    q: "When do I get access?",
    a: "As soon as your payment is confirmed. Private posts unlock on your account — just stay signed in.",
  },
  {
    q: "Is my card stored on this site?",
    a: "No. You pay on SadaPay's secure checkout page; Index 389 never sees or stores your card number.",
  },
];

export default async function SubscribePage() {
  const currentUser = await getCurrentUser();
  const subscribed = await isUserSubscribed(currentUser?.id);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const claim = currentUser && !subscribed ? await (db as any).subscriptionPayment.findFirst({ where: { userId: currentUser.id, status: "PENDING" }, orderBy: { createdAt: "desc" } }).catch(() => null) : null;
  const pending = claim ? { plan: claim.plan, reference: claim.transactionId } : null;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-16 sm:space-y-20">
      {/* Hero + plan */}
      <section className="grid lg:grid-cols-[minmax(0,1fr)_26rem] gap-10 lg:gap-14 items-center">
        <div className="space-y-6">
          <p className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#9fef00]/30 bg-[#9fef00]/10 text-[#9fef00] text-xs font-semibold uppercase tracking-wider">
            Index 389 Pro
          </p>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.05] text-white">
            Read every write-up.
            <br />
            <span className="text-[#9fef00]">{formatUsd(monthly.usd)} a month.</span>
          </h1>
          <p className="text-base sm:text-lg text-slate-300 max-w-xl leading-relaxed">
            Unlock the private HackTheBox, TryHackMe and research posts — full chains, payloads and exports — for about{" "}
            <span className="text-white font-semibold">{formatPkr(monthly.pkr)}</span> a month.
          </p>
          <div className="grid sm:grid-cols-2 gap-3 max-w-xl">
            {PERKS.map(({ icon: Icon, title, body }) => (
              <div key={title} className="flex gap-3 p-4 rounded-2xl border border-[#1f3352] bg-[#0f1a2b]">
                <Icon className="w-5 h-5 mt-0.5 flex-shrink-0 text-[#9fef00]" />
                <div>
                  <p className="text-sm font-semibold text-white">{title}</p>
                  <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <PlanPicker checkout={checkoutUrls()} isLoggedIn={!!currentUser} isSubscribed={subscribed} pending={pending} />
      </section>

      {/* Free vs Pro */}
      <section className="space-y-6">
        <h2 className="text-2xl sm:text-3xl font-bold text-white text-center">Free vs Pro</h2>
        <div className="max-w-3xl mx-auto overflow-hidden rounded-2xl border border-[#1f3352]">
          <table className="w-full text-sm">
            <thead className="bg-[#0f1a2b] text-slate-400">
              <tr>
                <th className="text-left font-medium px-4 sm:px-6 py-3">Feature</th>
                <th className="w-20 sm:w-28 font-medium py-3">Free</th>
                <th className="w-20 sm:w-28 font-semibold py-3 text-[#9fef00]">Pro</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1f3352]">
              {COMPARE.map(([label, free, pro]) => (
                <tr key={label}>
                  <td className="px-4 sm:px-6 py-3 text-slate-200">{label}</td>
                  {[free, pro].map((on, i) => (
                    <td key={i} className="text-center py-3">
                      {on ? (
                        <Check className={`w-4 h-4 inline ${i ? "text-[#9fef00]" : "text-slate-300"}`} aria-label="Included" />
                      ) : (
                        <Minus className="w-4 h-4 inline text-slate-600" aria-label="Not included" />
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* FAQ */}
      <section className="max-w-3xl mx-auto space-y-6">
        <h2 className="text-2xl sm:text-3xl font-bold text-white text-center">Questions</h2>
        <div className="space-y-3">
          {FAQ.map(({ q, a }) => (
            <details key={q} className="group rounded-2xl border border-[#1f3352] bg-[#0f1a2b] px-5 py-4 open:border-[#9fef00]/30">
              <summary className="cursor-pointer list-none flex items-center justify-between gap-4 font-semibold text-white">
                {q}
                <span className="text-[#9fef00] text-xl leading-none transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-sm text-slate-300 leading-relaxed">{a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}

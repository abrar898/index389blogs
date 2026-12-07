/**
 * Pro pricing. USD is the price of record; PKR is shown alongside it for
 * readers in Pakistan, converted at a fixed display rate and rounded to the
 * nearest 10 rupees. Change the rate here when it drifts.
 */
export const USD_TO_PKR = 280;

export type PlanId = "MONTHLY" | "YEARLY";

const toPkr = (usd: number) => Math.round((usd * USD_TO_PKR) / 10) * 10;

export const PLANS: Record<PlanId, { id: PlanId; label: string; usd: number; pkr: number; per: string; note?: string }> = {
  MONTHLY: { id: "MONTHLY", label: "Monthly", usd: 2, pkr: toPkr(2), per: "month" },
  YEARLY: { id: "YEARLY", label: "Yearly", usd: 20, pkr: toPkr(20), per: "year", note: "2 months free" },
};

export const formatUsd = (n: number) => `$${Number.isInteger(n) ? n : n.toFixed(2)}`;
export const formatPkr = (n: number) => `Rs ${n.toLocaleString("en-PK")}`;

/**
 * Hosted card checkout links from the payment provider (set in Vercel env).
 * The card is entered on the provider's page, never on this site.
 */
export function checkoutUrls(): Record<PlanId, string | null> {
  return {
    MONTHLY: process.env.PRO_CHECKOUT_URL_MONTHLY || null,
    YEARLY: process.env.PRO_CHECKOUT_URL_YEARLY || null,
  };
}

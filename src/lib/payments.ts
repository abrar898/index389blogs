"use server";

import { refresh, revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { isAdmin } from "@/lib/permissions/rbac";
import { logAudit } from "@/lib/audit";
import { PLANS, type PlanId } from "@/lib/pricing";

/**
 * SadaPay payment links have no API or webhook, so a payment is confirmed in
 * two steps: the reader pays through the link and submits the reference from
 * their receipt (status PENDING); an admin checks it against the SadaPay app
 * and approves it, which switches Pro on.
 */

const METHOD = "SADAPAY_LINK";

export type ClaimState = { ok?: boolean; error?: string };

// The Prisma client in this repo is typed without the subscription models.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const payments = () => (db as any).subscriptionPayment;

export async function submitPaymentClaim(_prev: ClaimState, form: FormData): Promise<ClaimState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Please sign in first." };

  const plan = String(form.get("plan")) as PlanId;
  if (!(plan in PLANS)) return { error: "Choose a plan." };

  const reference = String(form.get("reference") || "").trim().toUpperCase();
  if (!/^[A-Z0-9-]{4,64}$/.test(reference)) {
    return { error: "Enter the transaction ID from your SadaPay receipt (letters and numbers only)." };
  }
  const payerName = String(form.get("payerName") || "").trim().slice(0, 80) || null;

  const pending = await payments().findFirst({ where: { userId: user.id, status: "PENDING" } });
  if (pending) return { error: "You already have a payment waiting for confirmation." };

  const taken = await payments().findUnique({ where: { transactionId: reference } });
  if (taken) return { error: "That transaction ID has already been submitted." };

  await payments().create({
    data: {
      userId: user.id,
      amount: PLANS[plan].pkr,
      currency: "PKR",
      plan,
      status: "PENDING",
      paymentMethod: METHOD,
      transactionId: reference,
      senderName: payerName,
    },
  });
  await logAudit({
    userId: user.id,
    action: "SUBSCRIPTION_PAYMENT_SUBMITTED",
    entityType: "USER",
    entityId: user.id,
    details: { plan, reference },
  });

  revalidatePath("/subscribe");
  revalidatePath("/admin");
  refresh();
  return { ok: true };
}

async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || !isAdmin(user)) throw new Error("Unauthorized");
  return user;
}

export async function approvePayment(form: FormData) {
  const admin = await requireAdmin();
  const id = String(form.get("id"));
  const payment = await payments().findUnique({ where: { id } });
  if (!payment || payment.status !== "PENDING") return;

  const plan = payment.plan as PlanId;
  const days = plan === "YEARLY" ? 365 : 30;

  // Extend from the current expiry if the reader is still subscribed.
  const user = await db.user.findUnique({ where: { id: payment.userId } });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const currentExpiry = (user as any)?.subscriptionExpiresAt as Date | null | undefined;
  const start = currentExpiry && currentExpiry.getTime() > Date.now() ? new Date(currentExpiry) : new Date();
  const expiresAt = new Date(start.getTime() + days * 86_400_000);

  await db.user.update({
    where: { id: payment.userId },
    data: {
      subscriptionTier: plan === "YEARLY" ? "PRO_YEARLY" : "PRO_MONTHLY",
      subscriptionStatus: "ACTIVE",
      subscriptionPlan: plan,
      subscribedAt: new Date(),
      subscriptionExpiresAt: expiresAt,
      cardBrand: "SadaPay",
      cardLast4: null,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } as any,
  });
  await payments().update({ where: { id }, data: { status: "COMPLETED" } });
  await logAudit({
    userId: admin.id,
    action: "SUBSCRIPTION_PAYMENT_APPROVED",
    entityType: "USER",
    entityId: payment.userId,
    details: { paymentId: id, plan, expiresAt: expiresAt.toISOString() },
  });
  revalidatePath("/admin");
  refresh();
}

export async function rejectPayment(form: FormData) {
  const admin = await requireAdmin();
  const id = String(form.get("id"));
  const payment = await payments().findUnique({ where: { id } });
  if (!payment || payment.status !== "PENDING") return;

  await payments().update({ where: { id }, data: { status: "FAILED" } });
  await logAudit({
    userId: admin.id,
    action: "SUBSCRIPTION_PAYMENT_REJECTED",
    entityType: "USER",
    entityId: payment.userId,
    details: { paymentId: id },
  });
  revalidatePath("/admin");
  refresh();
  revalidatePath("/subscribe");
}

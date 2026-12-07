import { NextResponse } from "next/server";

// Pro is paid through the payment provider's hosted card checkout
// (PRO_CHECKOUT_URL_* in src/lib/pricing.ts). This endpoint used to switch
// Pro on without charging anything, so it is closed.
export async function POST() {
  return NextResponse.json(
    { error: "This payment method is no longer available. Please subscribe from /subscribe." },
    { status: 410 }
  );
}

import { cookies } from "next/headers";
import { getCurrentUser } from "@/lib/auth/session";
import { isUserSubscribed } from "@/lib/subscription";

export type ContentAccess = "full" | "locked" | "hidden";

interface AccessInput {
  status: string;
  visibility: string;
  authorId: string;
  user?: { id: string; role: string } | null;
  isSubscriber?: boolean;
  enteredCode?: string | null;
  /** PRIVATE_ARTICLE_CODE. When it isn't set, no code unlocks anything. */
  validCode?: string | null;
}

/**
 * The one rule for who may read an article or write-up.
 * - Unpublished: its author, admins and editors only. Everyone else gets "hidden" (404).
 * - Private: also active Pro subscribers and holders of the access code.
 */
export function resolveContentAccess(input: AccessInput): ContentAccess {
  const { user } = input;
  const isOwnerOrStaff =
    !!user &&
    (user.role === "ADMIN" ||
      user.role === "EDITOR" ||
      (user.role === "AUTHOR" && user.id === input.authorId));

  if (isOwnerOrStaff) return "full";
  if (input.status !== "PUBLISHED") return "hidden";
  if (input.visibility !== "PRIVATE" || input.isSubscriber) return "full";

  const valid = input.validCode?.trim().toLowerCase();
  const entered = input.enteredCode?.trim().toLowerCase();
  return valid && entered === valid ? "full" : "locked";
}

/** Applies the rule to the current visitor. */
export async function getContentAccess(content: {
  slug: string;
  status: string;
  visibility: string;
  authorId: string;
}): Promise<ContentAccess> {
  const user = await getCurrentUser();
  const cookieStore = await cookies();
  return resolveContentAccess({
    ...content,
    user,
    isSubscriber: await isUserSubscribed(user?.id),
    enteredCode: cookieStore.get(`access_code_${content.slug}`)?.value,
    validCode: process.env.PRIVATE_ARTICLE_CODE,
  });
}

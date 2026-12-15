// apps/web/lib/session.ts
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "./auth";
import { prisma } from "./prisma";

/**
 * The signed-in owner, or null for a visitor. Use this to guard private data
 * and every owner action. Accounts exist only through `npm run seed:owner`,
 * so any account is the owner.
 */
export async function getOwnerId(): Promise<string | null> {
  const session = await getServerSession(authOptions);
  const id = (session?.user as { id?: string } | undefined)?.id;
  if (!id) return null;
  const user = await prisma.user.findUnique({ where: { id }, select: { id: true } });
  return user?.id ?? null;
}

/** For pages and form actions: sends a visitor to the sign-in page. */
export async function requireOwner(next: string): Promise<string> {
  const id = await getOwnerId();
  if (!id) redirect(`/login?next=${encodeURIComponent(next)}`);
  return id;
}

/**
 * NOT an access check: a visitor gets the owner's id, so that public pages can
 * read the owner's feed. Guard private data with getOwnerId / requireOwner.
 */
export async function requireUserId(): Promise<string> {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string } | undefined)?.id;
  if (userId) return userId;
  // No session: the app is open to visitors. Fall back to the owner — the
  // earliest-created user (the single real user of the app) — so pages and
  // actions read the owner's data instead of redirecting to /login.
  const owner = await prisma.user.findFirst({
    orderBy: { createdAt: "asc" },
    select: { id: true },
  });
  if (!owner) throw new Error("requireUserId: no users in the database");
  return owner.id;
}

import { db, users } from '@/db';
import { eq } from 'drizzle-orm';

export async function createOrGetUser({
  clerkUserId,
  email,
  name,
}: {
  clerkUserId: string;
  email?: string | null;
  name?: string | null;
}) {
  const [user] = await db.insert(users).values({
    name: name ?? null,
    email: email ?? null,
    clerkUserId,
    credits: 0,
  }).onConflictDoUpdate({
    target: users.clerkUserId,
    set: {
      name: name ?? null,
      email: email ?? null,
    },
  }).returning();

  return user ?? null;
}

export async function getUserByClerkId(clerkUserId: string) {
  const found = await db.select().from(users).where(eq(users.clerkUserId, clerkUserId)).limit(1);
  return found[0] ?? null;
}

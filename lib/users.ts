import { eq } from "drizzle-orm";
import { getDb, users, type User } from "@/db";

export type UserProfile = Pick<User, "id" | "name" | "email" | "credits" | "createdAt">;

export function toUserProfile(user: User): UserProfile {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    credits: user.credits,
    createdAt: user.createdAt,
  };
}

export async function createUser(input: {
  name: string;
  email: string;
  passwordHash: string;
}) {
  const db = getDb();
  const result = await db.insert(users).values({
    name: input.name,
    email: input.email,
    passwordHash: input.passwordHash,
    credits: 0,
  });

  const id = Number(result[0].insertId);
  const [user] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return user ?? null;
}

export async function getUserByEmail(email: string) {
  const [user] = await getDb().select().from(users).where(eq(users.email, email)).limit(1);
  return user ?? null;
}

export async function getUserById(id: number) {
  const [user] = await getDb().select().from(users).where(eq(users.id, id)).limit(1);
  return user ?? null;
}

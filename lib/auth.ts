import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { and, eq, gt, isNull, lt } from "drizzle-orm";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getDb, sessions } from "@/db";
import { ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE } from "@/lib/auth-constants";
import { getUserById, type UserProfile, toUserProfile } from "@/lib/users";

export { ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE } from "@/lib/auth-constants";

const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;
const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

type AuthTokens = {
  accessToken: string;
  refreshToken: string;
};

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    throw new Error("JWT_SECRET must be configured with at least 32 bytes");
  }
  return new TextEncoder().encode(secret);
}

export function validateAuthConfiguration() {
  getJwtSecret();
}

function hashRefreshToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function parseRefreshToken(token: string) {
  const separator = token.indexOf(".");
  if (separator <= 0 || separator === token.length - 1) return null;

  const id = token.slice(0, separator);
  const secret = token.slice(separator + 1);
  if (!/^[0-9a-f-]{36}$/i.test(id) || !/^[A-Za-z0-9_-]{40,}$/.test(secret)) return null;
  return { id, hash: hashRefreshToken(secret) };
}

async function createAccessToken(userId: number, sessionId: string, secret: Uint8Array) {
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuer("test-pilot")
    .setAudience("test-pilot-web")
    .setSubject(String(userId))
    .setJti(sessionId)
    .setIssuedAt()
    .setExpirationTime("15m")
    .sign(secret);
}

export async function createAuthSession(userId: number): Promise<AuthTokens> {
  const jwtSecret = getJwtSecret();
  const sessionId = randomUUID();
  const refreshSecret = randomBytes(32).toString("base64url");
  const refreshToken = `${sessionId}.${refreshSecret}`;
  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);

  const db = getDb();
  await db.delete(sessions).where(lt(sessions.expiresAt, new Date()));
  await db.insert(sessions).values({
    id: sessionId,
    userId,
    refreshTokenHash: hashRefreshToken(refreshSecret),
    expiresAt,
  });

  return {
    accessToken: await createAccessToken(userId, sessionId, jwtSecret),
    refreshToken,
  };
}

export async function rotateAuthSession(refreshToken: string): Promise<AuthTokens | null> {
  const parsed = parseRefreshToken(refreshToken);
  if (!parsed) return null;

  const jwtSecret = getJwtSecret();
  const db = getDb();
  const [session] = await db.select().from(sessions).where(eq(sessions.id, parsed.id)).limit(1);
  if (!session || session.revokedAt || session.expiresAt <= new Date()) return null;

  const storedHash = Buffer.from(session.refreshTokenHash, "hex");
  const presentedHash = Buffer.from(parsed.hash, "hex");
  if (!timingSafeEqual(storedHash, presentedHash)) {
    await db.update(sessions)
      .set({ revokedAt: new Date() })
      .where(and(eq(sessions.id, session.id), isNull(sessions.revokedAt)));
    return null;
  }

  const nextSecret = randomBytes(32).toString("base64url");
  const nextHash = hashRefreshToken(nextSecret);
  const nextExpiry = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);
  const result = await db.update(sessions)
    .set({ refreshTokenHash: nextHash, expiresAt: nextExpiry })
    .where(and(
      eq(sessions.id, session.id),
      eq(sessions.refreshTokenHash, parsed.hash),
      isNull(sessions.revokedAt),
      gt(sessions.expiresAt, new Date()),
    ));

  if (Number(result[0].affectedRows) !== 1) return null;

  return {
    accessToken: await createAccessToken(session.userId, session.id, jwtSecret),
    refreshToken: `${session.id}.${nextSecret}`,
  };
}

export async function revokeAuthSession(refreshToken: string) {
  const parsed = parseRefreshToken(refreshToken);
  if (!parsed) return;

  await getDb().update(sessions)
    .set({ revokedAt: new Date() })
    .where(and(
      eq(sessions.id, parsed.id),
      eq(sessions.refreshTokenHash, parsed.hash),
      isNull(sessions.revokedAt),
    ));
}

export async function getAuthenticatedUser(): Promise<UserProfile | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ACCESS_TOKEN_COOKIE)?.value;
  if (!token) return null;

  const jwtSecret = getJwtSecret();
  let payload;
  try {
    ({ payload } = await jwtVerify(token, jwtSecret, {
      algorithms: ["HS256"],
      issuer: "test-pilot",
      audience: "test-pilot-web",
    }));
  } catch {
    return null;
  }

  const userId = Number(payload.sub);
  const sessionId = payload.jti;
  if (!Number.isSafeInteger(userId) || userId < 1 || typeof sessionId !== "string") return null;

  const [session] = await getDb().select().from(sessions).where(and(
    eq(sessions.id, sessionId),
    eq(sessions.userId, userId),
    isNull(sessions.revokedAt),
    gt(sessions.expiresAt, new Date()),
  )).limit(1);
  if (!session) return null;

  const user = await getUserById(userId);
  return user ? toUserProfile(user) : null;
}

export function setAuthCookies(
  response: NextResponse,
  tokens: AuthTokens,
) {
  const secure = process.env.NODE_ENV === "production";
  response.cookies.set(ACCESS_TOKEN_COOKIE, tokens.accessToken, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: ACCESS_TOKEN_TTL_SECONDS,
  });
  response.cookies.set(REFRESH_TOKEN_COOKIE, tokens.refreshToken, {
    httpOnly: true,
    secure,
    sameSite: "strict",
    path: "/",
    maxAge: REFRESH_TOKEN_TTL_MS / 1000,
  });
}

export function clearAuthCookies(response: NextResponse) {
  const secure = process.env.NODE_ENV === "production";
  response.cookies.set(ACCESS_TOKEN_COOKIE, "", {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  response.cookies.set(REFRESH_TOKEN_COOKIE, "", {
    httpOnly: true,
    secure,
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
}

export function hasValidOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

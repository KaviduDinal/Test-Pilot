import { compare, hash } from "bcryptjs";
import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import {
  createAuthSession,
  hasValidOrigin,
  setAuthCookies,
  validateAuthConfiguration,
} from "@/lib/auth";
import { getUserByEmail, toUserProfile } from "@/lib/users";

export const runtime = "nodejs";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_PASSWORD_BYTES = 72;
const dummyPasswordHash = hash(randomBytes(32).toString("hex"), 12);

export async function POST(request: Request) {
  if (!hasValidOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  if (typeof body !== "object" || body === null) {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const fields = body as Record<string, unknown>;
  const email = typeof fields.email === "string" ? fields.email.trim().toLowerCase() : "";
  const password = typeof fields.password === "string" ? fields.password : "";
  if (email.length > 254 || !EMAIL_PATTERN.test(email)
      || password.length === 0 || Buffer.byteLength(password, "utf8") > MAX_PASSWORD_BYTES) {
    return NextResponse.json({ error: "Invalid email or password" }, { status: 400 });
  }

  try {
    validateAuthConfiguration();
    const user = await getUserByEmail(email);
    const passwordHash = user?.passwordHash ?? await dummyPasswordHash;
    const passwordMatches = await compare(password, passwordHash);
    if (!user || !passwordMatches) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    const tokens = await createAuthSession(user.id);
    const response = NextResponse.json({ user: toUserProfile(user) }, {
      headers: { "Cache-Control": "no-store" },
    });
    setAuthCookies(response, tokens);
    return response;
  } catch (error) {
    console.error("Sign-in failed:", error);
    return NextResponse.json({ error: "Unable to sign in" }, { status: 500 });
  }
}

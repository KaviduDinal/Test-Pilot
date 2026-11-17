import { hash } from "bcryptjs";
import { NextResponse } from "next/server";
import {
  createAuthSession,
  hasValidOrigin,
  setAuthCookies,
  validateAuthConfiguration,
} from "@/lib/auth";
import { createUser, toUserProfile } from "@/lib/users";

export const runtime = "nodejs";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_PASSWORD_BYTES = 72;

function isDuplicateEmailError(error: unknown) {
  return typeof error === "object"
    && error !== null
    && "code" in error
    && error.code === "ER_DUP_ENTRY";
}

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
  const name = typeof fields.name === "string" ? fields.name.trim() : "";
  const email = typeof fields.email === "string" ? fields.email.trim().toLowerCase() : "";
  const password = typeof fields.password === "string" ? fields.password : "";

  if (!name || name.length > 120) {
    return NextResponse.json({ error: "Name must be between 1 and 120 characters" }, { status: 400 });
  }
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
    return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 });
  }
  const passwordBytes = Buffer.byteLength(password, "utf8");
  if (password.length < 12 || passwordBytes > MAX_PASSWORD_BYTES) {
    return NextResponse.json({
      error: "Password must be at least 12 characters and no more than 72 UTF-8 bytes",
    }, { status: 400 });
  }

  try {
    validateAuthConfiguration();
    const user = await createUser({
      name,
      email,
      passwordHash: await hash(password, 12),
    });
    if (!user) {
      return NextResponse.json({ error: "Unable to create account" }, { status: 500 });
    }

    const tokens = await createAuthSession(user.id);
    const response = NextResponse.json({ user: toUserProfile(user) }, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
    setAuthCookies(response, tokens);
    return response;
  } catch (error) {
    if (isDuplicateEmailError(error)) {
      return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 });
    }
    console.error("Sign-up failed:", error);
    return NextResponse.json({ error: "Unable to create account" }, { status: 500 });
  }
}

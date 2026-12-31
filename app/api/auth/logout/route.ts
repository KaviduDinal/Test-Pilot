import { NextRequest, NextResponse } from "next/server";
import {
  clearAuthCookies,
  hasValidOrigin,
  REFRESH_TOKEN_COOKIE,
  revokeAuthSession,
} from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  if (!hasValidOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;

  try {
    if (refreshToken) await revokeAuthSession(refreshToken);
    const response = NextResponse.json({ ok: true });
    clearAuthCookies(response);
    return response;
  } catch (error) {
    console.error("Sign-out failed:", error);
    return NextResponse.json({ error: "Unable to sign out" }, { status: 500 });
  }
}

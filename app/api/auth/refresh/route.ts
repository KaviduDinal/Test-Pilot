import {
  clearAuthCookies,
  hasValidOrigin,
  REFRESH_TOKEN_COOKIE,
  rotateAuthSession,
  setAuthCookies,
} from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  if (!hasValidOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
  if (!refreshToken) {
    const response = NextResponse.json({ error: "Authentication required" }, { status: 401 });
    clearAuthCookies(response);
    return response;
  }

  try {
    const tokens = await rotateAuthSession(refreshToken);
    if (!tokens) {
      const response = NextResponse.json({ error: "Authentication required" }, { status: 401 });
      clearAuthCookies(response);
      return response;
    }

    const response = NextResponse.json({ ok: true });
    setAuthCookies(response, tokens);
    return response;
  } catch (error) {
    console.error("Session refresh failed:", error);
    return NextResponse.json({ error: "Unable to refresh session" }, { status: 500 });
  }
}

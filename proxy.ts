import { NextRequest, NextResponse } from "next/server";
import { ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE } from "@/lib/auth-constants";

export function proxy(request: NextRequest) {
  const hasAccessCookie = request.cookies.has(ACCESS_TOKEN_COOKIE);
  const hasRefreshCookie = request.cookies.has(REFRESH_TOKEN_COOKIE);

  if (!hasAccessCookie && !hasRefreshCookie) {
    const signInUrl = new URL("/sign-in", request.url);
    signInUrl.searchParams.set("returnTo", request.nextUrl.pathname);
    return NextResponse.redirect(signInUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/workspace/:path*"],
};
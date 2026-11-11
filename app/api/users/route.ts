import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    return NextResponse.json({ user }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("User profile request failed:", error);
    return NextResponse.json({ error: "Unable to load user profile" }, { status: 500 });
  }
}

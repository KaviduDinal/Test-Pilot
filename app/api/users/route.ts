import { currentUser } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { createOrGetUser } from "@/lib/users";

export async function POST() {
  try {
    const clerkUser = await currentUser();

    if (!clerkUser) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const user = await createOrGetUser({
      clerkUserId: clerkUser.id,
      email: clerkUser.primaryEmailAddress?.emailAddress ?? null,
      name: clerkUser.fullName,
    });

    if (!user) {
      return NextResponse.json({ error: "Failed to create or retrieve user" }, { status: 500 });
    }

    return NextResponse.json({ user });
  } catch (error) {
    console.error("Error in user route:", error);
    return NextResponse.json({ error: "Failed to fetch or create user" }, { status: 500 });
  }
}
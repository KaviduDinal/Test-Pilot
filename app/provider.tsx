"use client";

import React, { useEffect, useState } from "react";
import { UserDetailContext } from "@/context/UserDetailContext";
import type { UserProfile } from "@/lib/users";

export default function Provider({ children }: Readonly<{ children: React.ReactNode }>) {
  const [userDetails, setUserDetails] = useState<UserProfile | null>(null);

  useEffect(() => {
    let active = true;

    async function loadUser() {
      try {
        let response = await fetch("/api/users", { cache: "no-store" });
        if (response.status === 401) {
          const refreshResponse = await fetch("/api/auth/refresh", { method: "POST" });
          if (!refreshResponse.ok) return;
          response = await fetch("/api/users", { cache: "no-store" });
        }

        if (!response.ok) {
          throw new Error("Unable to load the signed-in user");
        }

        const result: { user: UserProfile } = await response.json();
        if (active) setUserDetails(result.user);
      } catch (error) {
        console.error("Failed to load user details:", error);
      }
    }

    void loadUser();
    return () => {
      active = false;
    };
  }, []);

  return (
    <UserDetailContext.Provider value={{ userDetails, setUserDetails }}>
      {children}
    </UserDetailContext.Provider>
  );
}

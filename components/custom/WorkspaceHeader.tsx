"use client";

import { useContext, useState } from "react";
import Image from "next/image";
import { UserDetailContext } from "@/context/UserDetailContext";

function WorkspaceHeader() {
  const { userDetails } = useContext(UserDetailContext);
  const [error, setError] = useState("");

  async function signOut() {
    setError("");
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) {
        throw new Error("Unable to sign out");
      }
      window.location.assign("/sign-in");
    } catch {
      setError("Sign out failed. Please try again.");
    }
  }

  return (
    <header className="flex w-full items-center justify-between p-4">
      <Image src="/logo.svg" alt="Logo" width={200} height={300} />
      <nav aria-label="Main navigation">
        <ul className="flex gap-5 text-xl">
          <li><a className="hover:text-green-600" href="/workspace">Workspace</a></li>
          <li><a className="hover:text-green-600" href="/workspace#pricing">Pricing</a></li>
          <li><a className="hover:text-green-600" href="/workspace#support">Support</a></li>
        </ul>
      </nav>
      <div className="flex items-center gap-3">
        <span className="hidden text-sm text-zinc-500 sm:block">{userDetails?.email}</span>
        <button
          className="rounded border border-zinc-300 px-3 py-1 text-sm hover:bg-zinc-100"
          onClick={signOut}
          type="button"
        >
          Sign out
        </button>
      </div>
      {error && <p className="sr-only" role="alert">{error}</p>}
    </header>
  );
}

export default WorkspaceHeader;
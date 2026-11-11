"use client";

import { FormEvent, useState } from "react";

export default function AuthForm({ mode }: { mode: "signin" | "signup" }) {
  const isSignUp = mode === "signup";
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const payload = {
      name: String(formData.get("name") ?? ""),
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
    };

    try {
      const response = await fetch(`/api/auth/${isSignUp ? "signup" : "signin"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(typeof result.error === "string" ? result.error : "Unable to authenticate");
        return;
      }

      window.location.assign("/workspace");
    } catch {
      setError("Unable to reach the server. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-950 px-4 py-12 text-zinc-100">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md space-y-5 rounded-xl border border-zinc-800 bg-zinc-900 p-8 shadow-xl"
      >
        <div>
          <h1 className="text-2xl font-semibold">{isSignUp ? "Create your account" : "Sign in"}</h1>
          <p className="mt-2 text-sm text-zinc-400">
            {isSignUp ? "Create an account to open your Test Pilot workspace." : "Welcome back to Test Pilot."}
          </p>
        </div>

        {isSignUp && (
          <label className="block space-y-2 text-sm">
            <span>Name</span>
            <input
              autoComplete="name"
              className="w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 outline-none focus:border-sky-500"
              maxLength={120}
              name="name"
              required
            />
          </label>
        )}

        <label className="block space-y-2 text-sm">
          <span>Email</span>
          <input
            autoComplete="email"
            className="w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 outline-none focus:border-sky-500"
            name="email"
            required
            type="email"
          />
        </label>

        <label className="block space-y-2 text-sm">
          <span>Password</span>
          <input
            autoComplete={isSignUp ? "new-password" : "current-password"}
            className="w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 outline-none focus:border-sky-500"
            maxLength={72}
            minLength={isSignUp ? 12 : undefined}
            name="password"
            required
            type="password"
          />
          {isSignUp && <span className="block text-xs text-zinc-400">Use at least 12 characters.</span>}
        </label>

        {error && <p className="text-sm text-red-400" role="alert">{error}</p>}

        <button
          className="w-full rounded-md bg-sky-500 px-4 py-2.5 font-medium text-zinc-950 hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={isSubmitting}
          type="submit"
        >
          {isSubmitting ? "Please wait..." : isSignUp ? "Create account" : "Sign in"}
        </button>

        <p className="text-center text-sm text-zinc-400">
          {isSignUp ? "Already have an account? " : "New to Test Pilot? "}
          <a className="text-sky-400 hover:underline" href={isSignUp ? "/sign-in" : "/sign-up"}>
            {isSignUp ? "Sign in" : "Create an account"}
          </a>
        </p>
      </form>
    </main>
  );
}

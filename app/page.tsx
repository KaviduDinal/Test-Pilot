import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-zinc-950 px-6 text-center text-zinc-100">
      <h1 className="text-4xl font-semibold">Test Pilot</h1>
      <p className="max-w-lg text-zinc-400">
        Sign in to manage your workspace, or create an account to get started.
      </p>
      <div className="flex gap-4">
        <Link className="rounded-md bg-sky-500 px-5 py-2 font-medium text-zinc-950" href="/sign-in">
          Sign in
        </Link>
        <Link className="rounded-md border border-zinc-700 px-5 py-2 font-medium" href="/sign-up">
          Create account
        </Link>
      </div>
    </main>
  );
}

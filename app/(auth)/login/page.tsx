import Link from "next/link";

import { loginAction } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";

type PageProps = {
  searchParams: Promise<{ error?: string }>;
};

export default async function LoginPage({ searchParams }: PageProps) {
  const { error } = await searchParams;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Sign in</h1>
        <p className="mt-2 text-sm text-zinc-400">Access your library and seller dashboard.</p>
      </div>
      {error ? (
        <p className="rounded-md border border-red-900 bg-red-950/50 px-3 py-2 text-sm text-red-200">
          {error}
        </p>
      ) : null}
      <form action={loginAction} className="space-y-4">
        <label className="block space-y-1 text-sm">
          <span>Email</span>
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            className="w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2"
          />
        </label>
        <label className="block space-y-1 text-sm">
          <span>Password</span>
          <input
            name="password"
            type="password"
            required
            autoComplete="current-password"
            className="w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2"
          />
        </label>
        <Button type="submit" className="w-full">
          Sign in
        </Button>
      </form>
      <p className="text-sm text-zinc-400">
        No account?{" "}
        <Link href="/register" className="text-zinc-100 underline">
          Register
        </Link>
      </p>
      <p className="text-sm">
        <Link href="/forgot-password" className="text-zinc-400 underline">
          Forgot password?
        </Link>
      </p>
    </div>
  );
}

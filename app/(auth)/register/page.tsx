"use client";

import Link from "next/link";
import { useActionState } from "react";

import { registerAction, type RegisterState } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";

const initialState: RegisterState = {};

export default function RegisterPage() {
  const [state, formAction, pending] = useActionState(registerAction, initialState);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Create account</h1>
        <p className="mt-2 text-sm text-zinc-400">Join tdsite as a buyer and seller.</p>
      </div>
      <form action={formAction} className="space-y-4">
        {state.error ? (
          <p className="rounded-md border border-red-900 bg-red-950/50 px-3 py-2 text-sm text-red-200">
            {state.error}
          </p>
        ) : null}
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
          <span>Username</span>
          <input
            name="username"
            type="text"
            required
            autoComplete="username"
            className="w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2"
          />
        </label>
        <label className="block space-y-1 text-sm">
          <span>Display name (optional)</span>
          <input
            name="name"
            type="text"
            autoComplete="name"
            className="w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2"
          />
        </label>
        <label className="block space-y-1 text-sm">
          <span>Password</span>
          <input
            name="password"
            type="password"
            required
            autoComplete="new-password"
            className="w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2"
          />
        </label>
        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? "Creating…" : "Register"}
        </Button>
      </form>
      <p className="text-sm text-zinc-400">
        Already have an account?{" "}
        <Link href="/login" className="text-zinc-100 underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
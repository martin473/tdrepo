"use client";

import Link from "next/link";
import { useActionState } from "react";

import { forgotPasswordAction, type ForgotPasswordState } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";

const initialState: ForgotPasswordState = {};

export default function ForgotPasswordPage() {
  const [state, formAction, pending] = useActionState(forgotPasswordAction, initialState);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Reset password</h1>
        <p className="mt-2 text-sm text-zinc-400">
          We&apos;ll email you a reset link if the account exists.
        </p>
      </div>
      {state.message ? (
        <p className="rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm">{state.message}</p>
      ) : null}
      {state.devToken ? (
        <p className="rounded-md border border-amber-900 bg-amber-950/40 px-3 py-2 text-xs text-amber-100">
          Dev reset token:{" "}
          <Link href={`/reset-password?token=${state.devToken}`} className="underline">
            use link
          </Link>
        </p>
      ) : null}
      {state.error ? <p className="text-sm text-red-300">{state.error}</p> : null}
      {!state.message ? (
        <form action={formAction} className="space-y-4">
          <label className="block space-y-1 text-sm">
            <span>Email</span>
            <input
              name="email"
              type="email"
              required
              className="w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2"
            />
          </label>
          <Button type="submit" className="w-full" disabled={pending}>
            Send reset link
          </Button>
        </form>
      ) : null}
      <Link href="/login" className="text-sm text-zinc-400 underline">
        Back to sign in
      </Link>
    </div>
  );
}

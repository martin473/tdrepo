"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState, Suspense } from "react";

import { resetPasswordAction, type ResetPasswordState } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";

const initialState: ResetPasswordState = {};

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [state, formAction, pending] = useActionState(resetPasswordAction, initialState);

  if (state.success) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-zinc-300">Password updated. You can sign in now.</p>
        <Link href="/login" className="text-sm underline">
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Choose a new password</h1>
      </div>
      {state.error ? <p className="text-sm text-red-300">{state.error}</p> : null}
      <form action={formAction} className="space-y-4">
        <input type="hidden" name="token" value={token} />
        <label className="block space-y-1 text-sm">
          <span>New password</span>
          <input
            name="password"
            type="password"
            required
            autoComplete="new-password"
            className="w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2"
          />
        </label>
        <Button type="submit" className="w-full" disabled={pending || !token}>
          Update password
        </Button>
      </form>
      {!token ? <p className="text-sm text-red-300">Missing reset token in URL.</p> : null}
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<p className="text-sm text-zinc-400">Loading…</p>}>
      <ResetPasswordForm />
    </Suspense>
  );
}

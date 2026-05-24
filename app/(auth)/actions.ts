"use server";

import { redirect } from "next/navigation";

import { AuthError as NextAuthError } from "next-auth";
import { auth, signIn, signOut } from "@/auth";
import { getInfrastructureErrorMessage } from "@/lib/infrastructure";
import { mergeGuestCartIfNeeded } from "@/modules/commerce/cart.service";
import { requestPasswordReset, resetPasswordWithToken } from "@/modules/auth/reset";
import { forgotPasswordSchema, resetPasswordSchema } from "@/modules/auth/reset-schemas";
import { registerSchema } from "@/modules/auth/schemas";
import { AuthError, registerUser } from "@/modules/auth/service";

export type RegisterState = {
  error?: string;
};

export async function registerAction(
  _prev: RegisterState,
  formData: FormData,
): Promise<RegisterState> {
  const parsed = registerSchema.safeParse({
    email: formData.get("email"),
    username: formData.get("username"),
    password: formData.get("password"),
    name: formData.get("name") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.errors[0]?.message ?? "Invalid input" };
  }

  try {
    await registerUser(parsed.data);
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: error.message };
    }
    const infra = getInfrastructureErrorMessage(error);
    if (infra) return { error: infra };
    throw error;
  }

  try {
    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      redirect: false,
    });
  } catch (error) {
    const infra = getInfrastructureErrorMessage(error);
    if (infra) return { error: infra };
    if (error instanceof NextAuthError) {
      return { error: "Could not sign in after registration. Try logging in." };
    }
    throw error;
  }

  const session = await auth();
  if (session?.user?.id) {
    await mergeGuestCartIfNeeded(session.user.id);
  }

  redirect("/");
}

export async function loginAction(formData: FormData) {
  let result;
  try {
    result = await signIn("credentials", {
      email: formData.get("email"),
      password: formData.get("password"),
      redirect: false,
    });
  } catch (error) {
    const infra = getInfrastructureErrorMessage(error);
    if (infra) redirect(`/login?error=${encodeURIComponent(infra)}`);
    if (error instanceof NextAuthError) {
      redirect("/login?error=Invalid+credentials");
    }
    throw error;
  }

  if (result?.error) {
    redirect("/login?error=Invalid+credentials");
  }

  const session = await auth();
  if (session?.user?.id) {
    await mergeGuestCartIfNeeded(session.user.id);
  }

  redirect("/");
}

export type ForgotPasswordState = { message?: string; error?: string; devToken?: string };

export async function forgotPasswordAction(
  _prev: ForgotPasswordState,
  formData: FormData,
): Promise<ForgotPasswordState> {
  const parsed = forgotPasswordSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return { error: "Enter a valid email address." };
  }

  const token = await requestPasswordReset(parsed.data.email);

  const message = "If an account exists for that email, we sent reset instructions.";

  if (process.env.NODE_ENV === "development" && token) {
    return { message, devToken: token };
  }

  return { message };
}

export type ResetPasswordState = { error?: string; success?: boolean };

export async function resetPasswordAction(
  _prev: ResetPasswordState,
  formData: FormData,
): Promise<ResetPasswordState> {
  const parsed = resetPasswordSchema.safeParse({
    token: formData.get("token"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.errors[0]?.message ?? "Invalid input" };
  }

  const ok = await resetPasswordWithToken(parsed.data.token, parsed.data.password);
  if (!ok) {
    return { error: "This reset link is invalid or expired." };
  }

  return { success: true };
}

export async function signOutAction() {
  await signOut({ redirectTo: "/" });
}

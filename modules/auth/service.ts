import { eq } from "drizzle-orm";

import { users } from "@/db/schema";
import { getDb } from "@/lib/db";
import { hashPassword } from "@/modules/auth/password";
import type { RegisterInput } from "@/modules/auth/schemas";

export class AuthError extends Error {
  constructor(
    message: string,
    readonly code: "EMAIL_TAKEN" | "USERNAME_TAKEN" | "INVALID" | "LOCKED",
  ) {
    super(message);
    this.name = "AuthError";
  }
}

export async function registerUser(input: RegisterInput) {
  const db = getDb();
  const passwordHash = await hashPassword(input.password);

  const existingEmail = await db.query.users.findFirst({
    where: eq(users.email, input.email.toLowerCase()),
  });
  if (existingEmail) {
    throw new AuthError("Email already registered", "EMAIL_TAKEN");
  }

  const existingUsername = await db.query.users.findFirst({
    where: eq(users.username, input.username),
  });
  if (existingUsername) {
    throw new AuthError("Username already taken", "USERNAME_TAKEN");
  }

  const [user] = await db
    .insert(users)
    .values({
      email: input.email.toLowerCase(),
      username: input.username,
      name: input.name ?? input.username,
      passwordHash,
    })
    .returning();

  return user;
}

export async function getUserByEmail(email: string) {
  const db = getDb();
  return db.query.users.findFirst({
    where: eq(users.email, email.toLowerCase()),
  });
}

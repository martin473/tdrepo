import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";

import { auth } from "@/auth";
import { users } from "@/db/schema";
import { getDb } from "@/lib/db";

export async function requireAdmin() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const user = await getDb().query.users.findFirst({
    where: eq(users.id, session.user.id),
    columns: { id: true, email: true, role: true, username: true },
  });

  if (!user || user.role !== "admin") {
    redirect("/");
  }

  return { session, user };
}

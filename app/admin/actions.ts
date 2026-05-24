"use server";

import { revalidatePath } from "next/cache";
import { and, eq, inArray } from "drizzle-orm";

import { adminAuditLogs, listings, users } from "@/db/schema";
import { requireAdmin } from "@/lib/admin";
import { getDb } from "@/lib/db";

async function logAdminAction(
  adminId: string,
  action: string,
  targetType: string,
  targetId: string,
) {
  await getDb().insert(adminAuditLogs).values({
    adminId,
    action,
    targetType,
    targetId,
  });
}

export async function forceUnpublishListingAction(listingId: string) {
  const { user } = await requireAdmin();
  const db = getDb();

  const [listing] = await db
    .select({ id: listings.id, title: listings.title })
    .from(listings)
    .where(eq(listings.id, listingId))
    .limit(1);

  if (!listing) {
    throw new Error("Listing not found");
  }

  await db
    .update(listings)
    .set({ status: "removed", visibility: "draft", updatedAt: new Date() })
    .where(eq(listings.id, listingId));

  await logAdminAction(user.id, "force_unpublish", "listing", listingId);
  revalidatePath("/admin/listings");
}

export async function banUserAction(userId: string) {
  const { user: admin } = await requireAdmin();
  const db = getDb();

  if (userId === admin.id) {
    throw new Error("You cannot ban yourself");
  }

  const [target] = await db
    .select({ id: users.id, role: users.role })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!target) {
    throw new Error("User not found");
  }

  if (target.role === "admin") {
    throw new Error("Cannot ban an admin");
  }

  await db
    .update(users)
    .set({ role: "buyer", updatedAt: new Date() })
    .where(eq(users.id, userId));

  const published = await db
    .select({ id: listings.id })
    .from(listings)
    .where(and(eq(listings.sellerId, userId), eq(listings.status, "published")));

  if (published.length > 0) {
    await db
      .update(listings)
      .set({ status: "removed", visibility: "draft", updatedAt: new Date() })
      .where(
        inArray(
          listings.id,
          published.map((l) => l.id),
        ),
      );
  }

  await logAdminAction(admin.id, "ban_user", "user", userId);
  revalidatePath("/admin/users");
  revalidatePath("/admin/listings");
}

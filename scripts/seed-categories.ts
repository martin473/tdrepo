import { categories } from "@/db/schema";
import { getDb, closeDb } from "@/lib/db";
import { MVP_CATEGORIES } from "@/db/seed/categories";

async function seedCategories() {
  const db = getDb();

  for (const category of MVP_CATEGORIES) {
    await db
      .insert(categories)
      .values(category)
      .onConflictDoNothing({ target: categories.slug });
  }

  console.log(`Seeded ${MVP_CATEGORIES.length} categories`);
  await closeDb();
}

seedCategories().catch((error) => {
  console.error(error);
  process.exit(1);
});

import fs from "node:fs";
import path from "node:path";

const APP_DIR = path.join(process.cwd(), "app");

function collectRoutes(dir: string, prefix = ""): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const routes: string[] = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    const segment = entry.name.replace(/^\((.+)\)$/, ""); // strip route groups

    if (entry.isDirectory()) {
      const nextPrefix = segment ? `${prefix}/${segment}` : prefix;
      routes.push(...collectRoutes(fullPath, nextPrefix));
      continue;
    }

    if (entry.name === "page.tsx" || entry.name === "page.ts") {
      routes.push(prefix || "/");
    }

    if (entry.name === "route.ts" || entry.name === "route.tsx") {
      routes.push(`${prefix}`.replace(/\/+/g, "/") || "/");
    }
  }

  return routes;
}

const routes = collectRoutes(APP_DIR).sort();

console.log("tdsite routes:\n");
for (const route of routes) {
  console.log(`  ${route}`);
}

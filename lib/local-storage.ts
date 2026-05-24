import fs from "node:fs/promises";
import path from "node:path";

import { getEnv } from "@/lib/env";

const STORAGE_DIR = path.join(process.cwd(), ".local-storage");

/** Use on-disk storage in local dev so MinIO/Docker is optional. */
export function useLocalStorage(): boolean {
  if (process.env.LOCAL_STORAGE === "true") return true;
  if (process.env.LOCAL_STORAGE === "false") return false;
  return getEnv().NODE_ENV !== "production";
}

function objectPath(key: string): string {
  const normalized = key.replace(/^\/+/, "");
  const resolved = path.resolve(STORAGE_DIR, normalized);
  if (!resolved.startsWith(path.resolve(STORAGE_DIR))) {
    throw new Error("Invalid storage key");
  }
  return resolved;
}

export async function putLocalObject(key: string, body: Buffer): Promise<void> {
  const filePath = objectPath(key);
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, body);
}

export async function getLocalObjectBuffer(key: string): Promise<Buffer> {
  return fs.readFile(objectPath(key));
}

export async function localObjectExists(key: string): Promise<boolean> {
  try {
    await fs.access(objectPath(key));
    return true;
  } catch {
    return false;
  }
}

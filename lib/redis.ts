import { createClient, type RedisClientType } from "redis";

import { getEnv } from "@/lib/env";

let client: RedisClientType | null = null;
let redisUnavailable = false;

type MemoryEntry = { value: string; expiresAt: number };
const memoryStore = new Map<string, MemoryEntry>();

function pruneMemoryStore(): void {
  const now = Date.now();
  for (const [key, entry] of memoryStore) {
    if (entry.expiresAt <= now) memoryStore.delete(key);
  }
}

function setMemoryJson(key: string, value: unknown, ttlSeconds: number): void {
  pruneMemoryStore();
  memoryStore.set(key, {
    value: JSON.stringify(value),
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
}

function getMemoryJson<T>(key: string): T | null {
  pruneMemoryStore();
  const entry = memoryStore.get(key);
  if (!entry || entry.expiresAt <= Date.now()) {
    memoryStore.delete(key);
    return null;
  }
  return JSON.parse(entry.value) as T;
}

function delMemoryKey(key: string): void {
  memoryStore.delete(key);
}

async function getRedisOptional(): Promise<RedisClientType | null> {
  if (redisUnavailable) return null;

  try {
    if (!client) {
      client = createClient({
        url: getEnv().REDIS_URL,
        socket: { connectTimeout: 2_000, reconnectStrategy: false },
      });
      await client.connect();
    }
    return client;
  } catch {
    redisUnavailable = true;
    if (client?.isOpen) {
      await client.quit().catch(() => undefined);
    }
    client = null;
    return null;
  }
}

/** Requires Redis — throws if unavailable. Use for write paths that must persist. */
export async function getRedis(): Promise<RedisClientType> {
  const redis = await getRedisOptional();
  if (!redis) {
    throw new Error("Redis is not available");
  }
  return redis;
}

export async function closeRedis(): Promise<void> {
  if (client?.isOpen) {
    await client.quit();
  }
  client = null;
  redisUnavailable = false;
}

export async function setJson(key: string, value: unknown, ttlSeconds: number): Promise<void> {
  const redis = await getRedisOptional();
  if (redis) {
    await redis.set(key, JSON.stringify(value), { EX: ttlSeconds });
    return;
  }

  setMemoryJson(key, value, ttlSeconds);
}

export async function getJson<T>(key: string): Promise<T | null> {
  const redis = await getRedisOptional();
  if (redis) {
    const raw = await redis.get(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  }

  return getMemoryJson<T>(key);
}

export async function delKey(key: string): Promise<void> {
  const redis = await getRedisOptional();
  if (redis) {
    await redis.del(key);
    return;
  }

  delMemoryKey(key);
}

export async function isRedisAvailable(): Promise<boolean> {
  return (await getRedisOptional()) !== null;
}

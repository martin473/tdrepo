import { createClient, type RedisClientType } from "redis";

import { getEnv } from "@/lib/env";

const MAX_ATTEMPTS = 5;
const WINDOW_SECONDS = 15 * 60;
const LOCKOUT_SECONDS = 30 * 60;

let redisClient: RedisClientType | null = null;
let redisUnavailable = false;

async function getRedisOptional(): Promise<RedisClientType | null> {
  if (redisUnavailable) return null;

  try {
    if (!redisClient) {
      redisClient = createClient({
        url: getEnv().REDIS_URL,
        socket: { connectTimeout: 2_000, reconnectStrategy: false },
      });
      await redisClient.connect();
    }
    return redisClient;
  } catch {
    redisUnavailable = true;
    if (redisClient?.isOpen) {
      await redisClient.quit().catch(() => undefined);
    }
    redisClient = null;
    return null;
  }
}

export async function closeRateLimitRedis(): Promise<void> {
  if (redisClient?.isOpen) {
    await redisClient.quit();
  }
  redisClient = null;
  redisUnavailable = false;
}

export async function recordFailedLogin(email: string): Promise<number> {
  const redis = await getRedisOptional();
  if (!redis) return 0;

  const key = `login:fail:${email.toLowerCase()}`;
  const count = await redis.incr(key);
  if (count === 1) {
    await redis.expire(key, WINDOW_SECONDS);
  }
  return count;
}

export async function clearFailedLogins(email: string): Promise<void> {
  const redis = await getRedisOptional();
  if (!redis) return;

  await redis.del(`login:fail:${email.toLowerCase()}`);
}

export async function isLoginLocked(email: string): Promise<boolean> {
  const redis = await getRedisOptional();
  if (!redis) return false;

  const lockKey = `login:lock:${email.toLowerCase()}`;
  const locked = await redis.get(lockKey);
  if (locked) return true;

  const failKey = `login:fail:${email.toLowerCase()}`;
  const count = Number(await redis.get(failKey));
  if (count >= MAX_ATTEMPTS) {
    await redis.set(lockKey, "1", { EX: LOCKOUT_SECONDS });
    return true;
  }
  return false;
}

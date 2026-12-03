import "server-only";
import { Redis } from "@upstash/redis";

/**
 * The few storage operations the game needs. Backed by Upstash Redis in
 * production and by an in-memory map on a developer's machine, so the app
 * runs locally with no setup.
 */
export interface Store {
  get<T>(key: string): Promise<T | null>;
  set(key: string, value: unknown, ttlSeconds?: number): Promise<void>;
  /** Sets only if the key is free. Returns true when it was set. */
  setIfAbsent(key: string, value: unknown, ttlSeconds?: number): Promise<boolean>;
  del(key: string): Promise<void>;
  /** Adds 1 and returns the new count. The expiry is set on the first increment. */
  incr(key: string, ttlSeconds: number): Promise<number>;
  /** Takes 1 back off a counter. A counter that reaches zero is removed. */
  decr(key: string): Promise<void>;
  hget<T>(key: string, field: string): Promise<T | null>;
  hset(key: string, field: string, value: unknown): Promise<void>;
  hdel(key: string, field: string): Promise<void>;
  /** Adds 1 to a whole-number field and returns the new count. */
  hincr(key: string, field: string): Promise<number>;
  hgetall<T>(key: string): Promise<Record<string, T>>;
  hmget<T>(key: string, fields: string[]): Promise<(T | null)[]>;
  zadd(key: string, score: number, member: string): Promise<void>;
  zrem(key: string, member: string): Promise<void>;
  /** Highest scores first. */
  ztop(key: string, count: number): Promise<{ member: string; score: number }[]>;
  /** Position from the top, 0-based. Null when absent. */
  zrank(key: string, member: string): Promise<number | null>;
  zcard(key: string): Promise<number>;
}

/**
 * Every key is namespaced. The game can then share a Redis database without
 * colliding with anything else in it, and test players created on a developer's
 * machine or a preview deployment never land on the live high-score table.
 */
const NAMESPACE = process.env.VERCEL_ENV === "production" ? "rr:" : "rr-dev:";
const k = (key: string): string => NAMESPACE + key;

function upstash(url: string, token: string): Store {
  const redis = new Redis({ url, token });
  return {
    get: <T>(key: string) => redis.get<T>(k(key)),
    async set(key, value, ttlSeconds) {
      if (ttlSeconds) await redis.set(k(key), value, { ex: ttlSeconds });
      else await redis.set(k(key), value);
    },
    async setIfAbsent(key, value, ttlSeconds) {
      const out = ttlSeconds
        ? await redis.set(k(key), value, { nx: true, ex: ttlSeconds })
        : await redis.set(k(key), value, { nx: true });
      return out === "OK";
    },
    async del(key) {
      await redis.del(k(key));
    },
    async incr(key, ttlSeconds) {
      const count = await redis.incr(k(key));
      if (count === 1) await redis.expire(k(key), ttlSeconds);
      return count;
    },
    async decr(key) {
      // A counter that expired in the meantime would come back as -1 with no expiry, so clear it.
      if ((await redis.decr(k(key))) <= 0) await redis.del(k(key));
    },
    hget: <T>(key: string, field: string) => redis.hget<T>(k(key), field),
    async hset(key, field, value) {
      await redis.hset(k(key), { [field]: value });
    },
    async hdel(key, field) {
      await redis.hdel(k(key), field);
    },
    hincr: (key, field) => redis.hincrby(k(key), field, 1),
    async hgetall<T>(key: string) {
      return ((await redis.hgetall(k(key))) ?? {}) as Record<string, T>;
    },
    async hmget<T>(key: string, fields: string[]) {
      if (fields.length === 0) return [];
      const found = (await redis.hmget(k(key), ...fields)) as Record<string, T> | null;
      return fields.map((f) => found?.[f] ?? null);
    },
    async zadd(key, score, member) {
      await redis.zadd(k(key), { score, member });
    },
    async zrem(key, member) {
      await redis.zrem(k(key), member);
    },
    async ztop(key, count) {
      const flat = (await redis.zrange(k(key), 0, count - 1, { rev: true, withScores: true })) as (string | number)[];
      const out: { member: string; score: number }[] = [];
      for (let i = 0; i < flat.length; i += 2) out.push({ member: String(flat[i]), score: Number(flat[i + 1]) });
      return out;
    },
    zrank: (key, member) => redis.zrevrank(k(key), member),
    zcard: (key) => redis.zcard(k(key)),
  };
}

interface MemoryEntry {
  value: unknown;
  expires: number | null;
}

function memory(): Store {
  const data = new Map<string, MemoryEntry>();
  const live = (key: string): MemoryEntry | undefined => {
    const entry = data.get(key);
    if (entry && entry.expires !== null && entry.expires < Date.now()) {
      data.delete(key);
      return undefined;
    }
    return entry;
  };
  const put = (key: string, value: unknown, ttlSeconds?: number) =>
    data.set(key, { value, expires: ttlSeconds ? Date.now() + ttlSeconds * 1000 : null });
  const hash = (key: string) => (live(key)?.value ?? {}) as Record<string, unknown>;
  const zset = (key: string) => (live(key)?.value ?? {}) as Record<string, number>;
  const ranked = (key: string) =>
    Object.entries(zset(key))
      .map(([member, score]) => ({ member, score }))
      .sort((a, b) => b.score - a.score || (a.member < b.member ? 1 : -1));
  // Values round-trip through JSON so callers cannot share object references,
  // which is how the real store behaves.
  const copy = <T>(v: unknown): T => (v === undefined ? (null as T) : (JSON.parse(JSON.stringify(v)) as T));
  return {
    async get<T>(key: string) {
      const entry = live(key);
      return entry ? copy<T>(entry.value) : null;
    },
    async set(key, value, ttlSeconds) {
      put(key, copy(value), ttlSeconds);
    },
    async setIfAbsent(key, value, ttlSeconds) {
      if (live(key)) return false;
      put(key, copy(value), ttlSeconds);
      return true;
    },
    async del(key) {
      data.delete(key);
    },
    async incr(key, ttlSeconds) {
      const entry = live(key);
      const count = ((entry?.value as number) ?? 0) + 1;
      data.set(key, { value: count, expires: entry?.expires ?? Date.now() + ttlSeconds * 1000 });
      return count;
    },
    async decr(key) {
      const entry = live(key);
      const count = ((entry?.value as number) ?? 0) - 1;
      if (!entry || count <= 0) data.delete(key);
      else data.set(key, { ...entry, value: count });
    },
    async hget<T>(key: string, field: string) {
      const v = hash(key)[field];
      return v === undefined ? null : copy<T>(v);
    },
    async hset(key, field, value) {
      put(key, { ...hash(key), [field]: copy(value) });
    },
    async hdel(key, field) {
      const rest = { ...hash(key) };
      delete rest[field];
      put(key, rest);
    },
    async hincr(key, field) {
      const count = (Number(hash(key)[field]) || 0) + 1;
      put(key, { ...hash(key), [field]: count });
      return count;
    },
    async hgetall<T>(key: string) {
      return copy<Record<string, T>>(hash(key));
    },
    async hmget<T>(key: string, fields: string[]) {
      const h = hash(key);
      return fields.map((f) => (h[f] === undefined ? null : copy<T>(h[f])));
    },
    async zadd(key, score, member) {
      put(key, { ...zset(key), [member]: score });
    },
    async zrem(key, member) {
      const rest = { ...zset(key) };
      delete rest[member];
      put(key, rest);
    },
    async ztop(key, count) {
      return ranked(key).slice(0, count);
    },
    async zrank(key, member) {
      const at = ranked(key).findIndex((e) => e.member === member);
      return at < 0 ? null : at;
    },
    async zcard(key) {
      return Object.keys(zset(key)).length;
    },
  };
}

const globalForStore = globalThis as unknown as { __rrStore?: Store };

export class StoreNotConfigured extends Error {
  constructor() {
    super("Storage is not configured. Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN.");
  }
}

export function getStore(): Store {
  if (globalForStore.__rrStore) return globalForStore.__rrStore;
  const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
  if (url && token) {
    globalForStore.__rrStore = upstash(url, token);
  } else if (process.env.VERCEL) {
    // On a deployed serverless host, memory would lose every score between requests.
    throw new StoreNotConfigured();
  } else {
    console.warn("[runtime-rush] No Redis configured: using in-memory storage. Data resets on restart.");
    globalForStore.__rrStore = memory();
  }
  return globalForStore.__rrStore;
}

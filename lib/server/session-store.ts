import { Redis } from "@upstash/redis";
import { LIMITS } from "@/lib/shared/constants";
import type { ActiveSession } from "@/lib/shared/types";
import { getServerConfig } from "./env";
import { AppError } from "./errors";

export type UsageLedgerSnapshot = {
  totalAttempts: number;
  sttCalls: number;
  sttSeconds: number;
  roleplayCalls: number;
  evalCalls: number;
  ttsCalls: number;
  ttsChars: number;
  llmInputTokens: number;
  llmOutputTokens: number;
  estimatedInr: number;
};

export interface SessionStore {
  getSession(id: string): Promise<ActiveSession | null>;
  saveSession(session: ActiveSession, ttlSeconds?: number): Promise<void>;
  deleteSession(id: string): Promise<void>;
  acquireLock(
    sessionId: string,
    ownerToken: string,
    ttlSeconds?: number
  ): Promise<boolean>;
  releaseLock(sessionId: string, ownerToken: string): Promise<void>;
  getIdempotent<T>(key: string): Promise<T | null>;
  setIdempotent<T>(key: string, value: T, ttlSeconds?: number): Promise<void>;
  incrementCounter(key: string, ttlSeconds?: number): Promise<number>;
  incrementFloat(key: string, delta: number, ttlSeconds?: number): Promise<number>;
  getUsageSnapshot(): Promise<UsageLedgerSnapshot>;
  addUsage(fields: Partial<UsageLedgerSnapshot>): Promise<void>;
}

const PREFIX = "fs:v1:";

class UpstashSessionStore implements SessionStore {
  private readonly redis: Redis;

  constructor(url: string, token: string) {
    this.redis = new Redis({ url, token });
  }

  async getSession(id: string): Promise<ActiveSession | null> {
    return (await this.redis.get<ActiveSession>(`${PREFIX}session:${id}`)) ?? null;
  }

  async saveSession(
    session: ActiveSession,
    ttlSeconds = LIMITS.SESSION_TTL_SECONDS
  ): Promise<void> {
    await this.redis.set(`${PREFIX}session:${session.id}`, session, {
      ex: ttlSeconds,
    });
  }

  async deleteSession(id: string): Promise<void> {
    await this.redis.del(`${PREFIX}session:${id}`, `${PREFIX}lock:${id}`);
  }

  async acquireLock(
    sessionId: string,
    ownerToken: string,
    ttlSeconds = LIMITS.LOCK_TTL_SECONDS
  ): Promise<boolean> {
    const result = await this.redis.set(
      `${PREFIX}lock:${sessionId}`,
      ownerToken,
      { nx: true, ex: ttlSeconds }
    );
    return result === "OK";
  }

  async releaseLock(sessionId: string, ownerToken: string): Promise<void> {
    const key = `${PREFIX}lock:${sessionId}`;
    const script =
      "if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) else return 0 end";
    await this.redis.eval(script, [key], [ownerToken]);
  }

  async getIdempotent<T>(key: string): Promise<T | null> {
    return (await this.redis.get<T>(`${PREFIX}idem:${key}`)) ?? null;
  }

  async setIdempotent<T>(
    key: string,
    value: T,
    ttlSeconds = LIMITS.SESSION_TTL_SECONDS
  ): Promise<void> {
    await this.redis.set(`${PREFIX}idem:${key}`, value, { ex: ttlSeconds });
  }

  async incrementCounter(key: string, ttlSeconds?: number): Promise<number> {
    const fullKey = `${PREFIX}cnt:${key}`;
    const val = await this.redis.incr(fullKey);
    if (val === 1 && ttlSeconds) {
      await this.redis.expire(fullKey, ttlSeconds);
    }
    return val;
  }

  async incrementFloat(
    key: string,
    delta: number,
    ttlSeconds?: number
  ): Promise<number> {
    const fullKey = `${PREFIX}flt:${key}`;
    const val = await this.redis.incrbyfloat(fullKey, delta);
    if (ttlSeconds) {
      await this.redis.expire(fullKey, ttlSeconds);
    }
    return Number(val);
  }

  async getUsageSnapshot(): Promise<UsageLedgerSnapshot> {
    const data =
      (await this.redis.hgetall<Record<string, string | number>>(
        `${PREFIX}ledger`
      )) || {};
    return {
      totalAttempts: Number(data.totalAttempts || 0),
      sttCalls: Number(data.sttCalls || 0),
      sttSeconds: Number(data.sttSeconds || 0),
      roleplayCalls: Number(data.roleplayCalls || 0),
      evalCalls: Number(data.evalCalls || 0),
      ttsCalls: Number(data.ttsCalls || 0),
      ttsChars: Number(data.ttsChars || 0),
      llmInputTokens: Number(data.llmInputTokens || 0),
      llmOutputTokens: Number(data.llmOutputTokens || 0),
      estimatedInr: Number(data.estimatedInr || 0),
    };
  }

  async addUsage(fields: Partial<UsageLedgerSnapshot>): Promise<void> {
    const pipe = this.redis.pipeline();
    for (const [k, v] of Object.entries(fields)) {
      if (typeof v === "number" && v !== 0) {
        if (k === "estimatedInr" || k === "sttSeconds") {
          pipe.hincrbyfloat(`${PREFIX}ledger`, k, v);
        } else {
          pipe.hincrby(`${PREFIX}ledger`, k, Math.round(v));
        }
      }
    }
    await pipe.exec();
  }
}

type MemoryEntry<T> = { value: T; expiresAt: number | null };

class DevMemorySessionStore implements SessionStore {
  private readonly sessions = new Map<string, MemoryEntry<ActiveSession>>();
  private readonly locks = new Map<string, MemoryEntry<string>>();
  private readonly idempotency = new Map<string, MemoryEntry<unknown>>();
  private readonly counters = new Map<string, MemoryEntry<number>>();
  private readonly ledger: UsageLedgerSnapshot = {
    totalAttempts: 0,
    sttCalls: 0,
    sttSeconds: 0,
    roleplayCalls: 0,
    evalCalls: 0,
    ttsCalls: 0,
    ttsChars: 0,
    llmInputTokens: 0,
    llmOutputTokens: 0,
    estimatedInr: 0,
  };

  private isExpired(entry?: MemoryEntry<unknown>): boolean {
    if (!entry) return true;
    return entry.expiresAt !== null && Date.now() > entry.expiresAt;
  }

  async getSession(id: string): Promise<ActiveSession | null> {
    const entry = this.sessions.get(id);
    if (!entry || this.isExpired(entry)) {
      this.sessions.delete(id);
      return null;
    }
    return structuredClone(entry.value);
  }

  async saveSession(
    session: ActiveSession,
    ttlSeconds = LIMITS.SESSION_TTL_SECONDS
  ): Promise<void> {
    this.sessions.set(session.id, {
      value: structuredClone(session),
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  }

  async deleteSession(id: string): Promise<void> {
    this.sessions.delete(id);
    this.locks.delete(id);
  }

  async acquireLock(
    sessionId: string,
    ownerToken: string,
    ttlSeconds = LIMITS.LOCK_TTL_SECONDS
  ): Promise<boolean> {
    const existing = this.locks.get(sessionId);
    if (existing && !this.isExpired(existing)) {
      return false;
    }
    this.locks.set(sessionId, {
      value: ownerToken,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
    return true;
  }

  async releaseLock(sessionId: string, ownerToken: string): Promise<void> {
    const existing = this.locks.get(sessionId);
    if (existing && existing.value === ownerToken) {
      this.locks.delete(sessionId);
    }
  }

  async getIdempotent<T>(key: string): Promise<T | null> {
    const entry = this.idempotency.get(key);
    if (!entry || this.isExpired(entry)) {
      this.idempotency.delete(key);
      return null;
    }
    return structuredClone(entry.value) as T;
  }

  async setIdempotent<T>(
    key: string,
    value: T,
    ttlSeconds = LIMITS.SESSION_TTL_SECONDS
  ): Promise<void> {
    this.idempotency.set(key, {
      value: structuredClone(value),
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  }

  async incrementCounter(key: string, ttlSeconds?: number): Promise<number> {
    const entry = this.counters.get(key);
    if (!entry || this.isExpired(entry)) {
      this.counters.set(key, {
        value: 1,
        expiresAt: ttlSeconds ? Date.now() + ttlSeconds * 1000 : null,
      });
      return 1;
    }
    entry.value += 1;
    return entry.value;
  }

  async incrementFloat(
    key: string,
    delta: number,
    ttlSeconds?: number
  ): Promise<number> {
    const entry = this.counters.get(key);
    if (!entry || this.isExpired(entry)) {
      this.counters.set(key, {
        value: delta,
        expiresAt: ttlSeconds ? Date.now() + ttlSeconds * 1000 : null,
      });
      return delta;
    }
    entry.value += delta;
    return entry.value;
  }

  async getUsageSnapshot(): Promise<UsageLedgerSnapshot> {
    return { ...this.ledger };
  }

  async addUsage(fields: Partial<UsageLedgerSnapshot>): Promise<void> {
    for (const key of Object.keys(fields) as Array<keyof UsageLedgerSnapshot>) {
      const val = fields[key];
      if (typeof val === "number") {
        this.ledger[key] += val;
      }
    }
  }
}

const globalForStore = globalThis as unknown as {
  __firstshiftStore?: SessionStore;
};

export function getSessionStore(): SessionStore {
  if (globalForStore.__firstshiftStore) {
    return globalForStore.__firstshiftStore;
  }

  const cfg = getServerConfig();
  if (cfg.storeMode === "upstash") {
    if (!cfg.upstashUrl || !cfg.upstashToken) {
      throw new AppError(
        503,
        "STORE_UNAVAILABLE",
        "Session storage is not configured. Please try again later.",
        false
      );
    }
    globalForStore.__firstshiftStore = new UpstashSessionStore(
      cfg.upstashUrl,
      cfg.upstashToken
    );
    return globalForStore.__firstshiftStore;
  }

  if (cfg.isProduction && cfg.sarvamMode === "live") {
    throw new AppError(
      503,
      "STORE_UNAVAILABLE",
      "Production live mode requires Redis session storage.",
      false
    );
  }

  globalForStore.__firstshiftStore = new DevMemorySessionStore();
  return globalForStore.__firstshiftStore;
}

export function resetMemoryStoreForTests(): void {
  globalForStore.__firstshiftStore = new DevMemorySessionStore();
}

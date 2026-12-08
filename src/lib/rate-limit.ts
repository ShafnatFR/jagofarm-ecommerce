/**
 * Rate limiter in-memory (sliding window) untuk route /api/*.
 *
 * Dipakai dari `src/proxy.ts`, jadi modul ini hanya boleh memakai API Web
 * (tidak ada `fs`/`crypto` Node, tidak ada Prisma).
 *
 * Batasan yang perlu diketahui:
 * - State hidup per instance Edge: pada deployment multi-instance, limit efektif
 *   menjadi limit x jumlah instance. Untuk limit ketat lintas instance, ganti
 *   penyimpanannya ke Redis/Upstash dengan antarmuka yang sama.
 * - Tidak ada jaminan urutan atomik, tapi cukup untuk membendung brute force
 *   dan scraping ringan.
 */

export interface RateLimitRule {
  /** Jumlah maksimum request dalam satu window. */
  limit: number;
  /** Panjang window dalam milidetik. */
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  /** Detik sampai kuota tersedia lagi (untuk header Retry-After). */
  retryAfterSeconds: number;
  resetAt: number;
}

interface Bucket {
  hits: number[];
}

const buckets = new Map<string, Bucket>();

/** Bersihkan bucket lama supaya memori tidak tumbuh tanpa batas. */
const MAX_BUCKETS = 10_000;

function prune(now: number, maxWindowMs: number) {
  if (buckets.size <= MAX_BUCKETS) return;
  for (const [key, bucket] of buckets) {
    const last = bucket.hits[bucket.hits.length - 1] ?? 0;
    if (now - last > maxWindowMs) buckets.delete(key);
  }
  if (buckets.size > MAX_BUCKETS) {
    const overflow = buckets.size - MAX_BUCKETS;
    let removed = 0;
    for (const key of buckets.keys()) {
      buckets.delete(key);
      if (++removed >= overflow) break;
    }
  }
}

/** Aturan per pola path. Urutan penting: pola pertama yang cocok dipakai. */
export const RATE_LIMIT_RULES: Array<{ pattern: RegExp; rule: RateLimitRule }> = [
  { pattern: /^\/api\/auth\/(register|forgot-password|reset-password)$/, rule: { limit: 5, windowMs: 60_000 } },
  { pattern: /^\/api\/contact$/, rule: { limit: 5, windowMs: 60_000 } },
  { pattern: /^\/api\/consultation\/ticket$/, rule: { limit: 5, windowMs: 60_000 } },
  { pattern: /^\/api\/consultation\/ticket\//, rule: { limit: 120, windowMs: 60_000 } },
  { pattern: /^\/api\/payments\/webhook(\/|$)/, rule: { limit: 100, windowMs: 60_000 } },
  { pattern: /^\/api\/admin\//, rule: { limit: 120, windowMs: 60_000 } },
  { pattern: /^\/api\/(cart|orders)\//, rule: { limit: 60, windowMs: 60_000 } },
  { pattern: /^\/api\/(cart|orders)$/, rule: { limit: 60, windowMs: 60_000 } },
  { pattern: /^\/api\/reviews$/, rule: { limit: 30, windowMs: 60_000 } },
  { pattern: /^\/api\/products(\/|$)/, rule: { limit: 120, windowMs: 60_000 } },
  { pattern: /^\/api\//, rule: { limit: 120, windowMs: 60_000 } },
];

/** Di luar produksi limit dilonggarkan agar pengembangan tidak terhambat. */
const DEV_MULTIPLIER = 10;

export function resolveRule(
  pathname: string
): { rule: RateLimitRule; pattern: string } | null {
  for (const entry of RATE_LIMIT_RULES) {
    if (entry.pattern.test(pathname)) {
      const isDev = process.env.NODE_ENV !== "production";
      return {
        rule: {
          limit: entry.rule.limit * (isDev ? DEV_MULTIPLIER : 1),
          windowMs: entry.rule.windowMs,
        },
        pattern: entry.pattern.source,
      };
    }
  }
  return null;
}

/**
 * Catat satu hit untuk `key` dan kembalikan status kuota.
 * `key` sebaiknya berisi identitas pemanggil (IP) + path agar tidak saling
 * memakan kuota antar endpoint.
 */
export function consume(key: string, rule: RateLimitRule): RateLimitResult {
  const now = Date.now();
  const windowStart = now - rule.windowMs;
  prune(now, rule.windowMs);

  const bucket = buckets.get(key) ?? { hits: [] };
  bucket.hits = bucket.hits.filter((timestamp) => timestamp > windowStart);

  const allowed = bucket.hits.length < rule.limit;
  if (allowed) bucket.hits.push(now);
  buckets.set(key, bucket);

  const oldest = bucket.hits[0] ?? now;
  const resetAt = oldest + rule.windowMs;

  return {
    allowed,
    limit: rule.limit,
    remaining: Math.max(0, rule.limit - bucket.hits.length),
    retryAfterSeconds: allowed ? 0 : Math.max(1, Math.ceil((resetAt - now) / 1000)),
    resetAt,
  };
}

/** Ambil IP klien untuk rate limiting. */
export function getClientIp(headers: Headers): string {
  const real = headers.get("x-real-ip") || headers.get("cf-connecting-ip");
  if (real) return real.trim();

  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded.split(",").map((p) => p.trim()).filter(Boolean);
    if (parts.length > 0) return parts[parts.length - 1];
  }

  return "unknown";
}

/** Hanya untuk test: kosongkan semua bucket. */
export function resetRateLimitBuckets() {
  buckets.clear();
}

/** Varian async dengan backend Upstash bila dikonfigurasi. */
export async function consumeAsync(key: string, rule: RateLimitRule): Promise<RateLimitResult> {
  const url = (process.env.UPSTASH_REDIS_REST_URL ?? "").trim();
  const token = (process.env.UPSTASH_REDIS_REST_TOKEN ?? "").trim();
  if (!url || !token) return consume(key, rule);
  try {
    const windowS = Math.max(1, Math.ceil(rule.windowMs / 1000));
    const rkey = `rl:${key}`;
    const res = await fetch(`${url.replace(/\/$/, "")}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify([["INCR", rkey], ["EXPIRE", rkey, windowS, "NX"], ["TTL", rkey]]),
    });
    if (!res.ok) return consume(key, rule);
    const data = (await res.json()) as Array<{ result: number }>;
    const count = Number(data?.[0]?.result ?? 1);
    const ttl = Number(data?.[2]?.result ?? windowS);
    const allowed = count <= rule.limit;
    const now = Date.now();
    return {
      allowed,
      limit: rule.limit,
      remaining: Math.max(0, rule.limit - count),
      retryAfterSeconds: allowed ? 0 : Math.max(1, ttl),
      resetAt: now + Math.max(1, ttl) * 1000,
    };
  } catch {
    return consume(key, rule);
  }
}

// ── Rate limiter auth login (TASK-002): fixed window per key ──

interface LoginEntry {
  count: number;
  resetAt: number;
}

const loginStore = new Map<string, LoginEntry>();

/**
 * Catat satu hit untuk `key` (contoh: ip+email). Mengembalikan {allowed, retryAfterSec}.
 * Bersihkan entri kedaluwarsa setiap pemanggilan.
 */
export function hit(key: string, limit = 5, windowMs = 15 * 60 * 1000): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();

  for (const [k, entry] of loginStore) {
    if (now >= entry.resetAt) loginStore.delete(k);
  }

  const entry = loginStore.get(key);
  if (!entry || now >= entry.resetAt) {
    loginStore.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }

  entry.count++;
  if (entry.count > limit) {
    return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)) };
  }
  return { allowed: true, retryAfterSec: 0 };
}

/** Hanya untuk test: kosongkan semua entri login. */
export function resetRateLimitStore(): void {
  loginStore.clear();
}

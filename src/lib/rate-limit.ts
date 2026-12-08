import { NextResponse } from "next/server";

type BucketEntry = {
  count: number;
  resetAt: number;
};

type GlobalRateLimitStore = {
  buckets: Map<string, BucketEntry>;
};

declare global {
  var novaRateLimitStore: GlobalRateLimitStore | undefined;
}

const store: GlobalRateLimitStore = globalThis.novaRateLimitStore ?? {
  buckets: new Map<string, BucketEntry>(),
};

globalThis.novaRateLimitStore = store;

function pruneExpired(now: number) {
  if (store.buckets.size < 1000) return;
  for (const [key, entry] of store.buckets.entries()) {
    if (entry.resetAt <= now) {
      store.buckets.delete(key);
    }
  }
}

export function getClientIpFromHeaders(headerSource: Headers): string {
  const forwarded = headerSource.get("x-forwarded-for");
  if (forwarded) {
    const firstIp = forwarded.split(",")[0]?.trim();
    if (firstIp) return firstIp;
  }
  const realIp = headerSource.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown";
}

export function checkRateLimit(params: {
  key: string;
  limit: number;
  windowMs: number;
}): {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  pruneExpired(now);

  const existing = store.buckets.get(params.key);
  if (!existing || existing.resetAt <= now) {
    store.buckets.set(params.key, {
      count: 1,
      resetAt: now + params.windowMs,
    });
    return {
      allowed: true,
      remaining: Math.max(0, params.limit - 1),
      retryAfterSeconds: Math.ceil(params.windowMs / 1000),
    };
  }

  if (existing.count >= params.limit) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((existing.resetAt - now) / 1000)
    );
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, params.limit - existing.count),
    retryAfterSeconds: Math.max(
      1,
      Math.ceil((existing.resetAt - now) / 1000)
    ),
  };
}

export function rateLimitExceededResponse(
  retryAfterSeconds: number,
  message = "Too many requests. Please wait a moment before trying again."
): NextResponse {
  return NextResponse.json(
    { error: message },
    {
      status: 429,
      headers: {
        "Retry-After": String(retryAfterSeconds),
        "X-RateLimit-Remaining": "0",
      },
    }
  );
}

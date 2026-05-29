import Redis from 'ioredis';
import { createHash } from 'crypto';

let _client: Redis | null = null;

function getClient(): Redis {
  if (!_client) {
    const url = process.env['REDIS_URL'] ?? 'redis://localhost:6379';
    const isUpstash = url.includes('upstash.io');

    _client = new Redis(url, {
      maxRetriesPerRequest: 2,
      enableReadyCheck: false,
      lazyConnect: true,
      ...(isUpstash ? {
        tls: {
          rejectUnauthorized: false,
        },
      } : {}),
    });

    _client.on('error', (err: Error) => {
      console.error('[redis] connection error:', err.message);
    });

    _client.on('connect', () => {
      console.log('[redis] connected');
    });

    // Eager connect — don't wait for first request
    _client.connect().catch(() => {
      // Already connecting or connected — ignore
    });
  }
  return _client;
}

export async function get(key: string): Promise<string | null> {
  try {
    return await getClient().get(key);
  } catch {
    return null;
  }
}

export async function set(key: string, value: string, ttlSeconds: number): Promise<void> {
  try {
    await getClient().set(key, value, 'EX', ttlSeconds);
  } catch {
    // Non-critical — cache miss is fine
  }
}

export async function del(key: string): Promise<void> {
  try {
    await getClient().del(key);
  } catch {
    // Ignore
  }
}

export async function delPattern(pattern: string): Promise<void> {
  try {
    const client = getClient();
    const keys = await client.keys(pattern);
    if (keys.length > 0) {
      await client.del(...keys);
    }
  } catch {
    // Non-critical
  }
}

export function hashKey(parts: string[]): string {
  return createHash('sha256')
    .update(parts.join('|'))
    .digest('hex')
    .slice(0, 16);
}

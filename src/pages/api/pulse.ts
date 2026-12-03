import type { APIRoute } from 'astro';
import { getSecret } from 'astro:env/server';
import { PULSE_WINDOW_MS, parsePulseSnapshot, parseSleepSnapshot, type PulseSnapshot } from '../../data/pulse';

export const prerender = false;

const key = 'portfolio:ringconn:latest:v1';
const historyKey = `{${key}}:history:v1`;
const historyLimit = 48;
const sleepKey = 'portfolio:ringconn:sleep:latest:v1';
const headers = { 'Cache-Control': 'no-store', 'Vercel-CDN-Cache-Control': 'no-store' };
const empty = { history: [], wakeAt: null };

function redisConnection() {
  const url = getSecret('UPSTASH_REDIS_REST_URL')?.trim();
  const token = getSecret('UPSTASH_REDIS_REST_READ_ONLY_TOKEN')?.trim();
  if (url && token) return { url, token };
}

function parseStoredSnapshot<T>(value: unknown, parse: (parsed: unknown) => T | undefined) {
  if (typeof value !== 'string') return;
  try {
    return parse(JSON.parse(value));
  } catch {
    return;
  }
}

async function readSnapshots({ url, token }: NonNullable<ReturnType<typeof redisConnection>>) {
  const result = await fetch(new URL('/pipeline', url), {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify([['GET', key], ['ZRANGE', historyKey, -historyLimit, -1], ['GET', sleepKey]]),
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(3_000),
  });
  if (!result.ok) throw new Error('Redis request failed');

  const payload: unknown = await result.json();
  if (!Array.isArray(payload) || payload.length !== 3 ||
      !payload.every((entry) => entry && typeof entry === 'object' && 'result' in entry) ||
      !Array.isArray(payload[1].result)) {
    throw new Error('Redis returned an invalid response');
  }

  const snapshots = new Map<string, PulseSnapshot>();
  for (const member of payload[1].result) {
    if (typeof member !== 'string' || member[24] !== '|') continue;
    const snapshot = parseStoredSnapshot(member.slice(25), parsePulseSnapshot);
    if (snapshot?.measuredAt === member.slice(0, 24)) snapshots.set(snapshot.measuredAt, snapshot);
  }

  // Keep the pre-upgrade record visible and tolerate a write between the pipelined reads.
  const latest = parseStoredSnapshot(payload[0].result, parsePulseSnapshot);
  if (latest) snapshots.set(latest.measuredAt, latest);
  const now = Date.now();
  const history = [...snapshots.values()]
    .filter(({ measuredAt }) => {
      const time = Date.parse(measuredAt);
      return now - PULSE_WINDOW_MS <= time && time <= now;
    })
    .sort((a, b) => Date.parse(a.measuredAt) - Date.parse(b.measuredAt))
    .slice(-historyLimit);
  const sleep = parseStoredSnapshot(payload[2].result, parseSleepSnapshot);
  const wakeTime = sleep?.wakeAt ? Date.parse(sleep.wakeAt) : undefined;
  const wakeAt = wakeTime !== undefined && wakeTime <= now
    ? new Date(Math.floor(wakeTime / 60_000) * 60_000).toISOString()
    : null;
  return { history, wakeAt };
}

export const GET: APIRoute = async () => {
  const redis = redisConnection();
  if (!redis) return Response.json(empty, { headers });

  try {
    return Response.json(await readSnapshots(redis), { headers });
  } catch {
    return Response.json(empty, { status: 503, headers });
  }
};

export const ALL: APIRoute = () => new Response(null, { status: 405, headers: { ...headers, Allow: 'GET' } });

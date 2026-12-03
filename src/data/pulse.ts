export type PulseTempo = 'slow' | 'steady' | 'fast';
export const PULSE_WINDOW_MS = 3 * 60 * 60_000;

export type PulseSnapshot = {
  tempo: PulseTempo;
  measuredAt: string;
  bpm?: number;
};

export type SleepSnapshot = {
  state: 'awake' | 'asleep';
  measuredAt: string;
  wakeAt?: string;
};

const isoTimestamp = /^(\d{4}-\d{2}-\d{2})T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,9})?(?:Z|[+-]\d{2}:\d{2})$/;

export function parseTimestamp(value: unknown): string | undefined {
  if (typeof value !== 'string') return;
  const day = isoTimestamp.exec(value)?.[1];
  if (!day) return;

  const midnight = new Date(`${day}T00:00:00Z`);
  if (!Number.isFinite(midnight.getTime()) || midnight.toISOString().slice(0, 10) !== day) return;

  const parsed = new Date(value);
  if (!Number.isFinite(parsed.getTime())) return;
  const utc = parsed.toISOString();
  if (utc.length === 24) return utc;
}

export function parsePulseSnapshot(value: unknown): PulseSnapshot | undefined {
  if (!value || typeof value !== 'object' || !('tempo' in value) || !('measuredAt' in value)) return;
  const { tempo } = value;
  if (tempo !== 'slow' && tempo !== 'steady' && tempo !== 'fast') return;
  const measuredAt = parseTimestamp(value.measuredAt);
  if (!measuredAt) return;
  const bpm = 'bpm' in value ? value.bpm : undefined;
  if (typeof bpm === 'number' && Number.isInteger(bpm) && bpm >= 30 && bpm <= 220) {
    return { tempo, measuredAt, bpm };
  }
  return { tempo, measuredAt };
}

export function parseSleepSnapshot(value: unknown): SleepSnapshot | undefined {
  if (!value || typeof value !== 'object' || !('state' in value) || !('measuredAt' in value)) return;
  const { state } = value;
  if (state !== 'awake' && state !== 'asleep') return;
  const measuredAt = parseTimestamp(value.measuredAt);
  if (!measuredAt) return;
  const wakeAt = 'wakeAt' in value ? parseTimestamp(value.wakeAt) : undefined;
  if (wakeAt && wakeAt <= measuredAt) return { state, measuredAt, wakeAt };
  return { state, measuredAt };
}

export function parsePulseHistory(value: unknown): PulseSnapshot[] | undefined {
  if (!value || typeof value !== 'object' || !('history' in value) || !Array.isArray(value.history)) return;
  const byTime = new Map<string, PulseSnapshot>();
  for (const record of value.history) {
    const snapshot = parsePulseSnapshot(record);
    if (snapshot) byTime.set(snapshot.measuredAt, snapshot);
  }
  return [...byTime.values()].sort((first, second) => first.measuredAt.localeCompare(second.measuredAt));
}

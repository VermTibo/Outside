import { restoreProgress, XP_REWARDS, type Progress } from './progression';

export type RewardKind = keyof typeof XP_REWARDS;
export type RewardEvent = { id: string; kind: RewardKind; day: string; occurredAt: string; offsetMinutes: number };
export type ProgressCache = { version: 1; confirmed: Progress; pending: RewardEvent[]; legacy: Progress | null };
type Storage = { getItem: (key: string) => Promise<string | null>; setItem: (key: string, value: string) => Promise<void> };
export const progressKey = (userId: string) => `outside.progress.account.${userId}`;
const legacyKey = 'outside.progress.v1';
const legacyOwnerKey = 'outside.progress.legacy-owner';

export function visibleProgress(cache: ProgressCache): Progress {
  const progress = { ...cache.confirmed };
  const seen = new Set<string>();
  for (const kind of ['photo', 'quiz', 'evening'] as const) {
    if (progress[`${kind}Day`]) seen.add(`${kind}:${progress[`${kind}Day`]}`);
  }
  for (const event of cache.pending) {
    const key = `${event.kind}:${event.day}`;
    if (event.kind !== 'break' && seen.has(key)) continue;
    progress.xp += XP_REWARDS[event.kind];
    if (event.kind !== 'break') {
      seen.add(key);
      const field = `${event.kind}Day` as const;
      const dayNumber = (day: string) => day.split('-').reduce((n, part) => n * 100 + Number(part), 0);
      if (!progress[field] || dayNumber(event.day) > dayNumber(progress[field])) progress[field] = event.day;
    }
  }
  return progress;
}

export function confirmProgress(cache: ProgressCache, confirmed: Progress, sent: RewardEvent[]): ProgressCache {
  const acknowledged = new Set(sent.map(event => event.id));
  return { version: 1, confirmed, legacy: null, pending: cache.pending.filter(event => !acknowledged.has(event.id)) };
}

export async function readProgressCache(storage: Storage, userId: string): Promise<ProgressCache> {
  const saved = await storage.getItem(progressKey(userId));
  if (saved) {
    const cache = JSON.parse(saved) as ProgressCache;
    if (cache.version !== 1 || !Array.isArray(cache.pending) || !cache.confirmed) throw new Error('Invalid progress cache');
    for (const event of cache.pending) {
      if (!event || !['photo', 'quiz', 'evening', 'break'].includes(event.kind) || typeof event.id !== 'string'
        || typeof event.day !== 'string' || !Number.isFinite(Date.parse(event.occurredAt)) || !Number.isInteger(event.offsetMinutes)) throw new Error('Invalid queued reward');
    }
    return { ...cache, confirmed: restoreProgress(cache.confirmed), legacy: cache.legacy ? restoreProgress(cache.legacy) : null };
  }
  const owner = await storage.getItem(legacyOwnerKey);
  const previous = !owner || owner === userId ? await storage.getItem(legacyKey) : null;
  const legacy = previous ? restoreProgress(JSON.parse(previous)) : null;
  if (legacy) await storage.setItem(legacyOwnerKey, userId);
  const cache: ProgressCache = { version: 1, confirmed: legacy ?? restoreProgress(null), pending: [], legacy };
  await storage.setItem(progressKey(userId), JSON.stringify(cache));
  return cache;
}

export function parseCloudProgress(value: unknown): Progress {
  const data = value as Progress | null;
  if (data?.version !== 2 || !Number.isSafeInteger(data.xp) || data.xp < 0
    || ![data.photoDay, data.quizDay, data.eveningDay].every(day => day === null || typeof day === 'string')) {
    throw new Error('The server did not confirm progress');
  }
  return restoreProgress(data);
}

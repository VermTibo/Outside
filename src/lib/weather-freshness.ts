export function weatherAge(fetchedAt: number, now: number): string {
  if (!Number.isFinite(fetchedAt) || !Number.isFinite(now)) return 'Update time unavailable';
  const minutes = Math.max(0, Math.floor((now - fetchedAt) / 60000));
  if (minutes === 0) return 'Updated just now';
  if (minutes < 60) return `Updated ${minutes} ${minutes === 1 ? 'minute' : 'minutes'} ago`;
  const hours = Math.floor(minutes / 60);
  return `Updated ${hours} ${hours === 1 ? 'hour' : 'hours'} ago`;
}

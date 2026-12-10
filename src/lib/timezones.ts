import { localTime } from './weather';

export const TIME_ZONES = ['Europe/Brussels', 'Europe/London', 'Europe/Paris', 'America/New_York', 'America/Chicago', 'America/Los_Angeles', 'America/Sao_Paulo', 'Africa/Johannesburg', 'Asia/Dubai', 'Asia/Kolkata', 'Asia/Tokyo', 'Australia/Sydney', 'Pacific/Auckland'];
export function validTimeZone(value: string): boolean {
  if (/^UTC:-?\d+$/.test(value)) return Math.abs(Number(value.slice(4))) <= 14 * 3600;
  try { new Intl.DateTimeFormat('en', { timeZone: value }).format(0); return true; } catch { return false; }
}
export function restoreTimeZone(value: string | null): string {
  return value === 'location' || value === 'device' || (value && validTimeZone(value)) ? value : 'location';
}
export function resolveTimeZone(preference: string, location?: string, device = Intl.DateTimeFormat().resolvedOptions().timeZone): string {
  const candidate = preference === 'location' ? location : preference === 'device' ? device : preference;
  return candidate && validTimeZone(candidate) ? candidate : 'UTC';
}
export function zonedDate(time: number, zone: string): string {
  const fixed = zone.startsWith('UTC:');
  return new Intl.DateTimeFormat('en-GB', { timeZone: fixed ? 'UTC' : zone, weekday: 'short', day: 'numeric', month: 'short' })
    .format(new Date((time + (fixed ? Number(zone.slice(4)) : 0)) * 1000));
}
export function zonedRange(start: number, end: number, zone: string): string {
  const startDate = zonedDate(start, zone), endDate = zonedDate(end, zone);
  return `${startDate} · ${localTime(start, zone)}–${endDate !== startDate ? endDate + ' · ' : ''}${localTime(end, zone)}`;
}

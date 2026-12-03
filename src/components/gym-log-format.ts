export const visibleStoreLimit = 5;
export const countFormat = new Intl.NumberFormat('ja-JP');
const rateFormat = new Intl.NumberFormat('ja-JP', {
  style: 'percent',
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const visitTimeFormat = new Intl.DateTimeFormat('ja-JP', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Tokyo',
  hourCycle: 'h23',
});

export function formatVisitTime(visitAt: string) {
  return visitTimeFormat.format(new Date(visitAt));
}

export function formatVisitRate(totalVisits: number, periodDays: number) {
  return periodDays > 0 ? rateFormat.format(totalVisits / periodDays) : '—';
}

export function formatVisitRateBasis(totalVisits: number, periodDays: number) {
  return `${countFormat.format(totalVisits)}回 / ${countFormat.format(periodDays)}日経過`;
}

export function formatStayMinutes(minutes: number | null) {
  return minutes === null ? '未記録' : `${countFormat.format(minutes)}分`;
}

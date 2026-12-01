export const visibleStoreLimit = 5;
export const countFormat = new Intl.NumberFormat('ja-JP');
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

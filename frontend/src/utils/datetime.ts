const MOSCOW_TZ = 'Europe/Moscow';

const timeFormatter = new Intl.DateTimeFormat('ru-RU', {
  timeZone: MOSCOW_TZ,
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false
});

const numericDateFormatter = new Intl.DateTimeFormat('ru-RU', {
  timeZone: MOSCOW_TZ,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric'
});

const longDateFormatter = new Intl.DateTimeFormat('ru-RU', {
  timeZone: MOSCOW_TZ,
  day: 'numeric',
  month: 'long',
  year: 'numeric'
});

export function formatTimeOnly(d: Date): string {
  return timeFormatter.format(d);
}

export function formatDateNumeric(d: Date): string {
  return numericDateFormatter.format(d);
}

export function formatDateRu(d: Date): string {
  return longDateFormatter.format(d);
}

export function formatFullDateTime(d: Date): string {
  return `${formatDateNumeric(d)} ${formatTimeOnly(d)}`;
}
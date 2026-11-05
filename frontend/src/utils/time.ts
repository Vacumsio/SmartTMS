export function formatMinutes(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined) return '—';

  if (minutes === 0) return '0m';

  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;

  return `${hours}h ${mins}m`;
}

export function parseDurationInput(input: string): number | null {
  if (!input || !input.trim()) return null;

  const trimmed = input.trim().toLowerCase();

  // Формат "90" (просто минуты)
  const plainNumber = Number(trimmed);
  if (!Number.isNaN(plainNumber)) {
    return plainNumber >= 0 ? plainNumber : null;
  }

  // Формат "1h 30m" или "1h30m" или "90m" или "2h"
  const hoursMatch = trimmed.match(/(\d+)\s*h/);
  const minutesMatch = trimmed.match(/(\d+)\s*m/);

  const hours = hoursMatch ? parseInt(hoursMatch[1], 10) : 0;
  const minutes = minutesMatch ? parseInt(minutesMatch[1], 10) : 0;

  if (hours === 0 && minutes === 0) return null;

  return hours * 60 + minutes;
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString();
}

export function formatDateTime(dateStr: string): string {
  return new Date(dateStr).toLocaleString();
}

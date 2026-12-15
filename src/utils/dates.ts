const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export interface LocalDateParts {
  year: number;
  month: number;
  day: number;
}

/**
 * Parses a YYYY-MM-DD string into numeric components without invoking UTC Date parsing.
 */
export function parseLocalDateParts(dateStr: string): LocalDateParts | null {
  if (typeof dateStr !== 'string') return null;
  const trimmed = dateStr.trim();
  const match = ISO_DATE_RE.exec(trimmed);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return null;
  }
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  return { year, month, day };
}

/**
 * Validates that a YYYY-MM-DD string represents an actual calendar date
 * (rejects normalized impossible dates such as 2026-02-30 or 2025-02-29).
 */
export function isValidCalendarDate(dateStr: string): boolean {
  const parts = parseLocalDateParts(dateStr);
  if (!parts) return false;

  const check = new Date(0);
  check.setFullYear(parts.year, parts.month - 1, parts.day);
  check.setHours(0, 0, 0, 0);

  return (
    check.getFullYear() === parts.year &&
    check.getMonth() === parts.month - 1 &&
    check.getDate() === parts.day
  );
}

/**
 * Formats local calendar components to YYYY-MM-DD without timezone conversion.
 */
export function formatLocalDateParts(year: number, month: number, day: number): string {
  const y = String(year).padStart(4, '0');
  const m = String(month).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Returns today's calendar date in the user's local timezone as YYYY-MM-DD.
 */
export function getTodayLocalDateString(now: Date = new Date()): string {
  return formatLocalDateParts(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

/**
 * Shifts a valid YYYY-MM-DD local calendar date by N days safely.
 */
export function addDaysToLocalDate(dateStr: string, days: number): string {
  const parts = parseLocalDateParts(dateStr);
  if (!parts || !isValidCalendarDate(dateStr)) {
    return getTodayLocalDateString();
  }
  const dt = new Date(0);
  dt.setFullYear(parts.year, parts.month - 1, parts.day + days);
  dt.setHours(0, 0, 0, 0);
  return formatLocalDateParts(dt.getFullYear(), dt.getMonth() + 1, dt.getDate());
}

/**
 * Returns whole calendar day difference (toDateStr - fromDateStr).
 * Uses UTC milliseconds purely on already-extracted local calendar Y/M/D integers
 * so daylight-saving shifts never produce fractional days.
 */
export function diffCalendarDays(fromDateStr: string, toDateStr: string): number {
  const from = parseLocalDateParts(fromDateStr);
  const to = parseLocalDateParts(toDateStr);
  if (!from || !to || !isValidCalendarDate(fromDateStr) || !isValidCalendarDate(toDateStr)) {
    return 0;
  }
  const fromUtc = Date.UTC(from.year, from.month - 1, from.day);
  const toUtc = Date.UTC(to.year, to.month - 1, to.day);
  return Math.round((toUtc - fromUtc) / 86_400_000);
}

const DISPLAY_DATE_FORMATTER = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

/**
 * Formats a YYYY-MM-DD date string for display in the local calendar without timezone shift.
 */
export function formatDisplayDate(dateStr: string): string {
  const parts = parseLocalDateParts(dateStr);
  if (!parts || !isValidCalendarDate(dateStr)) {
    return 'Unknown date';
  }
  const local = new Date(0);
  local.setFullYear(parts.year, parts.month - 1, parts.day);
  local.setHours(12, 0, 0, 0);
  return DISPLAY_DATE_FORMATTER.format(local);
}

/**
 * Returns the YYYY-MM local calendar month key for a valid YYYY-MM-DD string.
 */
export function getMonthKey(dateStr: string): string | null {
  const parts = parseLocalDateParts(dateStr);
  if (!parts || !isValidCalendarDate(dateStr)) return null;
  return `${String(parts.year).padStart(4, '0')}-${String(parts.month).padStart(2, '0')}`;
}

/**
 * Returns local day of week (0 = Sunday .. 6 = Saturday) without UTC shift.
 */
export function getDayOfWeekLocal(dateStr: string): number | null {
  const parts = parseLocalDateParts(dateStr);
  if (!parts || !isValidCalendarDate(dateStr)) return null;
  const local = new Date(0);
  local.setFullYear(parts.year, parts.month - 1, parts.day);
  local.setHours(12, 0, 0, 0);
  return local.getDay();
}

export function isWeekendLocalDate(dateStr: string): boolean {
  const day = getDayOfWeekLocal(dateStr);
  return day === 0 || day === 6;
}

const MONTH_YEAR_FORMATTER = new Intl.DateTimeFormat('en-IN', {
  month: 'long',
  year: 'numeric',
});

export function formatMonthYear(dateStr: string): string {
  const parts = parseLocalDateParts(dateStr);
  if (!parts || !isValidCalendarDate(dateStr)) return 'Current month';
  const local = new Date(0);
  local.setFullYear(parts.year, parts.month - 1, 1);
  local.setHours(12, 0, 0, 0);
  return MONTH_YEAR_FORMATTER.format(local);
}


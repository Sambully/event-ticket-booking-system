/** Presentation helpers shared across pages. */

const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export const formatPrice = (amount: number): string => currency.format(amount);

const dateTime = new Intl.DateTimeFormat('en-IN', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

export const formatDateTime = (iso: string): string =>
  dateTime.format(new Date(iso));

/** An event is bookable only while it is still in the future. */
export const hasStarted = (iso: string): boolean =>
  new Date(iso).getTime() <= Date.now();

/** Converts an ISO string into the value a datetime-local input expects. */
export function toDateTimeLocal(iso: string): string {
  const date = new Date(iso);
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

/**
 * Category chips.
 *
 * Muted tints on a warm ground rather than saturated fills: four categories
 * sitting side by side in a grid should be distinguishable at a glance
 * without any one of them shouting. Each pairs a dark ink with its own wash,
 * so the text clears contrast requirements on the chip it sits in.
 */
export const CATEGORY_STYLES: Record<string, string> = {
  CONCERT: 'bg-[#efe4f0] text-[#6b2d6e]',
  CONFERENCE: 'bg-[#dfe8f1] text-[#1f4d73]',
  SPORTS: 'bg-brand-100 text-brand-800',
  THEATRE: 'bg-amber-100 text-amber-ink',
};

/** Splits a date for the stub on an event card: 18 / DEC / Thu. */
export function formatDateParts(iso: string): {
  day: string;
  month: string;
  weekday: string;
  time: string;
} {
  const date = new Date(iso);
  return {
    day: new Intl.DateTimeFormat('en-IN', { day: 'numeric' }).format(date),
    month: new Intl.DateTimeFormat('en-IN', { month: 'short' })
      .format(date)
      .toUpperCase(),
    weekday: new Intl.DateTimeFormat('en-IN', { weekday: 'short' }).format(date),
    time: new Intl.DateTimeFormat('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
    }).format(date),
  };
}

/** Sentence case for a SCREAMING_CASE enum, for display only. */
export const titleCase = (value: string): string =>
  value.charAt(0) + value.slice(1).toLowerCase();

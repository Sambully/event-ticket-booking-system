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

export const CATEGORY_STYLES: Record<string, string> = {
  CONCERT: 'bg-fuchsia-500/15 text-fuchsia-300',
  CONFERENCE: 'bg-sky-500/15 text-sky-300',
  SPORTS: 'bg-emerald-500/15 text-emerald-300',
  THEATRE: 'bg-amber-500/15 text-amber-300',
};

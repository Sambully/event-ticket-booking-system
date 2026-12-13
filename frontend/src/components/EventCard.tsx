import {
  CATEGORY_STYLES,
  formatDateTime,
  formatPrice,
  hasStarted,
} from '../lib/format';
import type { Event } from '../lib/types';

/**
 * A single event, with the booking affordance.
 *
 * The button is disabled for sold-out and already-started events, and the
 * reason is written on the button itself rather than left for the user to
 * infer from a greyed-out control.
 */
export function EventCard({
  event,
  onBook,
  canBook,
}: {
  event: Event;
  onBook: (event: Event) => void;
  canBook: boolean;
}) {
  const started = hasStarted(event.dateTime);
  const soldOut = event.seatsAvailable === 0;
  const disabled = started || soldOut;

  const buttonLabel = started
    ? 'Event started'
    : soldOut
      ? 'Sold out'
      : canBook
        ? 'Book tickets'
        : 'Sign in to book';

  return (
    <article className="card group flex flex-col p-5 transition-colors hover:border-white/15">
      <div className="mb-3 flex items-start justify-between gap-3">
        <span
          className={`chip ${CATEGORY_STYLES[event.category] ?? 'bg-ink-700 text-ink-300'}`}
        >
          {event.category}
        </span>
        <span className="font-mono text-[11px] text-ink-400">
          {event.eventCode}
        </span>
      </div>

      <h3 className="text-lg leading-snug font-bold text-balance text-ink-100">
        {event.name}
      </h3>

      <dl className="mt-3 space-y-1.5 text-sm text-ink-300">
        <div className="flex gap-2">
          <dt className="sr-only">Venue</dt>
          <dd aria-hidden="true">📍</dd>
          <dd>{event.venue}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="sr-only">Date and time</dt>
          <dd aria-hidden="true">🗓</dd>
          <dd>{formatDateTime(event.dateTime)}</dd>
        </div>
      </dl>

      <div className="mt-4 flex items-end justify-between gap-3 border-t border-white/8 pt-4">
        <div>
          <p className="text-xl font-bold text-ink-100">
            {formatPrice(event.ticketPrice)}
          </p>
          <p
            className={`text-xs ${
              soldOut
                ? 'text-rose-300'
                : event.seatsAvailable < 20
                  ? 'text-amber-300'
                  : 'text-ink-400'
            }`}
          >
            {soldOut
              ? 'No seats left'
              : `${event.seatsAvailable.toLocaleString('en-IN')} seats left`}
          </p>
        </div>

        <button
          type="button"
          className="btn-primary"
          disabled={disabled}
          onClick={() => onBook(event)}
        >
          {buttonLabel}
        </button>
      </div>
    </article>
  );
}

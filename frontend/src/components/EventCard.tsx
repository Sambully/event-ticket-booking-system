import {
  CATEGORY_STYLES,
  formatDateParts,
  formatPrice,
  hasStarted,
  titleCase,
} from '../lib/format';
import { ClockIcon, PinIcon } from './icons';
import { TICKET_PAD } from '../lib/constants';
import type { Event } from '../lib/types';

/**
 * A single event, drawn as a ticket.
 *
 * The date is pulled out into a stub the way a ticket prints it, and the
 * price row is separated by a tear line with a punched hole at each end.
 * It is a literal metaphor, but it is the right one here: in a grid of
 * twenty, the shape alone says what the object is before any of it is read.
 *
 * `--ticket-pad` tells the tear how far the card's padding insets it, so the
 * punched holes land exactly on the card's edge.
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
  const low = !soldOut && event.seatsAvailable < 20;
  const when = formatDateParts(event.dateTime);

  const buttonLabel = started
    ? 'Event started'
    : soldOut
      ? 'Sold out'
      : canBook
        ? 'Book'
        : 'Sign in to book';

  return (
    <article
      style={{ '--ticket-pad': TICKET_PAD } as React.CSSProperties}
      className="card group flex flex-col p-5 transition-all duration-200
                 hover:-translate-y-0.5 hover:shadow-[var(--shadow-lifted)]"
    >
      <div className="flex items-start gap-4">
        {/* Date stub. */}
        <div className="shrink-0 rounded-lg bg-ink-900 px-3 py-2 text-center text-white">
          <p className="display text-2xl leading-none">{when.day}</p>
          <p className="mt-1 text-[10px] font-semibold tracking-widest text-white/60">
            {when.month}
          </p>
        </div>

        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex items-center gap-2">
            <span
              className={`chip ${CATEGORY_STYLES[event.category] ?? 'bg-sunken text-ink-600'}`}
            >
              {titleCase(event.category)}
            </span>
            <span className="truncate font-mono text-[11px] text-ink-400">
              {event.eventCode}
            </span>
          </div>

          <h3 className="text-[17px] leading-snug font-semibold text-balance text-ink-900">
            {event.name}
          </h3>
        </div>
      </div>

      <dl className="mt-4 space-y-2 text-sm text-ink-600">
        <div className="flex items-start gap-2.5">
          <dt className="sr-only">Venue</dt>
          <PinIcon className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" />
          <dd className="min-w-0">{event.venue}</dd>
        </div>
        <div className="flex items-start gap-2.5">
          <dt className="sr-only">Date and time</dt>
          <ClockIcon className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" />
          <dd>
            {when.weekday}, {when.time}
          </dd>
        </div>
      </dl>

      {/* mt-auto pins the stub to the bottom, so cards of different title
          lengths still tear along the same line across a row of the grid. */}
      <div className="mt-auto pt-5">
        <div className="tear" />
      </div>

      <div className="mt-5 flex items-end justify-between gap-3">
        <div>
          <p className="tnum text-lg font-semibold text-ink-900">
            {formatPrice(event.ticketPrice)}
          </p>
          <p
            className={`text-xs ${
              soldOut
                ? 'text-claret-700'
                : low
                  ? 'font-medium text-amber-ink'
                  : 'text-ink-500'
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

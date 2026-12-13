import { useEffect, useRef, useState } from 'react';
import { api, ApiError } from '../lib/api';
import { formatDateTime, formatPrice } from '../lib/format';
import { Alert } from './Feedback';
import { MinusIcon, PlusIcon } from './icons';
import { MAX_TICKETS_PER_BOOKING } from '../lib/constants';
import type { Event } from '../lib/types';

/**
 * Ticket quantity picker.
 *
 * Rendered as a native <dialog> so focus trapping, Escape-to-close and the
 * backdrop come from the platform instead of being re-implemented. The
 * quantity is clamped to the seats on offer, and the running total updates
 * as the count changes so the price is never a surprise at confirm time.
 */
export function BookingDialog({
  event,
  onClose,
  onBooked,
}: {
  event: Event | null;
  onClose: () => void;
  onBooked: (message: string) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [tickets, setTickets] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (event) {
      setTickets(1);
      setError(null);
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [event]);

  if (!event) return null;

  const max = Math.min(event.seatsAvailable, MAX_TICKETS_PER_BOOKING);
  const total = event.ticketPrice * tickets;

  async function handleConfirm(): Promise<void> {
    if (!event) return;
    setSubmitting(true);
    setError(null);
    try {
      await api.bookTickets(event.id, tickets);
      onBooked(
        `Booked ${tickets} ticket${tickets > 1 ? 's' : ''} for ${event.name}.`,
      );
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : 'Could not complete the booking. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onCancel={onClose}
      aria-labelledby="booking-dialog-title"
      className="m-auto w-[min(27rem,calc(100vw-2rem))] rounded-xl border
                 border-line bg-surface p-0 text-ink-800
                 shadow-[var(--shadow-dialog)] backdrop:bg-ink-900/40"
    >
      <div className="p-6">
        <h2 id="booking-dialog-title" className="display text-2xl text-balance text-ink-900">
          {event.name}
        </h2>
        <p className="mt-1.5 text-sm text-ink-500">
          {event.venue} · {formatDateTime(event.dateTime)}
        </p>

        <div className="mt-5">
          <label htmlFor="ticket-count" className="label">
            Number of tickets
          </label>
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="btn-ghost h-10 w-10 shrink-0 p-0"
              aria-label="Remove one ticket"
              disabled={tickets <= 1}
              onClick={() => setTickets((n) => Math.max(1, n - 1))}
            >
              <MinusIcon className="h-4 w-4" />
            </button>
            <input
              id="ticket-count"
              type="number"
              inputMode="numeric"
              min={1}
              max={max}
              value={tickets}
              onChange={(e) => {
                const next = Number(e.target.value);
                if (Number.isNaN(next)) return;
                setTickets(Math.min(Math.max(1, Math.trunc(next)), max));
              }}
              className="input tnum text-center text-base font-semibold"
            />
            <button
              type="button"
              className="btn-ghost h-10 w-10 shrink-0 p-0"
              aria-label="Add one ticket"
              disabled={tickets >= max}
              onClick={() => setTickets((n) => Math.min(max, n + 1))}
            >
              <PlusIcon className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-2 text-xs text-ink-500">
            {event.seatsAvailable.toLocaleString('en-IN')} seats available
            {max < event.seatsAvailable &&
              ` · ${MAX_TICKETS_PER_BOOKING} per booking`}
          </p>
        </div>

        <div className="mt-5 flex items-baseline justify-between rounded-lg border border-line bg-sunken px-4 py-3">
          <span className="tnum text-sm text-ink-600">
            {tickets} × {formatPrice(event.ticketPrice)}
          </span>
          <span className="tnum text-lg font-semibold text-ink-900">
            {formatPrice(total)}
          </span>
        </div>

        {error && (
          <div className="mt-4">
            <Alert>{error}</Alert>
          </div>
        )}

        <div className="mt-6 flex gap-2">
          <button
            type="button"
            className="btn-ghost flex-1"
            onClick={onClose}
            disabled={submitting}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn-primary flex-1"
            onClick={handleConfirm}
            disabled={submitting}
          >
            {submitting ? 'Booking…' : 'Confirm booking'}
          </button>
        </div>
      </div>
    </dialog>
  );
}

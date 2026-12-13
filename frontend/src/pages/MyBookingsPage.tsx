import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '../lib/api';
import {
  CATEGORY_STYLES,
  formatDateParts,
  formatDateTime,
  formatPrice,
  hasStarted,
  titleCase,
} from '../lib/format';
import {
  Alert,
  EmptyState,
  ResultSummary,
  Spinner,
} from '../components/Feedback';
import { CancelledSlash } from '../components/icons';
import { staggerDelay, TICKET_PAD } from '../lib/constants';
import type { Booking, PageMeta } from '../lib/types';

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [meta, setMeta] = useState<PageMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    try {
      const page = await api.myBookings();
      setBookings(page.bookings);
      setMeta(page.meta);
      setError(null);
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : 'Could not load your bookings.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleCancel(booking: Booking): Promise<void> {
    setCancelling(booking.id);
    setError(null);
    setNotice(null);
    try {
      await api.cancelBooking(booking.id);
      setNotice(
        `Cancelled your booking for ${booking.event?.name ?? 'the event'}. The seats have been released.`,
      );
      await load();
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : 'Could not cancel.',
      );
    } finally {
      setCancelling(null);
    }
  }

  if (loading) return <Spinner label="Loading your bookings" />;

  return (
    <div className="py-12">
      <h1 className="display text-4xl text-ink-900">My bookings</h1>
      <p className="mt-2 text-sm text-ink-500">
        Everything you have booked, newest first.
      </p>

      {notice && (
        <div className="mt-4">
          <Alert tone="success">{notice}</Alert>
        </div>
      )}
      {error && (
        <div className="mt-4">
          <Alert>{error}</Alert>
        </div>
      )}

      {bookings.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="No bookings yet"
            description="When you book tickets they will appear here, along with the option to cancel."
          />
          <div className="mt-4 text-center">
            <Link to="/" className="btn-primary">
              Browse events
            </Link>
          </div>
        </div>
      ) : (
        <>
          <ResultSummary
            shown={bookings.length}
            total={meta?.total ?? bookings.length}
            noun="booking"
            hint="Only the most recent are listed."
          />
          <ul className="mt-8 space-y-3">
            {bookings.map((booking, index) => {
              const event = booking.event;
              const cancelled = booking.status === 'CANCELLED';
              const started = event ? hasStarted(event.dateTime) : true;
              // The server enforces this too; the UI simply does not offer
              // an action that is certain to be refused.
              const canCancel = !cancelled && !started;

              return (
                <li
                  key={booking.id}
                  style={
                    {
                      '--ticket-pad': TICKET_PAD,
                      animationDelay: staggerDelay(index),
                    } as React.CSSProperties
                  }
                  // The stagger matches the events grid, so moving between the
                  // two pages feels like one product.
                  className="card animate-rise relative p-5 transition-shadow hover:shadow-[var(--shadow-lifted)]"
                >
                  {/* A cancelled ticket is faded and struck through, the way a
                    void one is on paper. The rule sits above the content and
                    takes no clicks; the content is dimmed rather than
                    blurred, because the record of what was booked and
                    refunded still has to be readable. */}
                  {cancelled && (
                    // An absolutely positioned <svg> with only insets has no
                    // height to resolve against and falls back to its
                    // intrinsic size, which ran the rule off the page. The
                    // wrapper div takes the insets; the svg fills it.
                    <div className="pointer-events-none absolute inset-x-4 inset-y-3 z-10">
                      <CancelledSlash className="h-full w-full text-claret-600/70" />
                    </div>
                  )}

                  <div
                    className={`flex flex-col gap-5 sm:flex-row sm:items-stretch ${
                      cancelled ? 'opacity-50' : ''
                    }`}
                  >
                    {/* Date stub, matching the events grid. */}
                    {event && (
                      <div className="flex shrink-0 items-center gap-3 sm:flex-col sm:justify-center sm:gap-0">
                        <div className="rounded-lg bg-ink-900 px-3.5 py-2.5 text-center text-white">
                          <p className="display text-2xl leading-none">
                            {formatDateParts(event.dateTime).day}
                          </p>
                          <p className="mt-1 text-[10px] font-semibold tracking-widest text-white/60">
                            {formatDateParts(event.dateTime).month}
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        {event && (
                          <span
                            className={`chip ${CATEGORY_STYLES[event.category] ?? 'bg-sunken text-ink-600'}`}
                          >
                            {titleCase(event.category)}
                          </span>
                        )}
                        <span
                          className={`chip ${
                            cancelled
                              ? 'bg-claret-100 text-claret-700'
                              : 'bg-brand-100 text-brand-800'
                          }`}
                        >
                          {titleCase(booking.status)}
                        </span>
                        {!cancelled && started && (
                          <span className="chip bg-sunken text-ink-600">
                            Event passed
                          </span>
                        )}
                      </div>

                      <h2 className="text-lg font-semibold text-balance text-ink-900">
                        {event?.name ?? 'Event removed'}
                      </h2>
                      {event && (
                        <p className="mt-1 text-sm text-ink-500">
                          {event.venue} · {formatDateTime(event.dateTime)}
                        </p>
                      )}
                      <p className="mt-2.5 text-xs text-ink-400">
                        Booked {formatDateTime(booking.bookedAt)}
                        {booking.cancelledAt &&
                          ` · Cancelled ${formatDateTime(booking.cancelledAt)}`}
                      </p>
                    </div>

                    {/* The counterfoil: what was paid, and the one action.
                      The tear is only drawn once the row is side by side;
                      stacked on a phone it would cut across the card. */}
                    <div className="relative shrink-0 border-t border-dashed border-line-strong pt-5 sm:w-44 sm:border-t-0 sm:pt-0 sm:pl-6">
                      {/* The tear only appears once the row is side by side;
                        stacked on a phone it would cut across the card. */}
                      <span
                        aria-hidden="true"
                        className="tear-y hidden sm:block"
                      />
                      <p className="tnum text-xl font-semibold text-ink-900">
                        {formatPrice(booking.totalPrice)}
                      </p>
                      <p className="tnum mt-0.5 text-xs text-ink-500">
                        {booking.tickets} ticket
                        {booking.tickets > 1 ? 's' : ''} ·{' '}
                        {formatPrice(booking.unitPrice)} each
                      </p>
                      <button
                        type="button"
                        className="btn-danger mt-3 w-full"
                        disabled={!canCancel || cancelling === booking.id}
                        onClick={() => void handleCancel(booking)}
                      >
                        {cancelling === booking.id
                          ? 'Cancelling…'
                          : cancelled
                            ? 'Cancelled'
                            : started
                              ? 'Cannot cancel'
                              : 'Cancel booking'}
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}

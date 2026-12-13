import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '../lib/api';
import {
  CATEGORY_STYLES,
  formatDateTime,
  formatPrice,
  hasStarted,
} from '../lib/format';
import { Alert, EmptyState, Spinner } from '../components/Feedback';
import type { Booking } from '../lib/types';

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    try {
      setBookings(await api.myBookings());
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
    <div className="py-10">
      <h1 className="text-3xl font-black tracking-tight">My bookings</h1>
      <p className="mt-1 text-sm text-ink-400">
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
        <ul className="mt-6 space-y-3">
          {bookings.map((booking) => {
            const event = booking.event;
            const cancelled = booking.status === 'CANCELLED';
            const started = event ? hasStarted(event.dateTime) : true;
            // The server enforces this too; the UI simply does not offer
            // an action that is certain to be refused.
            const canCancel = !cancelled && !started;

            return (
              <li key={booking.id} className="card p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      {event && (
                        <span
                          className={`chip ${CATEGORY_STYLES[event.category] ?? 'bg-ink-700'}`}
                        >
                          {event.category}
                        </span>
                      )}
                      <span
                        className={`chip ${
                          cancelled
                            ? 'bg-rose-500/15 text-rose-300'
                            : 'bg-emerald-500/15 text-emerald-300'
                        }`}
                      >
                        {booking.status}
                      </span>
                      {!cancelled && started && (
                        <span className="chip bg-ink-700 text-ink-300">
                          Event passed
                        </span>
                      )}
                    </div>

                    <h2 className="text-lg font-bold text-balance">
                      {event?.name ?? 'Event removed'}
                    </h2>
                    {event && (
                      <p className="mt-1 text-sm text-ink-400">
                        {event.venue} · {formatDateTime(event.dateTime)}
                      </p>
                    )}
                    <p className="mt-2 text-sm text-ink-300">
                      {booking.tickets} ticket{booking.tickets > 1 ? 's' : ''} ·{' '}
                      <span className="font-semibold text-ink-100">
                        {formatPrice(booking.totalPrice)}
                      </span>
                      <span className="text-ink-400">
                        {' '}
                        ({formatPrice(booking.unitPrice)} each)
                      </span>
                    </p>
                    <p className="mt-1 text-xs text-ink-400">
                      Booked {formatDateTime(booking.bookedAt)}
                      {booking.cancelledAt &&
                        ` · Cancelled ${formatDateTime(booking.cancelledAt)}`}
                    </p>
                  </div>

                  <div className="shrink-0">
                    <button
                      type="button"
                      className="btn-danger w-full sm:w-auto"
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
      )}
    </div>
  );
}

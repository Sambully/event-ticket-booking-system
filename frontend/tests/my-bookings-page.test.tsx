import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MyBookingsPage } from '../src/pages/MyBookingsPage';
import { api, ApiError } from '../src/lib/api';
import {
  aBooking,
  anEvent,
  daysFromNow,
  renderWithProviders,
} from './helpers/render';

vi.mock('../src/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/lib/api')>();
  return {
    ...actual,
    api: { ...actual.api, myBookings: vi.fn(), cancelBooking: vi.fn() },
  };
});

const myBookings = vi.mocked(api.myBookings);
const cancelBooking = vi.mocked(api.cancelBooking);

const page = (bookings: ReturnType<typeof aBooking>[]) => ({
  bookings,
  meta: { total: bookings.length, limit: 100, offset: 0 },
});

beforeEach(() => {
  myBookings.mockReset();
  cancelBooking.mockReset();
});

/**
 * Regression cover for behaviour that already shipped. Cancellation is the
 * one destructive action in the app, so what matters here is that the UI
 * only offers it when it would actually be allowed, and that a refusal is
 * not mistaken for a success.
 */
describe('my bookings', () => {
  it('offers to cancel a confirmed booking for an event still to come', async () => {
    myBookings.mockResolvedValue(
      page([
        aBooking({ event: anEvent({ dateTime: daysFromNow(5) }) }),
      ]),
    );

    renderWithProviders(<MyBookingsPage />);

    expect(
      await screen.findByRole('button', { name: /cancel booking/i }),
    ).toBeEnabled();
  });

  it('cancels, says the seats were released, and re-reads the list', async () => {
    const booking = aBooking({
      id: 'booking-9',
      event: anEvent({ name: 'Rann Utsav', dateTime: daysFromNow(5) }),
    });
    myBookings
      .mockResolvedValueOnce(page([booking]))
      .mockResolvedValueOnce(
        page([{ ...booking, status: 'CANCELLED' as const }]),
      );
    cancelBooking.mockResolvedValue({ ...booking, status: 'CANCELLED' });

    renderWithProviders(<MyBookingsPage />);

    await userEvent.click(
      await screen.findByRole('button', { name: /cancel booking/i }),
    );

    await waitFor(() =>
      expect(cancelBooking).toHaveBeenCalledWith('booking-9'),
    );
    expect(await screen.findByText(/seats have been released/i)).toBeInTheDocument();
    // The name appears both in the notice and on the ticket itself.
    expect(screen.getAllByText(/rann utsav/i).length).toBeGreaterThan(0);
    // The list is re-read so the seat counts and status are not stale.
    expect(myBookings).toHaveBeenCalledTimes(2);
  });

  it('will not offer to cancel a booking that is already cancelled', async () => {
    myBookings.mockResolvedValue(
      page([
        aBooking({
          status: 'CANCELLED',
          cancelledAt: new Date().toISOString(),
          event: anEvent({ dateTime: daysFromNow(5) }),
        }),
      ]),
    );

    renderWithProviders(<MyBookingsPage />);

    expect(await screen.findByRole('button', { name: /cancelled/i })).toBeDisabled();
  });

  it('will not offer to cancel once the event has started', async () => {
    myBookings.mockResolvedValue(
      page([aBooking({ event: anEvent({ dateTime: daysFromNow(-1) }) })]),
    );

    renderWithProviders(<MyBookingsPage />);

    expect(
      await screen.findByRole('button', { name: /cannot cancel/i }),
    ).toBeDisabled();
  });

  it("shows the server's reason when a cancellation is refused", async () => {
    myBookings.mockResolvedValue(
      page([aBooking({ event: anEvent({ dateTime: daysFromNow(5) }) })]),
    );
    cancelBooking.mockRejectedValue(
      new ApiError('That event has already started', 409, 'EVENT_STARTED'),
    );

    renderWithProviders(<MyBookingsPage />);

    await userEvent.click(
      await screen.findByRole('button', { name: /cancel booking/i }),
    );

    expect(
      await screen.findByText(/that event has already started/i),
    ).toBeInTheDocument();
    expect(screen.queryByText(/seats have been released/i)).not.toBeInTheDocument();
  });

  it('points a user with no bookings at the events list', async () => {
    myBookings.mockResolvedValue(page([]));

    renderWithProviders(<MyBookingsPage />);

    expect(await screen.findByText(/no bookings yet/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /browse events/i })).toBeInTheDocument();
  });
});

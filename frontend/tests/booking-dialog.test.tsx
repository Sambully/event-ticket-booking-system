import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BookingDialog } from '../src/components/BookingDialog';
import { api, ApiError } from '../src/lib/api';
import { anEvent, aBooking, renderWithProviders } from './helpers/render';

vi.mock('../src/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/lib/api')>();
  return { ...actual, api: { ...actual.api, bookTickets: vi.fn() } };
});

const bookTickets = vi.mocked(api.bookTickets);

beforeEach(() => {
  bookTickets.mockReset();
  bookTickets.mockResolvedValue(aBooking());
});

const quantity = () => screen.getByLabelText(/number of tickets/i);

/**
 * These cover behaviour that already shipped. They are written after the
 * fact as a regression net, not as a red-green cycle - the point is that the
 * next change to this component has to keep the arithmetic and the error
 * path honest.
 */
describe('the booking dialog', () => {
  it('starts at one ticket', () => {
    renderWithProviders(
      <BookingDialog event={anEvent()} onClose={vi.fn()} onBooked={vi.fn()} />,
    );

    expect(quantity()).toHaveValue(1);
  });

  it('keeps the running total in step with the count', async () => {
    renderWithProviders(
      <BookingDialog
        event={anEvent({ ticketPrice: 1500, seatsAvailable: 50 })}
        onClose={vi.fn()}
        onBooked={vi.fn()}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: /add one ticket/i }));
    await userEvent.click(screen.getByRole('button', { name: /add one ticket/i }));

    expect(quantity()).toHaveValue(3);
    // 3 x 1500, shown as the line and as the total.
    expect(screen.getByText(/4,500/)).toBeInTheDocument();
  });

  it('will not go below one ticket', () => {
    renderWithProviders(
      <BookingDialog event={anEvent()} onClose={vi.fn()} onBooked={vi.fn()} />,
    );

    expect(
      screen.getByRole('button', { name: /remove one ticket/i }),
    ).toBeDisabled();
  });

  it('clamps the count to the seats on offer', async () => {
    renderWithProviders(
      <BookingDialog
        event={anEvent({ seatsAvailable: 3 })}
        onClose={vi.fn()}
        onBooked={vi.fn()}
      />,
    );

    await userEvent.clear(quantity());
    await userEvent.type(quantity(), '9');

    expect(quantity()).toHaveValue(3);
    expect(screen.getByRole('button', { name: /add one ticket/i })).toBeDisabled();
  });

  it('refuses more than the per-booking cap even when seats are plentiful', async () => {
    renderWithProviders(
      <BookingDialog
        event={anEvent({ seatsAvailable: 500 })}
        onClose={vi.fn()}
        onBooked={vi.fn()}
      />,
    );

    await userEvent.clear(quantity());
    await userEvent.type(quantity(), '40');

    expect(quantity()).toHaveValue(10);
  });

  it('books the chosen number of tickets and reports it back', async () => {
    const onBooked = vi.fn();
    const event = anEvent({ id: 'event-42', name: 'Kala Ghoda Nights' });

    renderWithProviders(
      <BookingDialog event={event} onClose={vi.fn()} onBooked={onBooked} />,
    );

    await userEvent.click(screen.getByRole('button', { name: /add one ticket/i }));
    await userEvent.click(
      screen.getByRole('button', { name: /confirm booking/i }),
    );

    await waitFor(() => expect(bookTickets).toHaveBeenCalledWith('event-42', 2));
    expect(onBooked).toHaveBeenCalledWith(
      expect.stringContaining('Kala Ghoda Nights'),
    );
  });

  it("shows the server's reason when the booking is refused", async () => {
    bookTickets.mockRejectedValue(
      new ApiError('Only 1 seat left', 409, 'NOT_ENOUGH_SEATS'),
    );

    const onBooked = vi.fn();
    renderWithProviders(
      <BookingDialog event={anEvent()} onClose={vi.fn()} onBooked={onBooked} />,
    );

    await userEvent.click(
      screen.getByRole('button', { name: /confirm booking/i }),
    );

    expect(await screen.findByText(/only 1 seat left/i)).toBeInTheDocument();
    // A refused booking must not be reported to the page as a success.
    expect(onBooked).not.toHaveBeenCalled();
  });

  it('renders nothing until an event is chosen', () => {
    const { container } = renderWithProviders(
      <BookingDialog event={null} onClose={vi.fn()} onBooked={vi.fn()} />,
    );

    expect(container).toBeEmptyDOMElement();
  });
});

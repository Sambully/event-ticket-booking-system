import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { ReactElement } from 'react';
import { AuthProvider } from '../../src/context/AuthContext';
import type { Booking, Event, User } from '../../src/lib/types';

/**
 * Renders a component inside the providers it expects.
 *
 * Pages read auth state and call `useNavigate`, so rendering one bare throws
 * before a single assertion runs. Signing a user in is done by seeding the
 * same localStorage key the provider reads, rather than by driving the login
 * form, so a test about the events list is not also a test about login.
 */

const USER_KEY = 'etb.user';

export function signIn(user: Partial<User> = {}): User {
  const signedIn: User = {
    id: 'user-1',
    email: 'ada@example.com',
    name: 'Ada Lovelace',
    role: 'USER',
    createdAt: new Date().toISOString(),
    ...user,
  };
  localStorage.setItem(USER_KEY, JSON.stringify(signedIn));
  return signedIn;
}

export function renderWithProviders(
  ui: ReactElement,
  { route = '/' }: { route?: string } = {},
) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider>{ui}</AuthProvider>
    </MemoryRouter>,
  );
}

/** Days from now as an ISO string, for events that must be in the future. */
export const daysFromNow = (days: number): string =>
  new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

let sequence = 0;

export function anEvent(overrides: Partial<Event> = {}): Event {
  sequence += 1;
  return {
    id: `event-${sequence}`,
    eventCode: `CODE-${String(sequence).padStart(3, '0')}`,
    name: `Event ${sequence}`,
    venue: 'Prithvi Theatre, Mumbai',
    category: 'THEATRE',
    dateTime: daysFromNow(10),
    ticketPrice: 800,
    seatsAvailable: 120,
    ...overrides,
  };
}

export function aBooking(overrides: Partial<Booking> = {}): Booking {
  sequence += 1;
  return {
    id: `booking-${sequence}`,
    tickets: 2,
    unitPrice: 800,
    totalPrice: 1600,
    status: 'CONFIRMED',
    bookedAt: new Date().toISOString(),
    cancelledAt: null,
    event: anEvent(),
    ...overrides,
  };
}

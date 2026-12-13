import type {
  AuthResponse,
  Booking,
  Event,
  EventSearchFilters,
  PageMeta,
} from './types';

/**
 * Thin API client.
 *
 * Every request goes through `request()`, so token handling and error
 * translation exist in exactly one place. The server's `{ error: { code,
 * message } }` envelope is unwrapped into a thrown ApiError, which lets
 * components use ordinary try/catch instead of checking status codes.
 */

const TOKEN_KEY = 'etb.token';

/**
 * The largest page the API will serve. The UI shows one long list rather
 * than paging, so it asks for this and reports the total alongside, which
 * tells the user when there is more than the list is showing.
 */
export const PAGE_LIMIT = 100;

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(message: string, status: number, code: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export const tokenStore = {
  get: (): string | null => localStorage.getItem(TOKEN_KEY),
  set: (token: string): void => localStorage.setItem(TOKEN_KEY, token),
  clear: (): void => localStorage.removeItem(TOKEN_KEY),
};

async function request<T>(
  path: string,
  options: { method?: string; body?: unknown } = {},
): Promise<T> {
  const token = tokenStore.get();

  const response = await fetch(`/api${path}`, {
    method: options.method ?? 'GET',
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(options.body ? { body: JSON.stringify(options.body) } : {}),
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const error = payload?.error;
    throw new ApiError(
      error?.message ?? 'Something went wrong. Please try again.',
      response.status,
      error?.code ?? 'UNKNOWN',
    );
  }

  return payload as T;
}

/** Drops blank values so we never send `?name=` and match nothing. */
function toQueryString(filters: EventSearchFilters): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      params.set(key, String(value));
    }
  }
  const query = params.toString();
  return query ? `?${query}` : '';
}

export const api = {
  register: (body: { email: string; password: string; name: string }) =>
    request<AuthResponse>('/auth/register', { method: 'POST', body }),

  login: (body: { email: string; password: string }) =>
    request<AuthResponse>('/auth/login', { method: 'POST', body }),

  // The API paginates with a default page of 20; the UI shows one long list,
  // so it asks for the maximum the server allows. `meta` comes back with it
  // and is kept: it is the only way to know the list was cut short.
  listEvents: () =>
    request<{ events: Event[]; meta: PageMeta }>(
      `/events?limit=${PAGE_LIMIT}`,
    ),

  searchEvents: (filters: EventSearchFilters) =>
    request<{ events: Event[]; meta: PageMeta }>(
      `/events/search${toQueryString({ ...filters, limit: String(PAGE_LIMIT) })}`,
    ),

  getEvent: (id: string) =>
    request<{ event: Event }>(`/events/${id}`).then((r) => r.event),

  createEvent: (body: Record<string, unknown>) =>
    request<{ event: Event }>('/events', { method: 'POST', body }).then(
      (r) => r.event,
    ),

  updateEvent: (id: string, body: Record<string, unknown>) =>
    request<{ event: Event }>(`/events/${id}`, { method: 'PUT', body }).then(
      (r) => r.event,
    ),

  deleteEvent: (id: string) =>
    request<void>(`/events/${id}`, { method: 'DELETE' }),

  addSeats: (id: string, seats: number) =>
    request<{ event: Event }>(`/events/${id}/add-seats`, {
      method: 'POST',
      body: { seats },
    }).then((r) => r.event),

  bookTickets: (id: string, tickets: number) =>
    request<{ booking: Booking }>(`/events/${id}/book`, {
      method: 'POST',
      body: { tickets },
    }).then((r) => r.booking),

  myBookings: () =>
    request<{ bookings: Booking[]; meta: PageMeta }>(
      `/bookings/me?limit=${PAGE_LIMIT}`,
    ),

  cancelBooking: (id: string) =>
    request<{ booking: Booking }>(`/bookings/${id}/cancel`, {
      method: 'POST',
    }).then((r) => r.booking),
};

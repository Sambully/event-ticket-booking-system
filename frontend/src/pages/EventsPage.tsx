import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, ApiError } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { EventCard } from '../components/EventCard';
import { BookingDialog } from '../components/BookingDialog';
import { SearchFilters } from '../components/SearchFilters';
import { Alert, EmptyState, Spinner } from '../components/Feedback';
import type { Event, EventSearchFilters } from '../lib/types';

export function EventsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [selected, setSelected] = useState<Event | null>(null);
  const [searched, setSearched] = useState(false);

  const load = useCallback(async (): Promise<void> => {
    setError(null);
    try {
      setEvents(await api.listEvents());
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : 'Could not load events. Is the API running on port 4000?',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleSearch(filters: EventSearchFilters): Promise<void> {
    setSearching(true);
    setError(null);
    const hasFilter = Object.values(filters).some(
      (value) => String(value ?? '').trim() !== '',
    );
    try {
      setEvents(hasFilter ? await api.searchEvents(filters) : await api.listEvents());
      setSearched(hasFilter);
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : 'Search failed.',
      );
    } finally {
      setSearching(false);
    }
  }

  /** After a booking the seat counts are stale, so re-read the listing. */
  async function handleBooked(message: string): Promise<void> {
    setSelected(null);
    setNotice(message);
    await load();
  }

  return (
    <>
      <section className="py-10 sm:py-14">
        <h1 className="text-4xl font-black tracking-tight text-balance sm:text-5xl">
          Find your next{' '}
          <span className="bg-gradient-to-r from-accent-400 to-fuchsia-400 bg-clip-text text-transparent">
            great night out
          </span>
        </h1>
        <p className="mt-3 max-w-xl text-base text-ink-300">
          Concerts, conferences, sport and theatre — browse what's coming up and
          book your seats in a couple of clicks.
        </p>
      </section>

      <SearchFilters onSearch={handleSearch} busy={searching} />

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

      {loading ? (
        <Spinner label="Loading events" />
      ) : events.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title={searched ? 'No events match those filters' : 'No upcoming events'}
            description={
              searched
                ? 'Try widening your search, or clear the filters to see everything that is on.'
                : 'Once an administrator adds an event, it will show up here.'
            }
          />
        </div>
      ) : (
        <section className="mt-6" aria-label="Upcoming events">
          <p className="mb-3 text-sm text-ink-400">
            {events.length} event{events.length === 1 ? '' : 's'}
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                canBook={Boolean(user)}
                // Signed-out visitors go to sign-in rather than opening a
                // dialog whose confirm button could only ever fail.
                onBook={(chosen) =>
                  user ? setSelected(chosen) : navigate('/login')
                }
              />
            ))}
          </div>
        </section>
      )}

      <BookingDialog
        event={selected}
        onClose={() => setSelected(null)}
        onBooked={(message) => void handleBooked(message)}
      />
    </>
  );
}

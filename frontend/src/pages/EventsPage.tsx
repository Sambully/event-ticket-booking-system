import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, ApiError } from '../lib/api';
import { staggerDelay } from '../lib/constants';
import { useAuth } from '../context/AuthContext';
import { EventCard } from '../components/EventCard';
import { BookingDialog } from '../components/BookingDialog';
import { SearchFilters } from '../components/SearchFilters';
import {
  Alert,
  EmptyState,
  ResultSummary,
  Spinner,
} from '../components/Feedback';
import type { Event, EventSearchFilters, PageMeta } from '../lib/types';

export function EventsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [events, setEvents] = useState<Event[]>([]);
  // How many events matched, which is not how many came back once the page
  // limit applies. Null until the first response.
  const [meta, setMeta] = useState<PageMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [selected, setSelected] = useState<Event | null>(null);
  const [searched, setSearched] = useState(false);

  const load = useCallback(async (): Promise<void> => {
    setError(null);
    try {
      const page = await api.listEvents();
      setEvents(page.events);
      setMeta(page.meta);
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
      const page = hasFilter
        ? await api.searchEvents(filters)
        : await api.listEvents();
      setEvents(page.events);
      setMeta(page.meta);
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
      <section className="animate-fade pt-8 pb-2">
        <div className="marquee px-7 py-12 sm:px-12 sm:py-16">
          {/* A row of perforations along the top edge, the way a strip of
              tickets tears off a roll. Decorative, so it is hidden. */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-px opacity-40"
            style={{
              backgroundImage:
                'repeating-linear-gradient(90deg, rgb(255 255 255 / 0.9) 0 6px, transparent 6px 14px)',
            }}
          />

          <p className="text-[11px] font-semibold tracking-[0.22em] text-white/55 uppercase">
            Box office · Now booking
          </p>
          <h1 className="display mt-4 max-w-2xl text-5xl text-balance text-white sm:text-[4rem]">
            Find your next great night out.
          </h1>
          <p className="mt-5 max-w-lg text-base text-white/70">
            Concerts, conferences, sport and theatre — browse what&rsquo;s
            coming up and book your seats in a couple of clicks.
          </p>
        </div>
      </section>

      <div className="animate-rise mt-8 [animation-delay:80ms]">
        <SearchFilters onSearch={handleSearch} busy={searching} />
      </div>

      {notice && (
        <div className="animate-rise mt-4">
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
        <section className="mt-8" aria-label="Upcoming events">
          <ResultSummary
            shown={events.length}
            total={meta?.total ?? events.length}
            noun="event"
            hint="Search or filter to reach the rest."
          />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event, index) => (
              <div
                key={event.id}
                className="animate-rise"
                // A short stagger, capped so a full page of results does not
                // leave the last card waiting on a queue.
                style={{ animationDelay: staggerDelay(index) }}
              >
                <EventCard
                  event={event}
                  canBook={Boolean(user)}
                  // Signed-out visitors go to sign-in rather than opening a
                  // dialog whose confirm button could only ever fail.
                  onBook={(chosen) =>
                    user ? setSelected(chosen) : navigate('/login')
                  }
                />
              </div>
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

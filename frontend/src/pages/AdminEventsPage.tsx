import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '../lib/api';
import {
  formatDateTime,
  formatPrice,
  titleCase,
  toDateTimeLocal,
} from '../lib/format';
import { Alert, Spinner } from '../components/Feedback';
import { EVENT_CATEGORIES, type Event, type EventCategory } from '../lib/types';

interface FormState {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  ticketPrice: string;
  seatsAvailable: string;
}

const BLANK: FormState = {
  eventCode: '',
  name: '',
  venue: '',
  category: 'CONCERT',
  dateTime: '',
  ticketPrice: '',
  seatsAvailable: '',
};

export function AdminEventsPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<FormState>(BLANK);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (): Promise<void> => {
    try {
      setEvents((await api.listEvents()).events);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Could not load events.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]): void =>
    setForm((current) => ({ ...current, [key]: value }));

  function startEdit(event: Event): void {
    setEditingId(event.id);
    setForm({
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      dateTime: toDateTimeLocal(event.dateTime),
      ticketPrice: String(event.ticketPrice),
      seatsAvailable: String(event.seatsAvailable),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function resetForm(): void {
    setEditingId(null);
    setForm(BLANK);
  }

  async function handleSubmit(formEvent: React.FormEvent): Promise<void> {
    formEvent.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);

    // Numbers are converted here: the API rejects numeric strings on purpose.
    const base = {
      eventCode: form.eventCode.trim(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category,
      dateTime: new Date(form.dateTime).toISOString(),
      ticketPrice: Number(form.ticketPrice),
    };

    // seatsAvailable is only settable at creation. Afterwards the live count
    // belongs to the booking flow, and the API refuses it here - seats are
    // adjusted with "Add seats" instead.
    const payload = editingId
      ? base
      : { ...base, seatsAvailable: Number(form.seatsAvailable) };

    try {
      if (editingId) {
        await api.updateEvent(editingId, payload);
        setNotice(`Updated "${payload.name}".`);
      } else {
        await api.createEvent(payload);
        setNotice(`Created "${payload.name}".`);
      }
      resetForm();
      await load();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Could not save the event.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(event: Event): Promise<void> {
    // Deleting an event removes its bookings too, so make that explicit.
    const confirmed = window.confirm(
      `Delete "${event.name}"? This also removes every booking for it and cannot be undone.`,
    );
    if (!confirmed) return;

    setBusy(true);
    setError(null);
    try {
      await api.deleteEvent(event.id);
      setNotice(`Deleted "${event.name}".`);
      if (editingId === event.id) resetForm();
      await load();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Could not delete.');
    } finally {
      setBusy(false);
    }
  }

  async function handleAddSeats(event: Event): Promise<void> {
    const entered = window.prompt(`How many seats to add to "${event.name}"?`, '50');
    if (entered === null) return;

    const seats = Number(entered);
    if (!Number.isInteger(seats) || seats < 1) {
      setError('Enter a whole number of seats, at least 1.');
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const updated = await api.addSeats(event.id, seats);
      setNotice(`Added ${seats} seats to "${event.name}" (now ${updated.seatsAvailable}).`);
      await load();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Could not add seats.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="py-12">
      <h1 className="display text-4xl text-ink-900">Manage events</h1>
      <p className="mt-2 text-sm text-ink-500">
        Create, update and remove events, and top up seats.
      </p>

      <form onSubmit={handleSubmit} className="card mt-8 p-5 sm:p-6">
        <h2 className="text-base font-semibold text-ink-900">
          {editingId ? 'Edit event' : 'Add a new event'}
        </h2>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="eventCode" className="label">Event code</label>
            <input
              id="eventCode"
              required
              className="input"
              placeholder="CONCERT-003"
              value={form.eventCode}
              onChange={(e) => update('eventCode', e.target.value)}
            />
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="name" className="label">Name</label>
            <input
              id="name"
              required
              className="input"
              value={form.name}
              onChange={(e) => update('name', e.target.value)}
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="venue" className="label">Venue</label>
            <input
              id="venue"
              required
              className="input"
              value={form.venue}
              onChange={(e) => update('venue', e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="category" className="label">Category</label>
            <select
              id="category"
              className="input"
              value={form.category}
              onChange={(e) => update('category', e.target.value as EventCategory)}
            >
              {EVENT_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {titleCase(category)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="dateTime" className="label">Date and time</label>
            <input
              id="dateTime"
              type="datetime-local"
              required
              // Events must be in the future; mirror that in the picker so
              // the rule is visible before a round trip.
              min={toDateTimeLocal(new Date().toISOString())}
              className="input"
              value={form.dateTime}
              onChange={(e) => update('dateTime', e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="ticketPrice" className="label">Ticket price (₹)</label>
            <input
              id="ticketPrice"
              type="number"
              min={0}
              step="0.01"
              required
              className="input"
              value={form.ticketPrice}
              onChange={(e) => update('ticketPrice', e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="seatsAvailable" className="label">Seats available</label>
            <input
              id="seatsAvailable"
              type="number"
              min={0}
              step={1}
              required={!editingId}
              disabled={Boolean(editingId)}
              aria-describedby="seats-hint"
              className="input"
              value={form.seatsAvailable}
              onChange={(e) => update('seatsAvailable', e.target.value)}
            />
            <p id="seats-hint" className="mt-1.5 text-xs text-ink-500">
              {editingId
                ? 'Use "Add seats" to change capacity once an event exists.'
                : 'Set the starting capacity.'}
            </p>
          </div>
        </div>

        {error && <div className="mt-4"><Alert>{error}</Alert></div>}
        {notice && <div className="mt-4"><Alert tone="success">{notice}</Alert></div>}

        <div className="mt-5 flex gap-2">
          <button type="submit" className="btn-primary" disabled={busy}>
            {busy ? 'Saving…' : editingId ? 'Save changes' : 'Create event'}
          </button>
          {editingId && (
            <button type="button" className="btn-ghost" onClick={resetForm} disabled={busy}>
              Cancel edit
            </button>
          )}
        </div>
      </form>

      {loading ? (
        <Spinner label="Loading events" />
      ) : (
        <div className="card mt-8 overflow-hidden">
          <div className="overflow-x-auto">
          <table className="w-full min-w-[46rem] text-left text-sm">
            <thead className="border-b border-line bg-sunken/60 text-[11px] tracking-wider text-ink-500 uppercase">
              <tr>
                <th scope="col" className="px-4 py-3">Event</th>
                <th scope="col" className="px-4 py-3">When</th>
                <th scope="col" className="px-4 py-3">Price</th>
                <th scope="col" className="px-4 py-3">Seats</th>
                <th scope="col" className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {events.map((event) => (
                <tr key={event.id} className="transition-colors hover:bg-sunken/50">
                  <td className="px-4 py-3">
                    <p className="font-medium text-ink-900">{event.name}</p>
                    <p className="mt-0.5 font-mono text-xs text-ink-400">
                      {event.eventCode} · {event.venue}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap text-ink-600">
                    {formatDateTime(event.dateTime)}
                  </td>
                  <td className="tnum px-4 py-3.5 text-ink-600">
                    {formatPrice(event.ticketPrice)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={
                        event.seatsAvailable === 0
                          ? 'font-medium text-claret-700'
                          : 'text-ink-600'
                      }
                    >
                      {event.seatsAvailable}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        className="btn-ghost px-3 py-1.5 text-xs whitespace-nowrap"
                        onClick={() => void handleAddSeats(event)}
                        disabled={busy}
                      >
                        Add seats
                      </button>
                      <button
                        type="button"
                        className="btn-ghost px-3 py-1.5 text-xs whitespace-nowrap"
                        onClick={() => startEdit(event)}
                        disabled={busy}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn-danger px-3 py-1.5 text-xs whitespace-nowrap"
                        onClick={() => void handleDelete(event)}
                        disabled={busy}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      )}
    </div>
  );
}

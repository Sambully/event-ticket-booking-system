import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EventsPage } from '../src/pages/EventsPage';
import { api } from '../src/lib/api';
import { anEvent, renderWithProviders } from './helpers/render';

vi.mock('../src/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/lib/api')>();
  return {
    ...actual,
    api: {
      ...actual.api,
      listEvents: vi.fn(),
      searchEvents: vi.fn(),
    },
  };
});

const listEvents = vi.mocked(api.listEvents);
const searchEvents = vi.mocked(api.searchEvents);

const manyEvents = (count: number) =>
  Array.from({ length: count }, () => anEvent());

beforeEach(() => {
  listEvents.mockReset();
  searchEvents.mockReset();
});

/**
 * The listing is capped at the largest page the API will serve. Until now
 * the client threw the page metadata away and counted the rows it happened
 * to receive, so a user looking at a truncated list was told that was all
 * there was - the one number on the page was wrong in exactly the situation
 * where it mattered.
 */
describe('the events list reports how many events there are', () => {
  it('says how many of the total are being shown when the list is cut short', async () => {
    listEvents.mockResolvedValue({
      events: manyEvents(100),
      meta: { total: 243, limit: 100, offset: 0 },
    });

    renderWithProviders(<EventsPage />);

    expect(
      await screen.findByText(/showing 100 of 243 events/i),
    ).toBeInTheDocument();
  });

  it('tells the user how to reach the events it could not show', async () => {
    listEvents.mockResolvedValue({
      events: manyEvents(100),
      meta: { total: 243, limit: 100, offset: 0 },
    });

    renderWithProviders(<EventsPage />);

    // A bare count leaves the user with no way to act on it.
    expect(await screen.findByText(/search or filter/i)).toBeInTheDocument();
  });

  it('gives a plain count when nothing has been cut off', async () => {
    listEvents.mockResolvedValue({
      events: manyEvents(8),
      meta: { total: 8, limit: 100, offset: 0 },
    });

    renderWithProviders(<EventsPage />);

    expect(await screen.findByText(/showing 8 events/i)).toBeInTheDocument();
    expect(screen.queryByText(/of 8 events/i)).not.toBeInTheDocument();
  });

  it('counts a single event in the singular', async () => {
    listEvents.mockResolvedValue({
      events: manyEvents(1),
      meta: { total: 1, limit: 100, offset: 0 },
    });

    renderWithProviders(<EventsPage />);

    expect(await screen.findByText(/showing 1 event$/i)).toBeInTheDocument();
  });

  it('reports the search total, not the unfiltered one', async () => {
    listEvents.mockResolvedValue({
      events: manyEvents(8),
      meta: { total: 8, limit: 100, offset: 0 },
    });
    searchEvents.mockResolvedValue({
      events: manyEvents(100),
      meta: { total: 140, limit: 100, offset: 0 },
    });

    const { container } = renderWithProviders(<EventsPage />);
    await screen.findByText(/showing 8 events/i);

    const form = container.querySelector('form');
    const input = screen.getByPlaceholderText(/search events by name/i);
    (input as HTMLInputElement).value = 'live';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    form?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    await waitFor(() =>
      expect(screen.getByText(/showing 100 of 140 events/i)).toBeInTheDocument(),
    );
  });
});

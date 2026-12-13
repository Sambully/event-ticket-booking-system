import { useState } from 'react';
import { EVENT_CATEGORIES, type EventSearchFilters } from '../lib/types';
import { titleCase } from '../lib/format';
import { SearchIcon, SlidersIcon } from './icons';

const EMPTY: EventSearchFilters = {
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

/**
 * Search and filter panel.
 *
 * Secondary filters stay collapsed by default so the common case - typing a
 * name - is not buried in a wall of inputs.
 */
export function SearchFilters({
  onSearch,
  busy,
}: {
  onSearch: (filters: EventSearchFilters) => void;
  busy: boolean;
}) {
  const [filters, setFilters] = useState<EventSearchFilters>(EMPTY);
  const [expanded, setExpanded] = useState(false);

  const update = <K extends keyof EventSearchFilters>(
    key: K,
    value: EventSearchFilters[K],
  ): void => setFilters((current) => ({ ...current, [key]: value }));

  const activeCount = Object.entries(filters).filter(
    ([key, value]) => key !== 'name' && String(value ?? '').trim() !== '',
  ).length;

  function handleSubmit(submitEvent: React.FormEvent): void {
    submitEvent.preventDefault();
    onSearch(filters);
  }

  function handleReset(): void {
    setFilters(EMPTY);
    onSearch(EMPTY);
  }

  return (
    <form onSubmit={handleSubmit} className="card p-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <label htmlFor="search-name" className="sr-only">
            Search events by name
          </label>
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input
            id="search-name"
            type="search"
            className="input pl-9"
            placeholder="Search events by name…"
            value={filters.name}
            onChange={(e) => update('name', e.target.value)}
          />
        </div>
        <div className="flex gap-2">
          <button type="submit" className="btn-primary flex-1 sm:flex-none" disabled={busy}>
            {busy ? 'Searching…' : 'Search'}
          </button>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => setExpanded((open) => !open)}
            aria-expanded={expanded}
          >
            <SlidersIcon className="h-4 w-4" />
            Filters
            {activeCount > 0 && (
              <span className="grid h-5 min-w-5 place-items-center rounded-full bg-ink-900 px-1 text-[11px] font-semibold text-white">
                {activeCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="mt-4 grid gap-4 border-t border-line pt-5 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="filter-venue" className="label">
              Venue
            </label>
            <input
              id="filter-venue"
              className="input"
              placeholder="Any venue"
              value={filters.venue}
              onChange={(e) => update('venue', e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="filter-category" className="label">
              Category
            </label>
            <select
              id="filter-category"
              className="input"
              value={filters.category}
              onChange={(e) =>
                update('category', e.target.value as EventSearchFilters['category'])
              }
            >
              <option value="">All categories</option>
              {EVENT_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {titleCase(category)}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="filter-min-price" className="label">
                Min ₹
              </label>
              <input
                id="filter-min-price"
                type="number"
                min={0}
                className="input"
                placeholder="0"
                value={filters.minPrice}
                onChange={(e) => update('minPrice', e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="filter-max-price" className="label">
                Max ₹
              </label>
              <input
                id="filter-max-price"
                type="number"
                min={0}
                className="input"
                placeholder="Any"
                value={filters.maxPrice}
                onChange={(e) => update('maxPrice', e.target.value)}
              />
            </div>
          </div>

          <div>
            <label htmlFor="filter-start" className="label">
              From date
            </label>
            <input
              id="filter-start"
              type="date"
              className="input"
              value={filters.startDate}
              onChange={(e) => update('startDate', e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="filter-end" className="label">
              To date
            </label>
            <input
              id="filter-end"
              type="date"
              className="input"
              value={filters.endDate}
              onChange={(e) => update('endDate', e.target.value)}
            />
          </div>

          <div className="flex items-end">
            <button type="button" className="btn-ghost w-full" onClick={handleReset}>
              Clear all filters
            </button>
          </div>
        </div>
      )}
    </form>
  );
}

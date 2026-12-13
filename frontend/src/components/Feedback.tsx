import { AlertIcon, CheckIcon } from './icons';

/** Small shared presentational pieces: alerts, spinner and empty state. */

export function Alert({
  tone = 'error',
  children,
}: {
  tone?: 'error' | 'success';
  children: React.ReactNode;
}) {
  const tones = {
    error: {
      box: 'border-claret-100 bg-claret-50 text-claret-700',
      Icon: AlertIcon,
    },
    success: {
      box: 'border-brand-100 bg-brand-50 text-brand-800',
      Icon: CheckIcon,
    },
  };

  const { box, Icon } = tones[tone];

  return (
    <div
      // `alert` makes screen readers announce the message as soon as it appears.
      role="alert"
      className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-3 text-sm ${box}`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <span className="min-w-0">{children}</span>
    </div>
  );
}

export function Spinner({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-20 text-ink-500">
      <span
        aria-hidden="true"
        className="h-4 w-4 animate-spin rounded-full border-2 border-line-strong border-t-ink-700"
      />
      <span className="text-sm">{label}…</span>
    </div>
  );
}

export function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-xl border border-dashed border-line-strong bg-surface/60 px-6 py-16 text-center">
      <p className="display text-xl text-ink-900">{title}</p>
      <p className="mx-auto mt-2 max-w-sm text-sm text-ink-500">
        {description}
      </p>
    </div>
  );
}

/**
 * The count above a list.
 *
 * A list is capped at the largest page the API will serve, so the number of
 * rows on screen is not always the number that matched. When it is not, this
 * says so and points at the only control that can narrow the set - a count
 * the user cannot act on is just a number.
 */
export function ResultSummary({
  shown,
  total,
  noun,
  hint,
}: {
  shown: number;
  total: number;
  noun: string;
  hint: string;
}) {
  const truncated = total > shown;
  const plural = total === 1 ? noun : `${noun}s`;

  return (
    <div className="mb-4 flex flex-wrap items-baseline gap-x-2 gap-y-1">
      <p className="text-sm text-ink-500">
        {truncated
          ? `Showing ${shown} of ${total} ${plural}`
          : `Showing ${shown} ${plural}`}
      </p>
      {truncated && <p className="text-sm text-ink-400">{hint}</p>}
    </div>
  );
}

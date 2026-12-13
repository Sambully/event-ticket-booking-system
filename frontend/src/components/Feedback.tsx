/** Small shared presentational pieces: alerts, spinner and empty state. */

export function Alert({
  tone = 'error',
  children,
}: {
  tone?: 'error' | 'success';
  children: React.ReactNode;
}) {
  const tones = {
    error: 'border-rose-500/30 bg-rose-500/10 text-rose-200',
    success: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200',
  };

  return (
    <div
      // `alert` makes screen readers announce the message as soon as it appears.
      role="alert"
      className={`rounded-xl border px-4 py-3 text-sm ${tones[tone]}`}
    >
      {children}
    </div>
  );
}

export function Spinner({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-ink-400">
      <span
        aria-hidden="true"
        className="h-5 w-5 animate-spin rounded-full border-2 border-ink-700 border-t-accent-400"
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
    <div className="card px-6 py-16 text-center">
      <p className="text-base font-semibold text-ink-100">{title}</p>
      <p className="mx-auto mt-1.5 max-w-sm text-sm text-ink-400">
        {description}
      </p>
    </div>
  );
}

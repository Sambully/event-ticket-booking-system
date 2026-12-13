/**
 * Inline icons.
 *
 * Drawn on a shared 24px grid with a 1.5 stroke so they sit together at any
 * size, and inherit `currentColor` so a single text colour drives icon and
 * label alike. They replace the emoji the first pass used, which rendered as
 * a different typeface on every platform and read as decoration rather than
 * as part of the interface.
 *
 * Every icon here is presentational: the meaning is always in adjacent text,
 * so they are hidden from assistive technology.
 */

type IconProps = { className?: string };

const base = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  focusable: false,
};

export function TicketIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M4 8.5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v1a2.5 2.5 0 0 0 0 5v1a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-1a2.5 2.5 0 0 0 0-5v-1Z" />
      <path d="M14 7v2M14 15v2" strokeDasharray="0.1 3.4" />
    </svg>
  );
}

export function PinIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M19 10.5c0 4.5-7 10-7 10s-7-5.5-7-10a7 7 0 1 1 14 0Z" />
      <circle cx="12" cy="10.5" r="2.5" />
    </svg>
  );
}

export function ClockIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg {...base} className={className}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 1.75" />
    </svg>
  );
}

export function SearchIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg {...base} className={className}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4 4" />
    </svg>
  );
}

export function SlidersIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M5 7h10M18.5 7H19M5 12h3M11.5 12H19M5 17h8M16.5 17H19" />
      <circle cx="16.5" cy="7" r="1.75" />
      <circle cx="9.75" cy="12" r="1.75" />
      <circle cx="14.75" cy="17" r="1.75" />
    </svg>
  );
}

export function CheckIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="m5 12.5 4.5 4.5L19 7" />
    </svg>
  );
}

export function AlertIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg {...base} className={className}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 8v4.5M12 15.75v.5" />
    </svg>
  );
}

export function PlusIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M12 5.5v13M5.5 12h13" />
    </svg>
  );
}

export function MinusIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M5.5 12h13" />
    </svg>
  );
}

export function ArrowRightIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

/**
 * The rule struck across a cancelled ticket.
 *
 * A straight line, corner to corner. A straight line is the one shape that
 * survives `preserveAspectRatio="none"` unchanged - it stays straight at any
 * card proportion, where a curve drawn for a wide desktop row flattens on
 * the wide one and rears up on a narrow phone one.
 *
 * `vectorEffect="non-scaling-stroke"` keeps the rule a constant width while
 * the box is stretched; without it the stroke thins as the card grows.
 *
 * Decorative: the status is already stated in the chip and on the button,
 * so this is hidden from assistive technology.
 */
export function CancelledSlash({ className = '' }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      fill="none"
      className={className}
    >
      <line
        x1="1"
        y1="99"
        x2="99"
        y2="1"
        stroke="currentColor"
        strokeWidth={1.5}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

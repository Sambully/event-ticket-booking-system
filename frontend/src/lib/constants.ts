/**
 * Values that more than one module depends on.
 *
 * Two of these mirror rules the API enforces. The server remains the
 * authority - the UI copies them only so it does not offer an action that is
 * certain to be refused, and keeping them named and in one place means a
 * change on the server has a single place to land rather than several bare
 * numbers to hunt down.
 */

/** The most tickets the API will accept in a single booking. */
export const MAX_TICKETS_PER_BOOKING = 10;

/**
 * The largest page the API will serve. The UI shows one long list rather
 * than paging, so it asks for this and reports the total alongside, which
 * tells the user when there is more than the list is showing.
 */
export const PAGE_LIMIT = 100;

/** Milliseconds between the entrance of one list item and the next. */
const STAGGER_STEP_MS = 45;

/**
 * How many items stagger before the delay stops growing. Without a cap a
 * full page of results leaves the last card waiting on a visible queue.
 */
const STAGGER_CAP = 8;

/** The entrance delay for the item at `index`, ready for `animationDelay`. */
export const staggerDelay = (index: number): string =>
  `${Math.min(index, STAGGER_CAP) * STAGGER_STEP_MS}ms`;

/**
 * How far a ticket's padding insets the perforation, as a CSS length. The
 * tear's notches are positioned against it, so the card and the row that
 * reuses the same treatment have to agree on one value.
 */
export const TICKET_PAD = '1.25rem';

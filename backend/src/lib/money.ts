/**
 * Money helpers.
 *
 * Prices are persisted as an integer number of minor units (paise) so that
 * arithmetic on totals is exact. The API speaks in major units (rupees) because
 * that is what clients expect, so conversion happens at the boundary only.
 */

const MINOR_UNITS_PER_MAJOR = 100;

/** Convert a major-unit amount (e.g. 499.50) to minor units (49950). */
export function toMinorUnits(major: number): number {
  return Math.round(major * MINOR_UNITS_PER_MAJOR);
}

/** Convert a minor-unit amount (49950) back to major units (499.5). */
export function toMajorUnits(minor: number): number {
  return minor / MINOR_UNITS_PER_MAJOR;
}

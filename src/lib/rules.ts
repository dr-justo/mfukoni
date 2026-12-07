/**
 * The rules a monthly salary is worked out by, each as the law or the body
 * that sets it gives it. Shilling amounts are whole shillings a month; rates
 * are hundredths of a per cent, so that 2.75% is 275 and no sum is done in
 * fractions. `source` names an entry in src/content/sources.ts.
 */
/** The day every source was last read, and the rules found to be in force. */
export const READ_ON_DATE = "2026-12-07";
export const READ_ON = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" }).format(
  new Date(READ_ON_DATE),
);

/** How long the rules are trusted without being read again. */
const TRUSTED_FOR_DAYS = 120;

/** Whether the rules have gone unread for too long, at a moment given in milliseconds. */
export const isStale = (now: number) => now - Date.parse(READ_ON_DATE) > TRUSTED_FOR_DAYS * 86_400_000;

export const RULES = {
  /** Income tax on taxable pay for the month, band by band. A width of null is everything above. */
  bands: [
    { width: 24_000, rate: 1000 },
    { width: 8_333, rate: 2500 },
    { width: 467_667, rate: 3000 },
    { width: 300_000, rate: 3250 },
    { width: null, rate: 3500 },
  ],
  /** Taken off the tax of every resident. */
  personalRelief: 2_400,
  /** Taken off the tax: a share of the premiums paid, up to a cap. */
  insuranceRelief: { rate: 1500, cap: 5_000 },
  /** National Social Security Fund: the same rate on two tiers of pay, matched by the employer. */
  nssf: { rate: 600, lowerLimit: 9_000, upperLimit: 108_000 },
  /** Social Health Insurance Fund: a share of gross pay, with a floor. */
  shif: { rate: 275, minimum: 300 },
  /** Affordable Housing Levy: a share of gross pay, matched by the employer. */
  housingLevy: { rate: 150 },
  /** What may come off taxable pay for retirement saving, NSSF included: the least of what was paid, a share of pay, and a cap. */
  retirement: { share: 3000, cap: 30_000 },
  /** What may come off taxable pay for interest on a loan for the home you live in. */
  mortgageInterest: { cap: 30_000 },
} as const;

export type Rules = typeof RULES;

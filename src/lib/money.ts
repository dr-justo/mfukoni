const WHOLE = new Intl.NumberFormat("en-KE", { maximumFractionDigits: 0 });
const EXACT = new Intl.NumberFormat("en-KE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Cents as shillings and cents: 7044165 is "70,441.65". */
export const money = (cents: number) => EXACT.format(cents / 100);

/** Whole shillings with their commas: 108000 is "108,000". */
export const shillings = (amount: number) => WHOLE.format(amount);

/** A rate in hundredths of a per cent, as it is said: 275 is "2.75%". */
export const percent = (rate: number) => `${rate / 100}%`;

/** The digits someone typed, as cents. Anything that is not a digit is ignored. */
export function parseShillings(text: string): number {
  const digits = text.replace(/\D/g, "").slice(0, 9);
  return digits ? Number(digits) * 100 : 0;
}

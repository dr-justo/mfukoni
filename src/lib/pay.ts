import { RULES, type Rules } from "./rules";

/** Every amount in this file is in cents, so that sums are exact. */
const CENTS = 100;

/** A share of an amount, to the nearest cent. `rate` is in hundredths of a per cent. */
const share = (amount: number, rate: number) => Math.round((amount * rate) / 10_000);

export interface PayInput {
  /** Gross pay for the month. */
  gross: number;
  /** What the employee pays into a registered pension, provident or individual retirement fund, on top of NSSF. */
  pension: number;
  /** Interest paid in the month on a loan for the home the employee lives in. */
  mortgage: number;
  /** Premiums paid in the month for life, education or health insurance. */
  premiums: number;
}

export interface BandLine {
  /** Where the band starts and ends. `to` is null for the last band. */
  from: number;
  to: number | null;
  rate: number;
  /** How much of the taxable pay falls in the band, and the tax on it. */
  amount: number;
  tax: number;
}

export interface Pay {
  gross: number;
  nssf: { tierOne: number; tierTwo: number; total: number };
  shif: number;
  housingLevy: number;
  pension: number;
  /** Retirement saving that comes off taxable pay, and which of the three limits set it. */
  retirement: { paid: number; allowed: number; limit: "paid" | "share" | "cap" };
  mortgage: { paid: number; allowed: number };
  taxable: number;
  bands: BandLine[];
  taxBeforeRelief: number;
  personalRelief: number;
  insuranceRelief: number;
  paye: number;
  /** Everything that leaves the salary before it is paid. */
  deductions: number;
  net: number;
  /** What the employer pays on top of the salary. */
  employer: { nssf: number; housingLevy: number };
}

const NOTHING: PayInput = { gross: 0, pension: 0, mortgage: 0, premiums: 0 };

/** Work out a month's pay. Amounts in and out are in cents. */
export function workOut(input: Partial<PayInput>, rules: Rules = RULES): Pay {
  const { gross, pension, mortgage, premiums } = { ...NOTHING, ...input };

  const lower = rules.nssf.lowerLimit * CENTS;
  const upper = rules.nssf.upperLimit * CENTS;
  const tierOne = share(Math.min(gross, lower), rules.nssf.rate);
  const tierTwo = share(Math.max(0, Math.min(gross, upper) - lower), rules.nssf.rate);
  const nssf = tierOne + tierTwo;

  const shif = gross > 0 ? Math.max(share(gross, rules.shif.rate), rules.shif.minimum * CENTS) : 0;
  const housingLevy = share(gross, rules.housingLevy.rate);

  // Retirement saving comes off taxable pay up to the least of three amounts.
  const paid = nssf + pension;
  const byShare = share(gross, rules.retirement.share);
  const byCap = rules.retirement.cap * CENTS;
  const allowed = Math.min(paid, byShare, byCap);
  const limit = allowed === paid ? "paid" : allowed === byCap ? "cap" : "share";

  const mortgageAllowed = Math.min(mortgage, rules.mortgageInterest.cap * CENTS);
  const taxable = Math.max(0, gross - housingLevy - shif - allowed - mortgageAllowed);

  const bands: BandLine[] = [];
  let from = 0;
  for (const band of rules.bands) {
    const to = band.width === null ? null : from + band.width * CENTS;
    const amount = Math.max(0, Math.min(taxable, to ?? Infinity) - from);
    bands.push({ from, to, rate: band.rate, amount, tax: share(amount, band.rate) });
    from = to ?? from;
  }
  const taxBeforeRelief = bands.reduce((sum, band) => sum + band.tax, 0);

  const personalRelief = rules.personalRelief * CENTS;
  const insuranceRelief = Math.min(
    share(premiums, rules.insuranceRelief.rate),
    rules.insuranceRelief.cap * CENTS,
  );
  const paye = Math.max(0, taxBeforeRelief - personalRelief - insuranceRelief);

  const deductions = nssf + shif + housingLevy + pension + paye;
  return {
    gross,
    nssf: { tierOne, tierTwo, total: nssf },
    shif,
    housingLevy,
    pension,
    retirement: { paid, allowed, limit },
    mortgage: { paid: mortgage, allowed: mortgageAllowed },
    taxable,
    bands,
    taxBeforeRelief,
    personalRelief,
    insuranceRelief,
    paye,
    deductions,
    net: gross - deductions,
    employer: { nssf, housingLevy },
  };
}

/** The most the search for a salary will consider: a hundred million shillings a month. */
const CEILING = 100_000_000;

/**
 * The smallest gross pay, in whole shillings, that leaves at least `net` to
 * take home. Each extra shilling of gross adds to the net, so the answer is
 * found by halving. Returns null when no salary under the ceiling does it.
 */
export function grossFor(net: number, input: Omit<Partial<PayInput>, "gross"> = {}, rules: Rules = RULES) {
  const reaches = (shillings: number) => workOut({ ...input, gross: shillings * CENTS }, rules).net >= net;
  if (net <= 0) return 0;
  if (!reaches(CEILING)) return null;
  let low = 1;
  let high = CEILING;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (reaches(middle)) high = middle;
    else low = middle + 1;
  }
  return low * CENTS;
}

/**
 * How a second salary differs from a first: in gross pay, in take-home pay,
 * and the share of the difference in gross pay that is take-home pay.
 */
export function difference(first: Pay, second: Pay) {
  const gross = second.gross - first.gross;
  const net = second.net - first.net;
  return { gross, net, kept: gross === 0 ? null : net / gross };
}

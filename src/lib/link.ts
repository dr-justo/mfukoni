/**
 * What is typed into the calculator, as the end of a link. The figures go
 * after the "#": a browser keeps that part of an address to itself and does
 * not send it to a server, so a shared link gives nothing away in transit.
 */

/** Everything the calculator is given. Amounts are in cents. */
export interface Inputs {
  /** True when the amount is the take-home pay wanted, and the gross pay is what is looked for. */
  backwards: boolean;
  amount: number;
  /** A second gross salary to compare with the first. Nothing when it is 0. */
  other: number;
  pension: number;
  mortgage: number;
  premiums: number;
}

export const START: Inputs = {
  backwards: false,
  amount: 100_000_00,
  other: 0,
  pension: 0,
  mortgage: 0,
  premiums: 0,
};

/** The letter each amount travels under. The main amount is "g" for gross pay or "n" for net. */
const KEYS = { other: "o", pension: "p", mortgage: "m", premiums: "i" } as const;

/** "g=100000&o=120000": whole shillings, and only the amounts that are not 0. */
export function encodeInputs(inputs: Inputs): string {
  const parts = [`${inputs.backwards ? "n" : "g"}=${inputs.amount / 100}`];
  for (const [name, key] of Object.entries(KEYS) as [keyof typeof KEYS, string][]) {
    if (inputs[name] > 0) parts.push(`${key}=${inputs[name] / 100}`);
  }
  return parts.join("&");
}

/** A whole number of shillings of at most nine digits, as cents. Anything else is not an amount. */
const cents = (text: string | null) => (text && /^\d{1,9}$/.test(text) ? Number(text) * 100 : null);

/** The inputs a link holds, or null when it holds none that can be read. */
export function decodeInputs(hash: string): Inputs | null {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  const gross = cents(params.get("g"));
  const net = cents(params.get("n"));
  const amount = gross ?? net;
  if (amount === null) return null;
  const inputs: Inputs = { ...START, backwards: gross === null, amount };
  for (const [name, key] of Object.entries(KEYS) as [keyof typeof KEYS, string][]) {
    inputs[name] = cents(params.get(key)) ?? 0;
  }
  return inputs;
}

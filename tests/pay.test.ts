import { describe, expect, it } from "vitest";

import { decodeInputs, encodeInputs, START } from "@/lib/link";
import { difference, grossFor, workOut } from "@/lib/pay";
import { isStale, READ_ON, READ_ON_DATE, RULES } from "@/lib/rules";

/** Shillings to cents, to keep the cases readable. */
const ksh = (amount: number) => Math.round(amount * 100);
const pay = (gross: number, extra: { pension?: number; mortgage?: number; premiums?: number } = {}) =>
  workOut({
    gross: ksh(gross),
    pension: ksh(extra.pension ?? 0),
    mortgage: ksh(extra.mortgage ?? 0),
    premiums: ksh(extra.premiums ?? 0),
  });

describe("the statutory contributions", () => {
  it("takes NSSF at 6% on two tiers, up to the upper limit", () => {
    expect(pay(5_000).nssf).toEqual({ tierOne: ksh(300), tierTwo: 0, total: ksh(300) });
    expect(pay(9_000).nssf).toEqual({ tierOne: ksh(540), tierTwo: 0, total: ksh(540) });
    expect(pay(50_000).nssf).toEqual({ tierOne: ksh(540), tierTwo: ksh(2_460), total: ksh(3_000) });
    expect(pay(108_000).nssf.total).toBe(ksh(6_480));
    expect(pay(900_000).nssf).toEqual({ tierOne: ksh(540), tierTwo: ksh(5_940), total: ksh(6_480) });
  });

  it("takes SHIF at 2.75% of gross pay, and never less than 300", () => {
    expect(pay(100_000).shif).toBe(ksh(2_750));
    expect(pay(45_000).shif).toBe(ksh(1_237.5));
    expect(pay(10_909).shif).toBe(ksh(300));
    expect(pay(8_000).shif).toBe(ksh(300));
  });

  it("takes the Housing Levy at 1.5% of gross pay", () => {
    expect(pay(100_000).housingLevy).toBe(ksh(1_500));
    expect(pay(33_333).housingLevy).toBe(ksh(500));
  });

  it("has the employer match NSSF and the Housing Levy", () => {
    expect(pay(100_000).employer).toEqual({ nssf: ksh(6_000), housingLevy: ksh(1_500) });
  });

  it("takes nothing from nothing", () => {
    const none = pay(0);
    expect(none.deductions).toBe(0);
    expect(none.net).toBe(0);
  });
});

describe("taxable pay", () => {
  it("is gross pay less the Housing Levy, SHIF and NSSF", () => {
    expect(pay(100_000).taxable).toBe(ksh(100_000 - 1_500 - 2_750 - 6_000));
  });

  it("counts a pension contribution with NSSF, up to 30,000 a month", () => {
    const some = pay(200_000, { pension: 10_000 });
    expect(some.retirement).toEqual({ paid: ksh(16_480), allowed: ksh(16_480), limit: "paid" });
    const much = pay(200_000, { pension: 40_000 });
    expect(much.retirement).toEqual({ paid: ksh(46_480), allowed: ksh(30_000), limit: "cap" });
    expect(much.taxable).toBe(ksh(200_000 - 3_000 - 5_500 - 30_000));
  });

  it("allows no more retirement saving than 30% of the pay", () => {
    const small = pay(40_000, { pension: 12_000 });
    expect(small.retirement).toEqual({ paid: ksh(14_400), allowed: ksh(12_000), limit: "share" });
  });

  it("takes off mortgage interest up to 30,000 a month", () => {
    expect(pay(300_000, { mortgage: 18_000 }).mortgage.allowed).toBe(ksh(18_000));
    const capped = pay(300_000, { mortgage: 45_000 });
    expect(capped.mortgage).toEqual({ paid: ksh(45_000), allowed: ksh(30_000) });
    expect(capped.taxable).toBe(ksh(300_000 - 4_500 - 8_250 - 6_480 - 30_000));
  });

  it("is never less than nothing", () => {
    expect(pay(20_000, { mortgage: 30_000 }).taxable).toBe(0);
  });
});

describe("income tax", () => {
  it("charges each band at its own rate", () => {
    const { bands, taxBeforeRelief } = pay(1_000_000, { pension: 30_000, mortgage: 25_000 });
    expect(bands.map((band) => [band.amount, band.tax])).toEqual([
      [ksh(24_000), ksh(2_400)],
      [ksh(8_333), ksh(2_083.25)],
      [ksh(467_667), ksh(140_300.1)],
      [ksh(300_000), ksh(97_500)],
      [ksh(102_500), ksh(35_875)],
    ]);
    expect(taxBeforeRelief).toBe(ksh(278_158.35));
  });

  it("puts the bands end to end", () => {
    const { bands } = pay(50_000);
    expect(bands.map((band) => band.from)).toEqual([0, 24_000, 32_333, 500_000, 800_000].map(ksh));
    expect(bands.at(-1)?.to).toBeNull();
    expect(bands.reduce((sum, band) => sum + band.amount, 0)).toBe(pay(50_000).taxable);
  });

  it("takes personal relief off the tax, and leaves no tax where the relief covers it", () => {
    expect(pay(100_000).paye).toBe(ksh(21_708.35 - 2_400));
    const low = pay(20_000);
    expect(low.taxBeforeRelief).toBe(ksh(1_795));
    expect(low.paye).toBe(0);
  });

  it("gives insurance relief at 15% of premiums, up to 5,000 a month", () => {
    expect(pay(150_000, { premiums: 10_000 }).insuranceRelief).toBe(ksh(1_500));
    expect(pay(150_000, { premiums: 60_000 }).insuranceRelief).toBe(ksh(5_000));
    const withRelief = pay(150_000, { premiums: 10_000 });
    expect(pay(150_000).paye - withRelief.paye).toBe(ksh(1_500));
  });
});

/**
 * Four salaries worked through the calculator that the Kenya Revenue
 * Authority's PAYE page links to, on 7 December 2026, with NSSF entered as
 * the pension contribution. It shows whole shillings.
 */
describe("the same answers as the calculator KRA links to", () => {
  it.each([
    { gross: 100_000, extra: {}, taxable: 89_750, tax: 21_708, paye: 19_308 },
    { gross: 45_000, extra: {}, taxable: 40_388, tax: 6_900, paye: 4_500 },
    { gross: 20_000, extra: {}, taxable: 17_950, tax: 1_795, paye: 0 },
    {
      gross: 1_000_000,
      extra: { pension: 30_000 - 6_480, mortgage: 25_000, premiums: 60_000 },
      taxable: 902_500,
      tax: 278_158,
      paye: 270_758,
    },
  ])("on $gross a month", ({ gross, extra, taxable, tax, paye }) => {
    const result = pay(gross, extra);
    expect(Math.round(result.taxable / 100)).toBe(taxable);
    expect(Math.round(result.taxBeforeRelief / 100)).toBe(tax);
    expect(Math.round(result.paye / 100)).toBe(paye);
  });
});

describe("net pay", () => {
  it("is what is left when everything has been taken", () => {
    const result = pay(100_000);
    expect(result.net).toBe(ksh(100_000 - 6_000 - 2_750 - 1_500 - 19_308.35));
    expect(result.net).toBe(ksh(70_441.65));
  });

  it("is less by a pension contribution, but not by all of it", () => {
    const without = pay(120_000);
    const withPension = pay(120_000, { pension: 10_000 });
    expect(withPension.net).toBeLessThan(without.net);
    // 10,000 less tax at the 30% the top of this salary is charged.
    expect(without.net - withPension.net).toBe(ksh(7_000));
  });

  it("adds up, on every salary from nothing to two million", () => {
    for (let gross = 0; gross <= 2_000_000; gross += 1_237) {
      const result = pay(gross, { pension: gross * 0.05, mortgage: 12_000, premiums: 4_000 });
      const { nssf, shif, housingLevy, pension, paye, net } = result;
      expect(nssf.total + shif + housingLevy + pension + paye + net).toBe(result.gross);
      expect(paye).toBeGreaterThanOrEqual(0);
      expect(result.retirement.allowed).toBeLessThanOrEqual(ksh(RULES.retirement.cap));
    }
  });

  it("rises with every shilling of gross pay", () => {
    // The 300 shilling floor on SHIF is more than the smallest salaries, so the first of these are below nothing.
    let last = -Infinity;
    for (let gross = 1; gross <= 1_200_000; gross += 997) {
      const { net } = pay(gross);
      expect(net).toBeGreaterThan(last);
      last = net;
    }
  });
});

describe("working back from take-home pay", () => {
  it("finds the smallest salary that leaves enough", () => {
    for (const target of [15_000, 35_888, 70_441.65, 150_000, 500_000, 1_000_000]) {
      const gross = grossFor(ksh(target))!;
      expect(gross % 100).toBe(0);
      expect(workOut({ gross }).net).toBeGreaterThanOrEqual(ksh(target));
      expect(workOut({ gross: gross - 100 }).net).toBeLessThan(ksh(target));
    }
  });

  it("gives back the salary it was worked out from", () => {
    expect(grossFor(pay(100_000).net)).toBe(ksh(100_000));
    const extra = { pension: ksh(8_000), mortgage: ksh(20_000), premiums: ksh(3_000) };
    const net = workOut({ gross: ksh(260_000), ...extra }).net;
    expect(grossFor(net, extra)).toBe(ksh(260_000));
  });

  it("asks for nothing to take home nothing, and gives up on the impossible", () => {
    expect(grossFor(0)).toBe(0);
    expect(grossFor(ksh(99_000_000))).toBeNull();
  });
});

describe("how long the rules are trusted", () => {
  const day = 86_400_000;
  const read = Date.parse(READ_ON_DATE);

  it("names the day they were read", () => {
    expect(READ_ON).toBe("7 December 2026");
  });

  it("is 120 days, and no longer", () => {
    expect(isStale(read)).toBe(false);
    expect(isStale(read + 120 * day)).toBe(false);
    expect(isStale(read + 121 * day)).toBe(true);
  });
});

describe("comparing two offers", () => {
  it("gives the difference in gross pay, in take-home pay, and the share that is kept", () => {
    // 100,000 leaves 70,441.65 and 250,000 leaves 170,643.15, both worked by hand.
    const { gross, net, kept } = difference(pay(100_000), pay(250_000));
    expect(gross).toBe(ksh(150_000));
    expect(net).toBe(ksh(100_201.5));
    expect(kept).toBeCloseTo(0.66801, 5);
  });

  it("is the same size, the other way round, when the second offer pays less", () => {
    const { gross, net, kept } = difference(pay(250_000), pay(100_000));
    expect(gross).toBe(ksh(-150_000));
    expect(net).toBe(ksh(-100_201.5));
    expect(kept).toBeCloseTo(0.66801, 5);
  });

  it("has no share to give when the two pay the same", () => {
    expect(difference(pay(80_000), pay(80_000))).toEqual({ gross: 0, net: 0, kept: null });
  });
});

describe("a link to the figures", () => {
  const all = {
    backwards: false,
    amount: ksh(100_000),
    other: ksh(120_000),
    pension: ksh(5_000),
    mortgage: ksh(20_000),
    premiums: ksh(3_000),
  };

  it("carries only the amounts that are not 0, in whole shillings", () => {
    expect(encodeInputs(START)).toBe("g=100000");
    expect(encodeInputs(all)).toBe("g=100000&o=120000&p=5000&m=20000&i=3000");
    expect(encodeInputs({ ...START, backwards: true, amount: ksh(70_000) })).toBe("n=70000");
  });

  it("comes back as it went", () => {
    for (const inputs of [START, all, { ...all, backwards: true, other: 0 }]) {
      expect(decodeInputs(`#${encodeInputs(inputs)}`)).toEqual(inputs);
    }
  });

  it("reads nothing from a link that holds no amount, or one that is not a number", () => {
    expect(decodeInputs("")).toBeNull();
    expect(decodeInputs("#sources")).toBeNull();
    expect(decodeInputs("#g=lots")).toBeNull();
    expect(decodeInputs("#g=1e9")).toBeNull();
    expect(decodeInputs("#g=1234567890")).toBeNull();
  });

  it("ignores an amount it cannot read, and keeps the rest", () => {
    expect(decodeInputs("#g=90000&p=-5&m=abc&i=2000")).toEqual({
      ...START,
      amount: ksh(90_000),
      premiums: ksh(2_000),
    });
  });
});

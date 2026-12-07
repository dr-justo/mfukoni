import { READ_ON } from "@/lib/rules";

export interface Source {
  id: string;
  /** The citation as it is printed in the list. */
  text: string;
  url: string;
  /** What the page takes from it. */
  note: string;
}

/** Everything the page works out is taken from one of these, in the order the page first cites them. */
export const SOURCES: Source[] = [
  {
    id: "ita",
    text: "Income Tax Act (Cap. 470), as in force on 1 July 2026. Kenya Law.",
    url: "https://kenyalaw.org/akn/ke/act/1973/16/eng@2026-07-01",
    note: "The rates of tax and the reliefs (Third Schedule, sections 30 and 31), what comes off taxable pay for the Housing Levy, SHIF and mortgage interest (section 15), the limit on retirement saving (section 22A) and the lenders that count (Fourth Schedule).",
  },
  {
    id: "kra",
    text: `Kenya Revenue Authority, "Pay As You Earn (PAYE)". Read on ${READ_ON}.`,
    url: "https://www.kra.go.ke/individual/filing-paying/types-of-taxes/paye",
    note: "The tax bands and the reliefs as monthly amounts, which is how an employer applies them.",
  },
  {
    id: "nssf-notice",
    text: 'National Social Security Fund, "Notice to Employers - Year 4 (2026) NSSF Contribution Rates".',
    url: "https://www.nssf.or.ke/notice-to-employers-year-4-2026-nssf-contribution-rates",
    note: "The rate and the two earnings limits in force from February 2026.",
  },
  {
    id: "shif",
    text: "The Social Health Insurance Regulations, Legal Notice 49 of 2024, as in force on 28 February 2025. Kenya Law.",
    url: "https://kenyalaw.org/akn/ke/act/ln/2024/49/eng@2025-02-28",
    note: "The rate for a household paid a salary, and the least it may pay (regulation 17).",
  },
  {
    id: "housing",
    text: "Affordable Housing Act (Cap. 177A), as in force on 1 July 2026. Kenya Law.",
    url: "https://kenyalaw.org/akn/ke/act/2024/2/eng@2026-07-01",
    note: "The rate of the levy and the employer's equal payment (sections 4 and 5).",
  },
  {
    id: "nssf-act",
    text: "National Social Security Fund Act (Cap. 258). Kenya Law.",
    url: "https://kenyalaw.org/akn/ke/act/2013/45/eng@2022-12-31",
    note: "What pay the contribution is worked on (section 2), and how the limits are set after the fourth year (Third Schedule).",
  },
];

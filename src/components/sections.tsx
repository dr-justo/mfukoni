import { SOURCES } from "@/content/sources";
import { percent, shillings } from "@/lib/money";
import { READ_ON, RULES } from "@/lib/rules";
import { SITE } from "@/lib/site";

import { Ref } from "./ref";
import { Stale } from "./stale";

/** Where the last band of tax begins: the widths of the others, end to end. */
const TOP_BAND = RULES.bands.reduce((sum, band) => sum + (band.width ?? 0), 0);

export function Masthead() {
  return (
    <header className="masthead wrap">
      <p className="wordmark">{SITE.name}</p>
      <p className="label">Kenya. Rates in force on {READ_ON}</p>
      <h1>What your salary leaves in your pocket</h1>
      <p className="lede">
        Mfukoni is Swahili for &ldquo;in the pocket&rdquo;. Enter a monthly salary and it works out PAYE,
        <Ref to={["ita", "kra"]} /> NSSF,
        <Ref to="nssf-notice" /> SHIF
        <Ref to="shif" /> and the Housing Levy,
        <Ref to="housing" /> shows every step, and names the law behind every rate.
      </p>
      <Stale />
    </header>
  );
}

const APART = [
  {
    title: "Every rate has a source",
    text: "Each figure is read from the Act, the regulation or the notice that sets it. The page links to each one and says the day it was last read. The income tax rules are the Income Tax Act as in force on 1 July 2026, which includes the changes made by the Finance Act, 2026.",
  },
  {
    title: "It shows the working",
    text: "Not only the answer. Each contribution, each band of tax and each relief is written out, so you can check it against a payslip with a pencil.",
  },
  {
    title: "It applies the limits as the Act words them",
    text: `NSSF counts towards the ${shillings(RULES.retirement.cap)} shilling limit on retirement saving, that limit is also ${percent(RULES.retirement.share)} of your pay, and mortgage interest stops at ${shillings(RULES.mortgageInterest.cap)} a month. When a limit cuts what you entered, the working says so.`,
  },
  {
    title: "It works backwards",
    text: "Give it the take-home pay you want and it finds the gross salary to ask for, with the same working.",
  },
  {
    title: "It keeps your salary to itself",
    text: "The sums are done in your browser. There is no account and no advertising, and nothing you type is sent anywhere.",
  },
  {
    title: "Its answers are checked",
    text: "Automated tests work through salaries from nothing to two million shillings. Four are compared with the calculator that KRA's PAYE page links to, and agree to the shilling.",
  },
];

export function Apart() {
  return (
    <section id="apart" className="band" aria-labelledby="apart-title">
      <div className="wrap">
        <p className="label">Why this one</p>
        <h2 id="apart-title">What sets it apart from other salary calculators</h2>
        <ul className="apart-grid">
          {APART.map((point, i) => (
            <li key={point.title}>
              <span className="apart-number" aria-hidden="true">
                {i + 1}
              </span>
              <h3>{point.title}</h3>
              <p>{point.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Rules() {
  const [first, ...rest] = RULES.bands;
  return (
    <section id="rules" className="band band-tint" aria-labelledby="rules-title">
      <div className="wrap">
        <p className="label">The rules</p>
        <h2 id="rules-title">What the sums are made of</h2>
        <p className="band-lede">
          Every amount is for one month. These are the rules as they stood on {READ_ON}.
        </p>
        <dl className="rules">
          <div>
            <dt>Income tax</dt>
            <dd>
              {percent(first.rate)} on the first {shillings(first.width)} shillings of taxable pay
              {rest.map((band) => (
                <span key={band.rate}>
                  ,{" "}
                  {band.width === null
                    ? `and ${percent(band.rate)} on everything above ${shillings(TOP_BAND)}`
                    : `${percent(band.rate)} on the next ${shillings(band.width)}`}
                </span>
              ))}
              . The Act gives the bands by the year (Third Schedule, Head B); the monthly amounts are the
              Kenya Revenue Authority&rsquo;s.
              <Ref to={["ita", "kra"]} />
            </dd>
          </div>
          <div>
            <dt>Personal relief</dt>
            <dd>
              {shillings(RULES.personalRelief)} shillings off the tax of every resident, which is{" "}
              {shillings(RULES.personalRelief * 12)} a year (section 30; Third Schedule, Head A).
              <Ref to="ita" />
            </dd>
          </div>
          <div>
            <dt>Insurance relief</dt>
            <dd>
              {percent(RULES.insuranceRelief.rate)} of premiums paid for life, health or education cover, up
              to {shillings(RULES.insuranceRelief.cap)} shillings off the tax, which is{" "}
              {shillings(RULES.insuranceRelief.cap * 12)} a year. An education policy must run for at least
              ten years (section 31).
              <Ref to="ita" />
            </dd>
          </div>
          <div>
            <dt>NSSF</dt>
            <dd>
              {percent(RULES.nssf.rate)} of pay up to {shillings(RULES.nssf.lowerLimit)} shillings (Tier I),
              and {percent(RULES.nssf.rate)} of pay between {shillings(RULES.nssf.lowerLimit)} and{" "}
              {shillings(RULES.nssf.upperLimit)} (Tier II). The employer pays the same again.
              <Ref to="nssf-notice" /> These are the fourth year&rsquo;s limits, in force from February 2026.
              After the fourth year the Act has the limits set afresh for each financial year;
              <Ref to="nssf-act" /> no later figures had been published on {READ_ON}.
            </dd>
          </div>
          <div>
            <dt>SHIF</dt>
            <dd>
              {percent(RULES.shif.rate)} of gross salary, and never less than {shillings(RULES.shif.minimum)}{" "}
              shillings (regulation 17).
              <Ref to="shif" />
            </dd>
          </div>
          <div>
            <dt>Housing Levy</dt>
            <dd>
              {percent(RULES.housingLevy.rate)} of gross salary. The employer pays the same again (sections 4
              and 5).
              <Ref to="housing" />
            </dd>
          </div>
          <div>
            <dt>What comes off before tax</dt>
            <dd>
              The Housing Levy and SHIF in full (section 15(2)(ac) and (ae)). Retirement saving, up to the
              least of what you paid, {percent(RULES.retirement.share)} of your pay and{" "}
              {shillings(RULES.retirement.cap)} shillings; NSSF counts as retirement saving (section 22A).
              Interest up to {shillings(RULES.mortgageInterest.cap)} shillings on a loan for the one home you
              live in, borrowed from a bank or mortgage finance company, an insurance company, the Kenya
              Reinsurance Corporation, a building society, the National Housing Corporation or a co-operative
              society (section 15(3)(b); Fourth Schedule).
              <Ref to="ita" />
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}

export function LeftOut() {
  return (
    <section id="left-out" className="band" aria-labelledby="left-out-title">
      <div className="wrap prose">
        <p className="label">The small print</p>
        <h2 id="left-out-title">What it assumes, and what it leaves out</h2>
        <p>
          It assumes a resident employee with one job, paid in cash once a month. It does not value a car, a
          house or any other benefit that is not cash, and it does not take off contributions to a
          post-retirement medical fund.
        </p>
        <p>
          NSSF, SHIF and the Housing Levy are all worked on the gross pay you enter. For NSSF the Act counts
          regular wages and leaves out pay that goes up and down,
          <Ref to="nssf-act" /> so in a month with a bonus your payslip may show less NSSF than this does.
        </p>
        <p>
          Mortgage interest and insurance premiums lower your tax, but you pay them yourself, so they are not
          taken from the take-home figure. A pension contribution is.
        </p>
        <p>
          This is an estimate and not tax advice. A payroll may round a few cents differently, and the rules
          change: when they do, your payslip and the Kenya Revenue Authority have the last word.
        </p>
      </div>
    </section>
  );
}

export function Sources() {
  return (
    <section id="sources" className="band band-tint band-last" aria-labelledby="sources-title">
      <div className="wrap">
        <p className="label">Sources</p>
        <h2 id="sources-title">Where every rate comes from</h2>
        <ol className="source-list">
          {SOURCES.map((source, i) => (
            <li key={source.id} id={`source-${i + 1}`}>
              <a href={source.url} rel="noreferrer">
                {source.text}
              </a>{" "}
              {source.note}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap footer-row">
        <p>{SITE.name}. A net-pay calculator for Kenya.</p>
        <p>An estimate, not tax advice. Rates in force on {READ_ON}.</p>
      </div>
    </footer>
  );
}

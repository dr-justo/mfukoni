"use client";

import { type ReactNode, useId, useState } from "react";

import { money, parseShillings, percent, shillings } from "@/lib/money";
import { grossFor, type Pay, workOut } from "@/lib/pay";
import { RULES } from "@/lib/rules";

import { Ref } from "./ref";

/** The parts a salary is split into, in the order they are drawn. */
const PARTS = [
  { key: "net", name: "Take-home", amount: (pay: Pay) => Math.max(0, pay.net) },
  { key: "paye", name: "PAYE", amount: (pay: Pay) => pay.paye },
  { key: "nssf", name: "NSSF", amount: (pay: Pay) => pay.nssf.total },
  { key: "shif", name: "SHIF", amount: (pay: Pay) => pay.shif },
  { key: "levy", name: "Housing Levy", amount: (pay: Pay) => pay.housingLevy },
  { key: "pension", name: "Pension", amount: (pay: Pay) => pay.pension },
] as const;

/** A box for an amount in shillings. It shows commas until it is being typed in. */
function MoneyField({
  label,
  hint,
  value,
  onChange,
  large,
}: {
  label: string;
  hint?: string;
  value: number;
  onChange: (cents: number) => void;
  large?: boolean;
}) {
  const id = useId();
  const [typing, setTyping] = useState(false);
  const whole = value / 100;
  return (
    <div className={large ? "field field-large" : "field"}>
      <label htmlFor={id}>{label}</label>
      <div className="field-box">
        <span aria-hidden="true">KSh</span>
        <input
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder="0"
          value={value ? (typing ? String(whole) : shillings(whole)) : ""}
          aria-describedby={hint ? `${id}-hint` : undefined}
          onFocus={() => setTyping(true)}
          onBlur={() => setTyping(false)}
          onChange={(event) => onChange(parseShillings(event.target.value))}
        />
      </div>
      {hint && (
        <p id={`${id}-hint`} className="hint">
          {hint}
        </p>
      )}
    </div>
  );
}

/** One line of the working: what it is, and the amount. */
function Line({
  children,
  amount,
  sign,
  total,
}: {
  children: ReactNode;
  amount: number;
  sign?: "-" | "=";
  total?: boolean;
}) {
  return (
    <li className={total ? "line line-total" : "line"}>
      <span>{children}</span>
      <span className="amount">
        {sign === "-" && amount > 0 ? "- " : ""}
        {money(amount)}
      </span>
    </li>
  );
}

function Working({ pay }: { pay: Pay }) {
  const { nssf, retirement, mortgage } = pay;
  const cap = shillings(RULES.retirement.cap);
  const reliefCap = RULES.insuranceRelief.cap * 100;
  const reliefs = pay.personalRelief + pay.insuranceRelief;
  return (
    <ol className="steps">
      <li className="step">
        <h3>
          <span className="step-number">1</span> What is taken for NSSF, SHIF and the Housing Levy
        </h3>
        <ul className="lines">
          <Line amount={nssf.tierOne}>
            NSSF Tier I: {percent(RULES.nssf.rate)} of pay up to {shillings(RULES.nssf.lowerLimit)}
            <Ref to="nssf-notice" />
          </Line>
          <Line amount={nssf.tierTwo}>
            NSSF Tier II: {percent(RULES.nssf.rate)} of pay between {shillings(RULES.nssf.lowerLimit)} and{" "}
            {shillings(RULES.nssf.upperLimit)}
          </Line>
          <Line amount={pay.shif}>
            SHIF: {percent(RULES.shif.rate)} of gross pay, at least {shillings(RULES.shif.minimum)}
            <Ref to="shif" />
          </Line>
          <Line amount={pay.housingLevy}>
            Housing Levy: {percent(RULES.housingLevy.rate)} of gross pay
            <Ref to="housing" />
          </Line>
        </ul>
      </li>

      <li className="step">
        <h3>
          <span className="step-number">2</span> The pay that is taxed
        </h3>
        <ul className="lines">
          <Line amount={pay.gross}>Gross pay</Line>
          <Line amount={pay.housingLevy} sign="-">
            Housing Levy
            <Ref to="ita" />
          </Line>
          <Line amount={pay.shif} sign="-">
            SHIF
          </Line>
          <Line amount={retirement.allowed} sign="-">
            Retirement saving: NSSF{pay.pension > 0 ? " and your pension" : ""}
          </Line>
          {mortgage.paid > 0 && (
            <Line amount={mortgage.allowed} sign="-">
              Mortgage interest
            </Line>
          )}
          <Line amount={pay.taxable} sign="=" total>
            Taxable pay
          </Line>
        </ul>
        {retirement.limit === "cap" && (
          <p className="note">
            You paid {money(retirement.paid)} towards retirement, NSSF included. {cap} a month is the most
            that comes off taxable pay.
          </p>
        )}
        {retirement.limit === "share" && (
          <p className="note">
            You paid {money(retirement.paid)} towards retirement, NSSF included. The most that comes off
            taxable pay is {percent(RULES.retirement.share)} of your pay, {money(retirement.allowed)}.
          </p>
        )}
        {mortgage.paid > mortgage.allowed && (
          <p className="note">
            You entered {money(mortgage.paid)} of mortgage interest. {shillings(RULES.mortgageInterest.cap)} a
            month is the most that counts.
          </p>
        )}
      </li>

      <li className="step">
        <h3>
          <span className="step-number">3</span> Income tax, band by band
          <Ref to={["ita", "kra"]} />
        </h3>
        <ul className="lines">
          {pay.bands.map((band) => (
            <li key={band.from} className={band.amount ? "line" : "line line-idle"}>
              <span>
                {percent(band.rate)} on {money(band.amount)}
                <small>
                  {band.to === null
                    ? `pay above ${shillings(band.from / 100)}`
                    : band.from === 0
                      ? `the first ${shillings(band.to / 100)}`
                      : `${shillings(band.from / 100)} to ${shillings(band.to / 100)}`}
                </small>
              </span>
              <span className="amount">{money(band.tax)}</span>
            </li>
          ))}
          <Line amount={pay.taxBeforeRelief} sign="=" total>
            Tax before relief
          </Line>
        </ul>
      </li>

      <li className="step">
        <h3>
          <span className="step-number">4</span> The reliefs, and the PAYE that is left
        </h3>
        <ul className="lines">
          <Line amount={pay.taxBeforeRelief}>Tax before relief</Line>
          <Line amount={pay.personalRelief} sign="-">
            Personal relief
          </Line>
          {pay.insuranceRelief > 0 && (
            <Line amount={pay.insuranceRelief} sign="-">
              Insurance relief
              {pay.insuranceRelief < reliefCap && `: ${percent(RULES.insuranceRelief.rate)} of your premiums`}
            </Line>
          )}
          <Line amount={pay.paye} sign="=" total>
            PAYE
          </Line>
        </ul>
        {pay.insuranceRelief === reliefCap && (
          <p className="note">
            Insurance relief stops at {shillings(RULES.insuranceRelief.cap)} a month, however much the
            premiums are.
          </p>
        )}
        {reliefs >= pay.taxBeforeRelief && (
          <p className="note">The reliefs cover all of the tax, so no PAYE is due.</p>
        )}
      </li>

      <li className="step">
        <h3>
          <span className="step-number">5</span> What is left
        </h3>
        <ul className="lines">
          <Line amount={pay.gross}>Gross pay</Line>
          <Line amount={nssf.total} sign="-">
            NSSF
          </Line>
          <Line amount={pay.shif} sign="-">
            SHIF
          </Line>
          <Line amount={pay.housingLevy} sign="-">
            Housing Levy
          </Line>
          {pay.pension > 0 && (
            <Line amount={pay.pension} sign="-">
              Pension
            </Line>
          )}
          <Line amount={pay.paye} sign="-">
            PAYE
          </Line>
          <Line amount={pay.net} sign="=" total>
            Take-home pay
          </Line>
        </ul>
      </li>
    </ol>
  );
}

export function Calculator() {
  const [backwards, setBackwards] = useState(false);
  const [amount, setAmount] = useState(100_000_00);
  const [pension, setPension] = useState(0);
  const [mortgage, setMortgage] = useState(0);
  const [premiums, setPremiums] = useState(0);

  const extra = { pension, mortgage, premiums };
  const gross = backwards ? grossFor(amount, extra) : amount;
  const pay = gross === null || amount === 0 ? null : workOut({ gross, ...extra });
  const parts = pay ? PARTS.map((part) => ({ ...part, value: part.amount(pay) })) : [];
  const shown = parts.filter((part) => part.value > 0);
  const whole = shown.reduce((sum, part) => sum + part.value, 0);
  const share = (value: number) => (whole ? (value / whole) * 100 : 0);

  return (
    <section className="calc wrap" aria-label="Net-pay calculator">
      <div className="calc-top">
        <div className="card form">
          <div className="switch" role="group" aria-label="What you know">
            <button type="button" aria-pressed={!backwards} onClick={() => setBackwards(false)}>
              I know my gross pay
            </button>
            <button type="button" aria-pressed={backwards} onClick={() => setBackwards(true)}>
              I know my take-home
            </button>
          </div>

          <MoneyField
            large
            label={backwards ? "Take-home pay you want, a month" : "Gross pay, a month"}
            value={amount}
            onChange={setAmount}
          />

          <fieldset className="extras">
            <legend>If any of these apply to you</legend>
            <MoneyField
              label="Pension contribution"
              hint="What you pay each month into a registered pension, provident or individual retirement fund, on top of NSSF."
              value={pension}
              onChange={setPension}
            />
            <MoneyField
              label="Mortgage interest"
              hint="Interest you pay each month on a loan for the home you live in."
              value={mortgage}
              onChange={setMortgage}
            />
            <MoneyField
              label="Insurance premiums"
              hint="What you pay each month for life, health or education cover."
              value={premiums}
              onChange={setPremiums}
            />
          </fieldset>
        </div>

        <div className="card result" aria-live="polite">
          {pay ? (
            <>
              <p className="label">
                {backwards ? "Gross pay to ask for, a month" : "Take-home pay, a month"}
              </p>
              <p className="figure">
                <span>KSh</span> {money(backwards ? pay.gross : pay.net)}
              </p>
              <p className="figure-note">
                {backwards
                  ? `leaves KSh ${money(pay.net)} to take home. It is the smallest salary in whole shillings that reaches your figure.`
                  : `from KSh ${money(pay.gross)} of gross pay, after KSh ${money(pay.deductions)} is taken.`}
              </p>
              {pay.net < 0 && (
                <p className="warning">These figures take more than the salary pays. Check the amounts.</p>
              )}

              <div className="bar" aria-hidden="true">
                {shown.map((part) => (
                  <span key={part.key} className={`part-${part.key}`} style={{ flexGrow: part.value }} />
                ))}
              </div>
              <ul className="legend">
                {parts.map(
                  (part) =>
                    (part.value > 0 || part.key !== "pension") && (
                      <li key={part.key}>
                        <i className={`part-${part.key}`} aria-hidden="true" />
                        <span>{part.name}</span>
                        <span className="amount">{money(part.value)}</span>
                        <span className="amount legend-share">{share(part.value).toFixed(1)}%</span>
                      </li>
                    ),
                )}
              </ul>

              <p className="employer">
                On top of this salary your employer pays KSh{" "}
                {money(pay.employer.nssf + pay.employer.housingLevy)}: {money(pay.employer.nssf)} to NSSF and{" "}
                {money(pay.employer.housingLevy)} in Housing Levy.
              </p>
            </>
          ) : (
            <>
              <p className="label">
                {backwards ? "Gross pay to ask for, a month" : "Take-home pay, a month"}
              </p>
              {amount === 0 && (
                <p className="figure">
                  <span>KSh</span> 0.00
                </p>
              )}
              <p className="figure-note">
                {amount === 0
                  ? "Enter an amount to see where it goes."
                  : "No salary under 100 million shillings a month leaves that much."}
              </p>
            </>
          )}
        </div>
      </div>

      {pay && (
        <div className="card working">
          <p className="label">The working</p>
          <h2>How that figure is reached</h2>
          <Working pay={pay} />
        </div>
      )}
    </section>
  );
}

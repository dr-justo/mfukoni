# Mfukoni

A net-pay calculator for Kenya. Mfukoni is Swahili for "in the pocket": enter a monthly salary and it works out PAYE, NSSF, SHIF and the Housing Levy, shows every step, and names the law behind every rate. It also works backwards, from the take-home pay you want to the gross salary to ask for. It sets two offers side by side, and a result can be shared as a link.

![The home page: the words What your salary leaves in your pocket above a calculator showing a take-home pay of 70,441.65 shillings from a gross pay of 100,000](docs/home.jpg)

## What sets it apart from other salary calculators

1. **Every rate has a source.** Each figure is read from the Act, the regulation or the notice that sets it. The page links to each one and says the day it was last read.
2. **It shows the working.** Each contribution, each band of tax and each relief is written out, so the answer can be checked against a payslip by hand.
3. **It applies the limits as the Act words them.** NSSF counts towards the 30,000 shilling limit on retirement saving, that limit is also 30% of pay, and mortgage interest stops at 30,000 a month. When a limit cuts what was entered, the working says so.
4. **It works backwards.** Give it a take-home figure and it finds the smallest gross salary, in whole shillings, that reaches it.
5. **It keeps the salary to itself.** The sums are done in the browser. There is no account, no advertising and no request that carries what was typed.
6. **Its answers are checked.** 41 tests, and a weekly check of the sources that can be read by a program.

![The section of the page headed What sets it apart from other salary calculators, with its six numbered points](docs/apart.jpg)

## The working

Five numbered steps, each a list of amounts that sums to the next.

![The working: five numbered steps, from the contributions through taxable pay, the tax bands and the reliefs to take-home pay](docs/working.jpg)

## What is in it

- **The calculator.** Gross pay a month, and three amounts that lower the tax: a pension contribution, mortgage interest and insurance premiums. Or the other way round: the take-home pay you want.
- **The answer.** Take-home pay, a bar that splits the salary into what is kept and what each deduction takes, and what the employer pays on top.
- **Two offers.** A second gross salary, to see both take-home figures and how much of the difference in pay reaches the pocket.
- **A link.** Copy link puts a link to the figures on the page on the clipboard, and opening it fills the calculator in.
- **The working.** Five steps: the contributions, the pay that is taxed, the tax band by band, the reliefs, and what is left.
- **What sets it apart**, the rules in words with the section of law for each, what the page assumes and leaves out, and six numbered sources.

## The rules it uses

Read on 7 December 2026. Every amount is for one month.

| Rule              | What it is                                                                                                                   | Source                                                      |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Income tax        | 10% on the first 24,000 of taxable pay, 25% on the next 8,333, 30% on the next 467,667, 32.5% on the next 300,000, 35% above | Income Tax Act, Third Schedule, Head B; KRA's monthly table |
| Personal relief   | 2,400 off the tax                                                                                                            | Income Tax Act, section 30; Third Schedule, Head A          |
| Insurance relief  | 15% of premiums, up to 5,000 off the tax                                                                                     | Income Tax Act, section 31; Third Schedule, Head A          |
| NSSF              | 6% of pay up to 9,000, and 6% of pay between 9,000 and 108,000                                                               | NSSF notice to employers, Year 4 (2026)                     |
| SHIF              | 2.75% of gross salary, never less than 300                                                                                   | Social Health Insurance Regulations, regulation 17          |
| Housing Levy      | 1.5% of gross salary                                                                                                         | Affordable Housing Act, section 4                           |
| Off taxable pay   | The Housing Levy and SHIF in full                                                                                            | Income Tax Act, section 15(2)(ac) and (ae)                  |
| Retirement saving | The least of what was paid (NSSF included), 30% of pay, and 30,000                                                           | Income Tax Act, section 22A                                 |
| Mortgage interest | Up to 30,000, on a loan for the one home the borrower lives in                                                               | Income Tax Act, section 15(3)(b)                            |

The Income Tax Act is the version in force on 1 July 2026, which includes the changes made by the Finance Act, 2026. The links are in `src/content/sources.ts`.

## Keeping it current

**The rules are one file.** Every rate and limit is a constant in `src/lib/rules.ts`, next to the day it was last read. The page, the working and the tests all take their figures from it, so a change in the law is a change to one file.

**A check runs every week.** `npm run sources` reads the Kenya Revenue Authority's PAYE page and the National Social Security Fund's list of notices, and compares them with the rules: the bands, the reliefs and the limits must still be on KRA's page, that part of the page must not have been edited, and NSSF must not have published a newer notice of contribution rates. `.github/workflows/sources.yml` runs it every Monday and opens an issue when something has changed. It never changes a rate by itself: a person reads the source and edits the rules.

**Some sources are read by hand.** Kenya Law, which holds the Acts and the regulations, turns programs away, so the Income Tax Act, the Affordable Housing Act and the Social Health Insurance Regulations are read by a person: after a Finance Act or a Tax Laws (Amendment) Act, and when the weekly check opens an issue.

**The page says when it is out of date.** It prints the day the rules were last read. Once that day is more than 120 days past, it shows a notice above the calculator that the rates may have changed.

To update: read the sources, edit `src/lib/rules.ts` and `READ_ON_DATE`, update the versions in `src/content/sources.ts` and the two pinned values at the top of `scripts/check-sources.ts`, and run the tests.

## How it is built

**The sums are whole numbers.** `src/lib/pay.ts` works in cents and takes rates as hundredths of a per cent, so nothing is added up in fractions and every line of the working sums exactly to the next.

**One function does the work.** `workOut` takes the gross pay and the three amounts and returns every figure the page prints: the two tiers of NSSF, SHIF, the levy, which of the three limits set the retirement deduction, the taxable pay, the tax in each band, the reliefs, PAYE and the net. The page only formats what it returns.

**Working backwards is a search.** Each extra shilling of gross pay adds to the take-home pay, so `grossFor` finds the smallest salary that reaches a figure by halving the range, in at most 27 steps.

**A shared link sends nothing.** `src/lib/link.ts` writes the figures after the `#` of the address, as whole shillings: `#g=100000&o=120000`. A browser keeps that part to itself and does not send it to a server, so a link can be shared and the page still sends nothing anywhere. The address is cleared at the first change, and a link that cannot be read is ignored.

**The tests check the arithmetic three ways.** Cases worked by hand for each rule and each limit. Four salaries compared with the calculator that KRA's PAYE page links to, which agree to the shilling when NSSF is entered there as the pension contribution. And sweeps across salaries from nothing to two million shillings, checking that the parts add up to the gross pay, that PAYE is never negative and that take-home pay rises with every shilling.

**The words are tested too.** Every source must be cited, in the order it is listed, and must be a page of Kenya Law, KRA or NSSF. The rates printed in the text come from the rules file.

![The page on a phone: the take-home figure, the bar and the list of deductions](docs/phone.jpg)

## What it assumes

A resident employee with one job, paid in cash once a month. It does not value benefits that are not cash, and it does not take off contributions to a post-retirement medical fund. It is an estimate and not tax advice.

## Running it

Requires Node 22.18 or later.

```bash
npm install
npm run dev
```

| Script              | What it does                                  |
| ------------------- | --------------------------------------------- |
| `npm run dev`       | Development server                            |
| `npm run build`     | Production build                              |
| `npm test`          | Unit tests (Vitest)                           |
| `npm run lint`      | ESLint                                        |
| `npm run typecheck` | Route types, then `tsc`                       |
| `npm run format`    | Prettier                                      |
| `npm run sources`   | Check KRA's page and NSSF's notices (network) |

## Layout

```
scripts/          the weekly check of the sources
src/lib/          the rules, the sums, the formatting of money
src/content/      the sources
src/components/   the calculator, the page sections
src/app/          the page
tests/            unit tests
```

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Vitest.

## Licence

[MIT](LICENSE).

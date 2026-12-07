/**
 * Asks the two sources that can be read by a program whether they still say
 * what src/lib/rules.ts says. It changes nothing: when a source has moved, a
 * person reads it and edits the rules.
 *
 *   node scripts/check-sources.ts
 *
 * Exits with 1 when a source has changed and 2 when one could not be read.
 * Kenya Law, which holds the Acts and the regulations, turns programs away,
 * so those are read by hand.
 */
import { createHash } from "node:crypto";

import { READ_ON, RULES } from "../src/lib/rules.ts";

const KRA = "https://www.kra.go.ke/individual/filing-paying/types-of-taxes/paye";
const NSSF =
  "https://www.nssf.or.ke/wp-json/wp/v2/posts?search=contribution%20rates&per_page=5&_fields=slug,date";

/** The part of KRA's page that gives the bands, the deductions and the reliefs, as it read when the rules were written. */
const KRA_SECTION = "62b3076cc02af7df";
/** The newest notice of contribution rates on NSSF's site when the rules were written. */
const NSSF_NOTICE = "notice-to-employers-year-4-2026-nssf-contribution-rates";

const commas = (amount: number) => amount.toLocaleString("en-KE");
const changed: string[] = [];
const unread: string[] = [];

async function read(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, { headers: { "user-agent": "source-check" } });
    if (response.ok) return await response.text();
    unread.push(`${url} answered ${response.status}.`);
  } catch (error) {
    unread.push(`${url} could not be reached: ${String(error)}.`);
  }
  return null;
}

/** The words of a page, without its markup. */
const words = (html: string) =>
  html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/\s+/g, " ");

const kra = await read(KRA);
if (kra !== null) {
  const text = words(kra);
  const top = RULES.bands.reduce((sum, band) => sum + (band.width ?? 0), 0);
  const expected = [
    ...RULES.bands.map((band) => (band.width === null ? `above KShs. ${commas(top)}` : commas(band.width))),
    `KShs. ${commas(RULES.personalRelief)}.00`,
    `KShs ${commas(RULES.insuranceRelief.cap * 12)} per annum`,
    `Kshs. ${commas(RULES.mortgageInterest.cap)} per month`,
    `${RULES.housingLevy.rate / 100}%`,
  ];
  for (const figure of expected) {
    if (!text.includes(figure)) changed.push(`KRA's PAYE page no longer says "${figure}".`);
  }
  const from = text.indexOf("Income Tax Individual Tax Rates");
  const to = text.indexOf("PAYE Return Filing", from);
  const section = from < 0 || to < 0 ? "" : text.slice(from, to).trim();
  const hash = createHash("sha256").update(section).digest("hex").slice(0, 16);
  if (process.argv.includes("--print")) console.log(`KRA section: ${hash}`);
  if (hash !== KRA_SECTION) {
    changed.push("KRA's PAYE page has been edited between its tax rates and its reliefs. Read it again.");
  }
}

const nssf = await read(NSSF);
if (nssf !== null) {
  const posts = JSON.parse(nssf) as { slug: string; date: string }[];
  const newest = posts.sort((a, b) => b.date.localeCompare(a.date))[0];
  if (newest?.slug !== NSSF_NOTICE) {
    changed.push(
      `NSSF's newest notice of contribution rates is now "${newest?.slug ?? "none"}" (${newest?.date ?? "no date"}).`,
    );
  }
}

console.log(`The rules were last read on ${READ_ON}.\n`);
if (changed.length) console.log(`Changed:\n${changed.map((line) => `- ${line}`).join("\n")}\n`);
if (unread.length) console.log(`Could not be read:\n${unread.map((line) => `- ${line}`).join("\n")}\n`);
if (!changed.length && !unread.length)
  console.log("KRA's PAYE page and NSSF's notices say what the rules say.");
console.log(`\nSources: ${KRA} and https://www.nssf.or.ke/. The Acts on kenyalaw.org are read by hand.`);
process.exitCode = changed.length ? 1 : unread.length ? 2 : 0;

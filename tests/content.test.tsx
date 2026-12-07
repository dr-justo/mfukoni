import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Calculator } from "@/components/calculator";
import { Apart, Footer, LeftOut, Masthead, Rules, Sources } from "@/components/sections";
import { SOURCES } from "@/content/sources";
import { RULES } from "@/lib/rules";
import { SITE } from "@/lib/site";

const html = renderToStaticMarkup(
  <>
    <Masthead />
    <Calculator />
    <Apart />
    <Rules />
    <LeftOut />
    <Sources />
    <Footer />
  </>,
);
const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

describe("the words", () => {
  it("use plain hyphens, not long dashes", () => {
    expect(html).not.toMatch(/[–—]/);
    expect(SITE.title + SITE.description).not.toMatch(/[–—]/);
    expect(JSON.stringify(SOURCES)).not.toMatch(/[–—]/);
  });

  it("say what sets the calculator apart", () => {
    expect(text).toContain("What sets it apart from other salary calculators");
  });

  it("print the rates the sums use", () => {
    for (const figure of ["2.75%", "1.5%", "6%", "32.5%", "9,000", "108,000", "2,400", "28,800", "60,000"]) {
      expect(text).toContain(figure);
    }
    const top = RULES.bands.reduce((sum, band) => sum + (band.width ?? 0), 0);
    expect(top).toBe(800_000);
    expect(text).toContain("everything above 800,000");
  });

  it("carry no credit line and no link to the code", () => {
    expect(html).not.toMatch(/concept site|github\.com/i);
  });
});

describe("the sources", () => {
  const cited = [...html.matchAll(/href="#source-(\d+)"/g)].map((match) => Number(match[1]));

  it("are each cited, in the order they are listed", () => {
    const firstSeen = [...new Set(cited)];
    expect(firstSeen).toEqual(SOURCES.map((_, i) => i + 1));
  });

  it("are each a link to a page of the body that sets the rule, or of Kenya Law", () => {
    for (const source of SOURCES) {
      expect(source.url).toMatch(/^https:\/\/(kenyalaw\.org|www\.kra\.go\.ke|www\.nssf\.or\.ke)\//);
    }
  });
});

describe("the page as it first loads", () => {
  it("works a salary of 100,000 through to its take-home pay", () => {
    expect(text).toContain("70,441.65");
    expect(text).toContain("Taxable pay 89,750.00");
    expect(text).toContain("PAYE 19,308.35");
  });
});

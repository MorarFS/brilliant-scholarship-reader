import { expect, it } from "vitest";
import { calendarFile, expired, highlights, matches, range, type Entry } from "./world";
import { toReaderPaper } from "./worldReader";
const base: Entry = {
  id: "one",
  source: "ADHO",
  kind: "conference",
  date: "2027-06-28",
  start: "2027-06-28",
  end: "2027-07-03",
  url: "https://example.org/",
  title: "Méthodes, digital history",
};

it("matches accents and hides events only after their last day", () => {
  expect(matches(base, "methodes ADHO")).toBe(true);
  expect(expired(base, "2027-07-03")).toBe(false);
  expect(expired(base, "2027-07-04")).toBe(true);
  expect(range(base)).toBe("28 Jun–3 Jul 2027");
});
it("exports a standards-compatible exclusive all-day end", () => {
  const body = calendarFile(base);
  expect(body).toContain("DTEND;VALUE=DATE:20270704");
  expect(body).toContain("Méthodes\\, digital history");
  for (const line of body.split("\r\n"))
    expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
});
it("interleaves sources and categories without dropping records", () => {
  const bunch = Array.from({ length: 80 }, (_, n) => ({ ...base, id: String(n) }));
  const paper: Entry = {
    id: "a",
    kind: "article",
    title: "Article",
    source: "DHQ",
    url: "https://example.org/article",
    date: "2027-06-27",
    core: true,
  };
  const result = highlights([...bunch, paper], "2027-06-28");
  expect(result.indexOf(paper)).toBeLessThan(3);
  expect(new Set(result.map((e) => e.id)).size).toBe(81);
});
it("never assigns a collection DOI to an abstract in the reader", () => {
  const item = toReaderPaper({
    ...base,
    kind: "paper",
    format: "Short paper abstract",
    url: "https://doi.org/10.123/example",
  });
  expect(item.doi).toBeNull();
  expect(item.id).toBe("brilliant:one");
});

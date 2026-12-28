import { expect, it } from "vitest";
import { coverage, exampleQuestion, researchExample } from "./discoveryGuide";
import { matches, type Entry } from "./world";

const paper: Entry = {
  id: "p1",
  title: "A paper",
  source: "Proceedings",
  url: "https://example.org/volume",
  kind: "paper",
  date: "2026-04-05",
};

it("counts distinct IDs even when abstracts share a volume, grouping feeds by publisher", () => {
  const feed = { source: "Society", region: "Worldwide", url: "https://example.org/feed", error: false };
  const result = coverage({
    items: [paper, paper, { ...paper, id: "p2" }],
    journals: [],
    venues: [feed, { ...feed, url: "https://example.org/jobs" }],
    updated: paper.date,
    papersUpdated: paper.date,
  });
  expect(result.sources).toBe(1);
  expect(result.total).toBe(2);
  expect(result.counts.find((c) => c.kind === "paper")?.count).toBe(2);
  expect(result.counts.find((c) => c.kind === "job")?.count).toBe(0);
});

const article: Entry = { ...paper, kind: "article", paperId: "doi:10.1093/llc/fqag040" };
const conference: Entry = { ...paper, id: "event", kind: "conference", start: "2027-07-08" };
const call: Entry = {
  ...paper,
  id: "e0ac26888f6ae1cce091",
  kind: "call",
  conferenceId: conference.id,
  deadline: "2027-03-01",
};
it("uses current records for the example and retires it as soon as a deadline is in doubt", () => {
  const today = "2026-12-28";
  const records = [article, conference, call];
  expect(researchExample(records, today)).toMatchObject({ article, conference, call });
  expect(researchExample(records, "2027-03-01")).toBeUndefined();
  expect(researchExample([article, conference, { ...call, deadline: undefined }], today)).toBeUndefined();
  expect(researchExample([article, { ...conference, id: "other" }, call], today)).toBeUndefined();
  expect(researchExample([article, { ...conference, start: today }, call], today)).toBeUndefined();
  expect(researchExample([conference, call], today)).toBeUndefined();
});

it("finds the example article by the question as well as its bibliographic details", () => {
  expect(matches(article, "Walt Whitman", exampleQuestion(article))).toBe(true);
  expect(matches(paper, "Walt Whitman", exampleQuestion(paper))).toBe(false);
});

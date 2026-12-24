import type { Paper } from "./types";
import type { Entry, Index } from "./world";

// The volume DOI belongs to the collection, never to an individual abstract.
export function toReaderPaper(entry: Entry): Paper {
  const doi =
    !entry.format?.includes("abstract") && entry.url.startsWith("https://doi.org/")
      ? entry.url.substring("https://doi.org/".length)
      : null;
  const pdf =
    entry.direct?.startsWith("https://aclanthology.org/") && entry.direct.endsWith(".pdf")
      ? entry.direct
      : null;
  return {
    id: doi ? "doi:" + doi.toLowerCase() : "brilliant:" + entry.id,
    title: entry.title,
    authors: entry.authors ? [entry.authors] : [],
    journal: entry.source,
    feed: "digital-humanities",
    publicationDate: entry.presented || entry.date,
    articleUrl: entry.url,
    journalUrl: null,
    issn: null,
    quartile: entry.format || "Specialist",
    sjrYear: null,
    doi,
    doiUrl: doi ? entry.url : null,
    openAccessUrl: pdf,
    openAccessPdfUrl: pdf,
    openAccessStatus: null,
    abstract: null,
    topics: [],
    metadataSources: [entry.source],
    relevance: {
      qualifies: false,
      classifier: "rules-v2",
      reason: "Selected from a tracked venue.",
      score: 0,
      signals: [],
      methodSignals: [],
      humanitiesSignals: [],
    },
  };
}

export async function loadIndexPaper(id: string) {
  const response = await fetch(import.meta.env.BASE_URL + "data/world.json");
  if (!response.ok) throw Error("Could not load the discovery index.");
  const data: Index = await response.json();
  const entry = data.items.find((e) => e.id === id && (e.kind === "paper" || e.kind === "article"));
  if (!entry) throw Error("This record is no longer in the discovery index.");
  return toReaderPaper(entry);
}

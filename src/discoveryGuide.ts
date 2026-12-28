import type { Entry, Index, Kind } from "./world";

const recordLabels: Record<Kind, string> = {
  article: "Journal articles",
  paper: "Conference papers & abstracts",
  conference: "Conferences",
  call: "Calls for papers",
  job: "Jobs",
  prize: "Prizes",
  development: "Developments",
};

export function coverage(data: Index) {
  // Separate abstracts can share a volume URL. Only the record ID identifies an entry.
  const records = new Set<string>();
  const totals = new Map<Kind, number>();
  for (const { id, kind } of data.items) {
    if (records.has(id)) continue;
    records.add(id);
    totals.set(kind, (totals.get(kind) ?? 0) + 1);
  }
  const counts = (Object.keys(recordLabels) as Kind[]).map((kind) => ({
    kind,
    label: recordLabels[kind],
    count: totals.get(kind) ?? 0,
  }));
  const journals = new Set(data.journals.map((j) => j.title)).size;
  const other = new Set(data.venues.map((v) => v.source)).size;
  return { counts, total: records.size, journals, other, sources: journals + other };
}

// Editorial pairings only. Titles, dates, locations and links come from the current index.
const examples = [
  {
    question: "Can AI write like Walt Whitman?",
    introduction:
      "Read how Alsadhan tests for a poet’s style, then explore a conference and save its poster call.",
    paperId: "doi:10.1093/llc/fqag040",
    callId: "e0ac26888f6ae1cce091",
  },
  {
    question: "How do individual shots tell a story?",
    introduction:
      "Explore a study of film narrative, then look at a call for research and artworks at Ars Electronica.",
    paperId: "doi:10.1017/chr.2026.10024",
    callId: "3cb2826215a8028d9add",
  },
];

// A reader may remember the question rather than the publication title.
export function exampleQuestion(item: Entry) {
  return item.paperId && examples.find((e) => e.paperId === item.paperId)?.question;
}

export function researchExample(items: Entry[], today: string) {
  for (const example of examples) {
    const call = items.find((e) => e.kind === "call" && e.id === example.callId);
    if (!call?.conferenceId || !call.deadline || call.deadline <= today) continue;
    const conference = items.find((e) => e.kind === "conference" && e.id === call.conferenceId);
    const article = items.find((e) => e.kind === "article" && e.paperId === example.paperId);
    if (article && conference?.start && conference.start > today) {
      return { ...example, article, conference, call, deadline: call.deadline };
    }
  }
}

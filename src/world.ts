export const categories = {
  all: "All updates",
  article: "Scholarship",
  paper: "Conference papers",
  conference: "Conferences",
  call: "Calls for papers",
  job: "Jobs",
  prize: "Prizes",
  development: "Developments",
};
export type Category = keyof typeof categories;
export type Kind = Exclude<Category, "all">;
export type Entry = {
  id: string;
  title: string;
  source: string;
  kind: Kind;
  url: string;
  date: string;
  authors?: string;
  place?: string;
  start?: string;
  end?: string;
  deadline?: string;
  event?: string;
  conferenceId?: string;
  note?: string;
  direct?: string;
  format?: string;
  paperId?: string;
  signals?: string[];
  core?: boolean;
  presented?: string;
  curated?: boolean;
  cached?: boolean;
  indexed?: boolean;
};
export type Index = {
  items: Entry[];
  updated: string;
  papersUpdated: string;
  journals: {
    title: string;
    url: string;
    focus: string;
    year?: number;
    quartile: string;
    issns: string[];
    full: boolean;
    publisherChecked?: string;
    publisherError?: boolean;
  }[];
  venues: {
    source: string;
    url: string;
    region: string;
    success?: string;
    error: boolean;
    parser?: string;
  }[];
};

export function pretty(iso: string, year = true) {
  return new Date(iso + "T12:00:00Z").toLocaleDateString("en-GB", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    year: year ? "numeric" : undefined,
  });
}
export function range(item: Entry) {
  const { start, end } = item;
  if (!start) return "";
  if (!end || end === start) return pretty(start);
  return (
    (start.slice(0, 7) === end.slice(0, 7)
      ? Number(start.slice(-2))
      : pretty(start, start.slice(0, 4) !== end.slice(0, 4))) +
    "–" +
    pretty(end)
  );
}
export function days(from: string, to: string) {
  return (Date.parse(to) - Date.parse(from)) / 86400000;
}
export function expired(e: Entry, today: string) {
  const limit = e.end || e.start || e.deadline;
  if (limit) return limit < today;
  const limits: Partial<Record<Kind, number>> = { call: 40, job: 30, prize: 75, conference: 30 };
  const lifetime = limits[e.kind];
  return lifetime !== undefined && days(e.date, today) > lifetime;
}
export function searchText(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase().trim();
}
export function matches(e: Entry, term: string, context?: string) {
  const data = searchText(
    [
      e.title,
      e.source,
      e.authors,
      e.place,
      e.url,
      e.note,
      e.format,
      e.signals?.join(" "),
      categories[e.kind],
      context,
    ].join(" "),
  );
  return searchText(term)
    .split(/\s+/)
    .every((word) => data.includes(word));
}

export const topics = {
  "AI & language":
    /\b(?:ai|llms?|nlp|machine learning|language models?|artificial intelligence|transformers?|embeddings?|generative)\b/i,
  "Archives & heritage":
    /archiv|heritage|museum|manuscript|cultural memory|digit[ia][sz]|histor[yi]|archaeolog/i,
  "Text analysis":
    /text|mining|literar|stylometr|reading|linguist|corpus|corpora|poetry|narrative|ocr|transcri/i,
  "Maps & networks": /spatial|maps?\b|mapping|network|graphs?\b|geograph|gis\b|cartograph/i,
  "Tools & data":
    /edition|database|dataset|tool|software|framework|open.source|collection|data |zotero|iiif/i,
  "Art & media": /art\b|music|photo|imag|visual|film|video|audio|cinema|multimodal/i,
};
export type Topic = keyof typeof topics;
export function inTopic(e: Entry, topic: Topic) {
  return topics[topic].test([e.title, e.note, e.signals?.join(" ")].join(" "));
}

export function reasonFor(e: Entry, today: string) {
  if (e.start)
    return e.start <= today ? "The event is under way." : "Events move up as their start date approaches.";
  if (e.deadline && days(today, e.deadline) < 32) return "The closing date is less than a month away.";
  if (e.kind === "development" && inTopic(e, "Tools & data"))
    return "This update concerns a research tool, collection or dataset.";
  if (e.core) return "The article appeared in a specialist digital humanities journal.";
  if (e.signals?.length)
    return "Brilliant Reader matched this article to a computational method and a humanities topic.";
  if (e.kind === "paper")
    return "This contribution comes from a tracked conference collection. Results alternate across venues.";
  if (e.indexed) return "This call was recently added to the calendar.";
  return "The ranking considers the posting date and balances different types of updates.";
}

function relevance(e: Entry, today: string) {
  const age = Math.max(0, days(e.date, today));
  let score = 42 * Math.exp(-age / 15);
  if (e.core) score += 7;
  if (e.signals?.length) score += Math.min(9, e.signals.length * 3);
  if (e.kind === "paper" && e.presented) score -= 12;
  if (e.kind === "development" && inTopic(e, "Tools & data")) score += 6;
  if (e.kind === "conference" && e.start) score = 54 * Math.exp(-Math.max(0, days(today, e.start)) / 65);
  if (e.deadline) score += Math.max(0, 16 - days(today, e.deadline) / 2);
  if (
    /digital humanities|computational humanities|digital history|digital scholarship|digital archives/i.test(
      e.title,
    )
  )
    score += 6;
  return score;
}

// Interleave the highest scoring records. A single large proceedings release should
// never displace every new job, call or publication in the first screen.
export function highlights(entries: Entry[], today: string) {
  const queue = entries
    .map((item) => ({ item, score: relevance(item, today) }))
    .sort((a, b) => b.score - a.score);
  const top: Entry[] = [];
  while (queue.length && top.length < 36) {
    let best = -Infinity,
      at = 0;
    for (const [i, candidate] of queue.entries()) {
      if (candidate.score <= best) break;
      let score = candidate.score;
      for (const prev of top.slice(-6)) {
        if (prev.kind === candidate.item.kind) score -= 15;
        if (prev.source === candidate.item.source) score -= 19;
      }
      if (score > best) {
        best = score;
        at = i;
      }
    }
    top.push(queue.splice(at, 1)[0].item);
  }
  return [...top, ...queue.map((r) => r.item)];
}

export function calendarFile(e: Entry) {
  const start = e.deadline || e.start;
  if (!start) return "";
  const end = new Date((e.end || start) + "T00:00:00Z");
  end.setUTCDate(end.getUTCDate() + 1);
  const escape = (text: string) => text.replace(/([\\,;])/g, "\\$1").replace(/[\r\n]+/g, "\\n");
  const fold = (line: string) => {
    let size = 0,
      result = "";
    for (const char of line) {
      const bytes = new TextEncoder().encode(char).length;
      if (size + bytes > 75) {
        result += "\r\n ";
        size = 1;
      }
      result += char;
      size += bytes;
    }
    return result;
  };
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Brilliant//DH//EN",
    "BEGIN:VEVENT",
    "UID:" + e.id + "@brilliant-dh",
    "DTSTAMP:" +
      new Date()
        .toISOString()
        .replace(/[-:]/g, "")
        .replace(/\.\d+Z/, "Z"),
    "DTSTART;VALUE=DATE:" + start.replaceAll("-", ""),
    "DTEND;VALUE=DATE:" + end.toISOString().slice(0, 10).replaceAll("-", ""),
    "SUMMARY:" + (e.deadline ? "Deadline: " : "") + escape(e.title),
    "URL:" + (e.direct || e.url),
    "DESCRIPTION:" + escape("Check the exact time and time zone at " + (e.direct || e.url)),
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ]
    .map(fold)
    .join("\r\n");
}

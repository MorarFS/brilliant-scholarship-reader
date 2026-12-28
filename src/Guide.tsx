import { ArrowRight, ArrowUpRight, BookOpen, Bookmark, Check } from "lucide-react";
import { type coverage, researchExample } from "./discoveryGuide";
import { pretty, range, type Entry, type Index, type Kind } from "./world";

const repository = "https://github.com/MorarFS/brilliant-scholarship-reader";
const december =
  repository + "/compare/c7c6acca2747e3e48ab093ddc461a6e54f4fdbfa...c8a93708b947ed553d13a6edffcf8ecb2c8b2da4";
export const methodology = repository + "#how-the-homepage-updates";

export function About({
  data,
  summary,
  browse,
}: {
  data: Index;
  summary: ReturnType<typeof coverage>;
  browse: (kind: Kind) => void;
}) {
  const { total, counts, journals, other, sources } = summary;
  return (
    <section className="guide about">
      <h1>
        About Brilliant<span>.</span>
      </h1>
      <p className="lead">
        <a href="https://github.com/MorarFS">Florin-Stefan Morar</a> built Brilliant so digital humanists can
        read new research and find places to present their own work in one public index.
      </p>
      <div className="guide-links">
        <a href="#example">
          Try an example <ArrowRight size={16} />
        </a>
        <a href="?reader">
          Open Reader <BookOpen size={17} />
        </a>
      </div>
      <div className="about-body">
        <section className="ledger">
          <h2>{total.toLocaleString("en")} records</h2>
          <p>
            Index updated <time dateTime={data.updated}>{pretty(data.updated)}</time>
          </p>
          <ul>
            {counts.map(({ kind, label, count }) => (
              <li key={kind}>
                <button onClick={() => browse(kind)}>
                  {label} <strong>{count.toLocaleString("en")}</strong>
                  <ArrowRight size={15} />
                </button>
              </li>
            ))}
          </ul>
          <p>
            Each record has its own ID. Several abstracts can link to the same volume. Discover hides expired
            listings between updates.
          </p>
          <a className="guide-link" href="#sources">
            Browse all {sources} sources <ArrowRight size={16} />
          </a>
        </section>
        <div className="guide-copy">
          <h2>From discovery to reading</h2>
          <p>
            Search journal articles alongside conference papers and abstracts, upcoming events, calls, jobs,
            prizes and news of research tools and collections. Open a paper in Reader to take notes or
            annotate an available PDF. This browser stores your annotations and keeps Discover bookmarks
            separate from your reading list.
          </p>
          <h2>How the index works</h2>
          <p>
            Brilliant automatically checks {journals} journals and {other} other sources daily. Journal
            records come from OpenAlex, Crossref and publishers. Conference collections include ADHO, CHR and
            ACL Anthology. Society feeds and{" "}
            <a href="https://digitalhumanitiesnow.org/">Digital Humanities Now</a> supply announcements. Each
            feed publisher counts once. Selected events are added by hand.
          </p>
          <p>
            Highlights balance sources and favour recent work, relevant methods and approaching dates.
            Rankings reflect timing and relevance, without judging research quality. The source list and
            mostly English search terms leave gaps across regions and languages. Check eligibility, closing
            times and changes with the organisers.
          </p>
          <h2>What changed in December</h2>
          <p>
            On <a href={december}>24 December 2026</a>, Brilliant expanded the original Reader with a public
            discovery index, conference collections and a calendar linking events to submission deadlines.
          </p>
          <div className="guide-links">
            <a href={methodology}>
              Methodology <ArrowUpRight size={15} />
            </a>
            <a href={repository}>
              Repository <ArrowUpRight size={15} />
            </a>
            <a href={repository + "/graphs/contributors"}>
              Contributors <ArrowUpRight size={15} />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

type ExampleProps = {
  items: Entry[];
  today: string;
  select: (item: Entry) => void;
  isSaved: (item: Entry) => boolean;
  toggle: (item: Entry) => void;
  browse: (kind: Kind) => void;
};

export function Example({ items, today, select, isSaved, toggle, browse }: ExampleProps) {
  const example = researchExample(items, today);
  if (!example) {
    return (
      <section className="guide example">
        <h1>
          From paper to proposal<span>.</span>
        </h1>
        <p className="lead">
          Find a paper and open it in Reader. Browse upcoming conferences, then use the bookmark beside a call
          to save it in this browser.
        </p>
        <div className="guide-links">
          <button onClick={() => browse("article")}>
            Find a paper <ArrowRight size={16} />
          </button>
          <button onClick={() => browse("conference")}>
            Explore conferences <ArrowRight size={16} />
          </button>
          <button onClick={() => browse("call")}>
            Browse calls <ArrowRight size={16} />
          </button>
        </div>
      </section>
    );
  }
  const { article, conference, call, deadline, question, introduction, paperId } = example;
  const saved = isSaved(call);
  return (
    <section className="guide example">
      <h1>{question}</h1>
      <p className="lead">{introduction}</p>
      <ol>
        <li>
          <div>
            <h2>
              <button onClick={() => select(article)}>{article.title}</button>
            </h2>
            <p>
              {article.authors} · <i>{article.source}</i> · {pretty(article.date)}
            </p>
          </div>
          <a
            className="guide-link"
            href={"?reader&paper=" + encodeURIComponent(paperId)}
            target="_blank"
            rel="noreferrer"
          >
            Open in Reader <ArrowUpRight size={16} />
          </a>
        </li>
        <li>
          <div>
            <h2>
              <button onClick={() => select(conference)}>{conference.title}</button>
            </h2>
            <p>
              {range(conference)} · {conference.place}
            </p>
          </div>
          <button className="guide-link" onClick={() => select(conference)}>
            View conference <ArrowRight size={16} />
          </button>
        </li>
        <li>
          <div>
            <h2>
              <button onClick={() => select(call)}>{call.title}</button>
            </h2>
            <p>
              Due {pretty(deadline)} ·{" "}
              <a href={call.direct || call.url} target="_blank" rel="noreferrer">
                Check the call <ArrowUpRight size={14} />
              </a>
            </p>
          </div>
          <button className="primary" aria-pressed={saved} onClick={() => toggle(call)}>
            {saved ? <Check size={17} /> : <Bookmark size={17} />}
            {saved ? "Saved" : "Save call"}
          </button>
        </li>
      </ol>
      <div className="guide-links">
        <a href="./">
          Return to Discover <ArrowRight size={16} />
        </a>
        {saved && (
          <a href="#saved">
            View saved updates <ArrowRight size={16} />
          </a>
        )}
      </div>
    </section>
  );
}

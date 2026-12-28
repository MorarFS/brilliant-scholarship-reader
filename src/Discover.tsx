import { useEffect, useEffectEvent, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Bookmark,
  CalendarDays,
  CalendarPlus,
  Check,
  ChevronDown,
  CircleHelp,
  FileText,
  Globe2,
  Layers3,
  LibraryBig,
  MapPin,
  Megaphone,
  BriefcaseBusiness,
  Radio,
  Search,
  SlidersHorizontal,
  Trophy,
  UsersRound,
  X,
} from "lucide-react";
import {
  calendarFile,
  categories,
  reasonFor,
  expired,
  highlights,
  inTopic,
  matches,
  pretty,
  range,
  searchText,
  topics,
  type Category,
  type Entry,
  type Index,
  type Topic,
} from "./world";
import { About, Example, methodology } from "./Guide";
import { coverage, exampleQuestion } from "./discoveryGuide";
import "@fontsource-variable/dm-sans/standard.css";
import "@fontsource-variable/newsreader/standard.css";
import "@fontsource-variable/newsreader/standard-italic.css";
import "./discover.css";

const icons = {
  all: Layers3,
  article: BookOpen,
  paper: FileText,
  conference: UsersRound,
  call: Megaphone,
  job: BriefcaseBusiness,
  prize: Trophy,
  development: Radio,
};
const label = {
  article: "Scholarship",
  paper: "Conference paper",
  conference: "Conference",
  call: "Call for papers",
  job: "Job",
  prize: "Prize",
  development: "Development",
};
const sections = {
  discover: "Discover",
  calendar: "Calendar",
  sources: "Sources",
  saved: "Saved",
  about: "About",
  example: "Research example",
};
type Page = keyof typeof sections;
function currentPage(): Page {
  const name = location.hash.slice(1);
  return Object.hasOwn(sections, name) ? (name as Page) : "discover";
}
const store = "brilliant-world-bookmarks-v1";
const utc = () => new Date().toISOString().slice(0, 10);
const dateKey = (e: Entry) => e.deadline || e.start || "";
function loadSaved(): Entry[] {
  try {
    const items = JSON.parse(localStorage.getItem(store) || "[]");
    return Array.isArray(items)
      ? items.filter((e) => e && Object.hasOwn(label, e.kind) && /^https?:\/\//.test(e.url))
      : [];
  } catch {
    return [];
  }
}

function Modal({ children, close }: { children: ReactNode; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    const outside = (event: MouseEvent) => {
      if (event.target === el) el.requestClose();
    };
    el.addEventListener("click", outside);
    return () => {
      el.removeEventListener("click", outside);
      el.close();
    };
  }, []);
  return (
    <dialog ref={ref} aria-labelledby="dialog-title" onCancel={close}>
      <div className="inside">
        <button className="square close" onClick={close} aria-label="Close">
          <X />
        </button>
        {children}
      </div>
    </dialog>
  );
}

function Stamp({ iso }: { iso: string }) {
  return (
    <time dateTime={iso} className="stamp">
      <span>{pretty(iso, false).split(" ")[1]}</span>
      {iso.slice(-2)}
    </time>
  );
}
function Chip({ entry }: { entry: Entry }) {
  const Icon = icons[entry.kind];
  return (
    <span className={"chip " + entry.kind}>
      <Icon size={15} />
      {label[entry.kind]}
    </span>
  );
}
function feedDate(e: Entry) {
  if (e.start) return range(e);
  if (e.indexed) return "Indexed " + pretty(e.date);
  const prefix =
    e.kind === "paper"
      ? e.presented || e.format === "Proceedings paper"
        ? "Indexed "
        : "Volume published "
      : "";
  return prefix + pretty(e.date);
}
function Sources({ data, search, choose }: { data: Index; search: string; choose: (name: string) => void }) {
  const [type, setType] = useState("All sources");
  const sources = [
    ...data.journals.map((j) => ({
      title: j.title,
      url: j.url,
      group: "Journals",
      feeds: [],
      info:
        j.issns.join(", ") +
        " · " +
        (j.year ? j.quartile + " SJR " + j.year : "Specialist") +
        " · " +
        (j.full ? "All articles" : "Filtered for relevance") +
        (j.publisherError
          ? " · Publisher feed unavailable"
          : j.publisherChecked
            ? " · Publisher checked " + pretty(j.publisherChecked)
            : ""),
      description: j.focus,
    })),
    ...data.venues
      .filter((v, i, all) => all.findIndex((x) => x.source === v.source) === i)
      .map((v) => {
        const feeds = data.venues.filter((x) => x.source === v.source);
        const error = feeds.find((x) => x.error);
        const status = error
          ? error.success
            ? "Last available " + pretty(error.success)
            : "Unavailable"
          : "Checked " + pretty(v.success!);
        return {
          title: v.source,
          feeds,
          url: v.url,
          group: v.parser ? "Proceedings" : "News & opportunities",
          info: v.region + " · " + status,
          description: feeds.length > 1 ? feeds.length + " feeds" : "",
        };
      }),
  ].filter(
    (j) =>
      (type === "All sources" || type === j.group) &&
      searchText([j.title, j.info, j.description].join(" ")).includes(searchText(search)),
  );
  return (
    <section className="directory">
      <div className="bar">
        <h2>Tracked sources</h2>
        <label className="drop">
          {type}
          <ChevronDown size={16} />
          <select aria-label="Source type" value={type} onChange={(e) => setType(e.target.value)}>
            {["All sources", "Journals", "Proceedings", "News & opportunities"].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
      </div>
      <p>
        Brilliant checks {data.journals.length} journals and {data.venues.length} feeds and conference
        collections daily. Multiple feeds from the same publisher share a listing. Journal metadata from
        OpenAlex, Crossref and publishers was last refreshed on {pretty(data.papersUpdated)}. Specialist
        journals include all indexed articles. Other journals use Reader’s method and humanities filters.{" "}
        <a href="#about">Coverage and limits</a> · <a href={methodology}>Methodology</a>
      </p>
      {sources.map((j) => {
        const count = data.items.filter((e) => e.source === j.title).length;
        return (
          <div key={j.title} className="source-line">
            <div>
              <a className="source-out" href={j.url} target="_blank" rel="noreferrer">
                {j.title} <ArrowUpRight size={15} />
              </a>
              <small>{j.info}</small>
              {j.feeds.length > 1 && (
                <small className="feed-links">
                  {j.feeds.length} feeds
                  {j.feeds.map((feed) => (
                    <a key={feed.url} href={feed.url} target="_blank" rel="noreferrer">
                      {new URL(feed.url).pathname.split("/").filter(Boolean).at(-2) || "Main"}
                    </a>
                  ))}
                </small>
              )}
            </div>
            {count ? (
              <button onClick={() => choose(j.title)}>
                {count.toLocaleString()} {count === 1 ? "entry" : "entries"} <ArrowRight size={15} />
              </button>
            ) : (
              <small>No current entries</small>
            )}
          </div>
        );
      })}
      {!sources.length && <p>No sources match this search.</p>}
    </section>
  );
}

export default function Discover() {
  const [data, setData] = useState<Index>();
  const [error, setError] = useState("");
  const [today, setToday] = useState(utc);
  const [bookmarks, setBookmarks] = useState(loadSaved);
  const [storageError, setStorageError] = useState(false);
  const [page, setPage] = useState<Page>(currentPage);
  const [category, setCategory] = useState<Category>("all");
  const [search, setSearch] = useState("");
  const [topic, setTopic] = useState<Topic | "">("");
  const [source, setSource] = useState("");
  const [format, setFormat] = useState("");
  const [filters, setFilters] = useState(false);
  const [sort, setSort] = useState("Highlights");
  const [visible, setVisible] = useState(20);
  const [selected, setSelected] = useState<Entry>();
  const [help, setHelp] = useState(false);
  const searchBox = useRef<HTMLInputElement>(null);
  const tabs = useRef<HTMLDivElement>(null);

  const followLocation = useEffectEvent(() => navigate(currentPage()));
  useEffect(() => {
    const follow = () => followLocation();
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, []);

  useEffect(() => {
    document.title = page === "discover" ? "Brilliant | Digital Humanities" : sections[page] + " | Brilliant";
  }, [page]);

  useEffect(() => {
    const controller = new AbortController();
    async function refresh() {
      setToday(utc());
      try {
        const response = await fetch(import.meta.env.BASE_URL + "data/world.json", {
          cache: "no-cache",
          signal: controller.signal,
        });
        if (!response.ok) throw Error();
        const next: Index = await response.json();
        if (!next.items?.length || !next.journals || !next.venues) throw Error();
        setData(next);
        setError("");
      } catch {
        if (!controller.signal.aborted) setError("Could not retrieve updates.");
      }
    }
    void refresh();
    const timer = window.setInterval(refresh, 30 * 60 * 1000);
    function shortcut(event: KeyboardEvent) {
      if (
        event.key === "/" &&
        !event.metaKey &&
        !event.ctrlKey &&
        !document.querySelector("dialog[open]") &&
        event.target !== searchBox.current
      ) {
        event.preventDefault();
        searchBox.current?.focus();
      }
    }
    function sync(event: StorageEvent) {
      if (event.key === store) setBookmarks(loadSaved());
    }
    window.addEventListener("storage", sync);
    window.addEventListener("keydown", shortcut);
    return () => {
      controller.abort();
      clearInterval(timer);
      window.removeEventListener("storage", sync);
      window.removeEventListener("keydown", shortcut);
    };
  }, []);

  const live = useMemo(() => data?.items.filter((e) => !expired(e, today)) || [], [data, today]);
  const saved = useMemo(
    () => bookmarks.map((b) => data?.items.find((e) => e.id === b.id) || b),
    [bookmarks, data],
  );
  const upcoming = useMemo(
    () => live.filter(dateKey).sort((a, b) => dateKey(a).localeCompare(dateKey(b))),
    [live],
  );
  const base = page === "saved" ? saved : page === "calendar" ? upcoming : live;
  const byCategory = useMemo(
    () => base.filter((e) => category === "all" || e.kind === category),
    [base, category],
  );
  const availableSources = useMemo(
    () => Array.from(new Set(byCategory.map((e) => e.source))).sort(),
    [byCategory],
  );
  const shown = useMemo(() => {
    const items = byCategory.filter(
      (e) =>
        (!search || matches(e, search, exampleQuestion(e))) &&
        (!topic || inTopic(e, topic)) &&
        (!source || source === e.source) &&
        (!format || e.format === format),
    );
    if (page === "calendar" || page === "saved") return items;
    if (sort === "Highlights") return highlights(items, today);
    if (sort === "Soonest first")
      return items.filter(dateKey).sort((a, b) => dateKey(a).localeCompare(dateKey(b)));
    return items.sort((a, b) => (b.curated ? "" : b.date).localeCompare(a.curated ? "" : a.date));
  }, [byCategory, search, topic, source, format, page, sort, today]);
  const dated = shown.filter((e) => e.deadline).sort((a, b) => a.deadline!.localeCompare(b.deadline!));
  const deadlines = (
    (category === "all" && (topic || source || search)) || ["prize", "job", "call"].includes(category)
      ? dated
      : upcoming.filter((e) => e.deadline)
  ).slice(0, 5);
  const eventList = upcoming.filter((e) => e.start).slice(0, 3);
  const filterCount = [topic, source, format].filter(Boolean).length;
  const clear = () => {
    setTopic("");
    setSource("");
    setFormat("");
    setVisible(20);
  };
  function navigate(next: Page, cat: Category = "all") {
    const hash = next === "discover" ? "" : "#" + next;
    if (location.hash !== hash) history.pushState(null, "", location.pathname + location.search + hash);
    setPage(next);
    setCategory(cat);
    setSearch("");
    setFilters(cat === "paper");
    clear();
    setSelected(undefined);
    setHelp(false);
    setSort(cat === "conference" ? "Soonest first" : cat === "all" ? "Highlights" : "Newest first");
    window.scrollTo({ top: 0 });
  }
  function categoryChange(next: Category) {
    clear();
    setCategory(next);
    setFilters(next === "paper");
    setSort(next === "conference" ? "Soonest first" : next === "all" ? "Highlights" : "Newest first");
  }
  function chooseSource(name: string) {
    navigate("discover");
    setSource(name);
    setFilters(true);
    setSort("Newest first");
  }
  function isSaved(e: Entry) {
    return saved.some((x) => x.id === e.id);
  }
  function toggle(e: Entry) {
    const next = isSaved(e) ? saved.filter((x) => x.id !== e.id) : [e, ...saved];
    try {
      localStorage.setItem(store, JSON.stringify(next));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
    setBookmarks(next);
  }
  function bookmark(e: Entry) {
    const on = isSaved(e);
    return (
      <button
        className={"square mark" + (on ? " marked" : "")}
        aria-label={(on ? "Remove bookmark for " : "Bookmark ") + e.title}
        aria-pressed={on}
        title={on ? "Remove from saved" : "Save"}
        onClick={() => toggle(e)}
      >
        <Bookmark size={20} fill={on ? "currentColor" : "none"} />
      </button>
    );
  }
  const header =
    sort === "Soonest first" && category === "all" && page === "discover" && !search && !filterCount
      ? "Upcoming dates"
      : page === "discover"
        ? search || filterCount
          ? "Search results"
          : category === "all"
            ? sort === "Highlights"
              ? "Highlights"
              : "Latest updates"
            : categories[category]
        : page === "saved"
          ? "Saved updates"
          : "Calendar";
  const related =
    selected &&
    live.find(
      (e) => e.id !== selected.id && (selected.conferenceId === e.id || e.conferenceId === selected.id),
    );
  const active = selected;
  function close() {
    setSelected(undefined);
    setHelp(false);
  }
  const summary = useMemo(() => data && coverage(data), [data]);
  const browse = (kind: Category) => navigate("discover", kind);
  return (
    <>
      <a
        href="#content"
        className="skip"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById("content")?.focus();
        }}
      >
        Skip to content
      </a>
      <header className="mast">
        <div className="wrap top">
          <a className="brand" href="./">
            <img src="./mark.svg" width="37" height="37" alt="" />
            Brilliant
          </a>
          <nav aria-label="Main navigation">
            {(["discover", "calendar", "sources"] as const).map((p) => (
              <button key={p} aria-current={page === p ? "page" : undefined} onClick={() => navigate(p)}>
                {sections[p]}
              </button>
            ))}
            <a href="#about" aria-current={page === "about" ? "page" : undefined}>
              About
            </a>
            <a href="?reader">
              Reader <ArrowUpRight size={15} />
            </a>
          </nav>
          <div className="search">
            <Search size={18} />
            <input
              ref={searchBox}
              type="search"
              value={search}
              onChange={(e) => {
                if (page === "about" || page === "example") navigate("discover");
                setSearch(e.target.value);
                setVisible(20);
              }}
              placeholder={page === "sources" ? "Search sources" : "Search updates"}
              aria-label="Search"
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setSearch("");
                  searchBox.current?.blur();
                }
              }}
            />
            {search ? (
              <button
                aria-label="Clear search"
                onClick={() => {
                  setSearch("");
                  searchBox.current?.focus();
                }}
              >
                <X size={17} />
              </button>
            ) : (
              <kbd>/</kbd>
            )}
          </div>
          <button
            className="saved"
            aria-current={page === "saved" ? "page" : undefined}
            onClick={() => navigate("saved")}
          >
            <Bookmark size={19} fill={page === "saved" ? "currentColor" : "none"} />
            Saved{saved.length > 0 && <span>{saved.length}</span>}
          </button>
        </div>
      </header>
      <main className="wrap" id="content" tabIndex={-1}>
        {page === "discover" && (
          <div className="heading">
            <div>
              <h1>
                Digital Humanities<span>.</span>
              </h1>
              <p>Scholarship, events and opportunities from around the world.</p>
              <div className="status">
                {data && (
                  <>
                    <i className={error ? "warn" : ""} />
                    Updated {pretty(data.updated)}
                    <b>·</b>
                    <button onClick={() => navigate("sources")}>{summary?.sources} sources</button>
                    <b>·</b>
                    <a href="#example">
                      Try an example <ArrowRight size={15} />
                    </a>
                  </>
                )}
              </div>
            </div>
            <img className="atlas" alt="" src="./atlas.svg" />
          </div>
        )}
        {error && (
          <div role="alert" className="notice">
            {error} {data && "Showing the last available data."}{" "}
            <button onClick={() => location.reload()}>Try again</button>
          </div>
        )}
        {storageError && (
          <div role="alert" className="notice">
            Storage is unavailable. Changes will last until you leave this page.
          </div>
        )}
        {!data && !error && <p role="status">Loading updates…</p>}
        {data &&
          summary &&
          (page === "about" ? (
            <About data={data} summary={summary} browse={browse} />
          ) : page === "example" ? (
            <Example
              items={live}
              today={today}
              select={setSelected}
              isSaved={isSaved}
              toggle={toggle}
              browse={browse}
            />
          ) : page === "sources" ? (
            <Sources data={data} choose={chooseSource} search={search} />
          ) : (
            <>
              <div className="tabwrap">
                <div ref={tabs} className="category" role="group" aria-label="Filter by category">
                  {(Object.keys(categories) as Category[])
                    .filter(
                      (c) => page !== "calendar" || ["all", "job", "call", "prize", "conference"].includes(c),
                    )
                    .map((c) => {
                      const Icon = icons[c];
                      return (
                        <button
                          key={c}
                          aria-pressed={category === c}
                          onClick={(e) => {
                            categoryChange(c);
                            e.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" });
                          }}
                        >
                          <Icon size={18} />
                          {c === "all" && page === "calendar" ? "All dates" : categories[c]}
                        </button>
                      );
                    })}
                </div>
                <button
                  className="tabmore"
                  aria-label="Show more categories"
                  onClick={() => {
                    const row = tabs.current!;
                    row.scrollLeft =
                      row.scrollLeft + row.clientWidth >= row.scrollWidth - 1
                        ? 0
                        : row.scrollLeft + row.clientWidth - 65;
                  }}
                >
                  <ArrowRight size={16} />
                </button>
              </div>
              <div className="layout">
                <section className="feed">
                  <div className="bar">
                    <h2 aria-live="polite">
                      {header}
                      {(filterCount > 0 || search || page !== "discover" || category !== "all") && (
                        <small>{shown.length.toLocaleString()}</small>
                      )}
                    </h2>
                    {page === "discover" && sort === "Highlights" && !search && (
                      <button className="help" aria-label="How highlights work" onClick={() => setHelp(true)}>
                        <CircleHelp size={16} />
                      </button>
                    )}
                    <div className="tools">
                      {page === "discover" && (
                        <label className="drop">
                          {sort === "Highlights" ? "Most relevant" : sort}
                          <ChevronDown size={15} />
                          <select
                            value={sort}
                            aria-label="Sort updates"
                            onChange={(e) => {
                              setSort(e.target.value);
                              setVisible(20);
                            }}
                          >
                            <option value="Highlights">Most relevant</option>
                            <option>Newest first</option>
                            {["all", "conference", "call", "job", "prize"].includes(category) && (
                              <option value="Soonest first">Dated only, soonest first</option>
                            )}
                          </select>
                        </label>
                      )}
                      <button
                        className="filterbtn"
                        aria-expanded={filters}
                        onClick={() => setFilters(!filters)}
                      >
                        <SlidersHorizontal size={16} /> Filters{filterCount ? " (" + filterCount + ")" : ""}
                      </button>
                    </div>
                  </div>
                  {filters && (
                    <div className="filters">
                      <select
                        aria-label="Filter by topic"
                        value={topic}
                        onChange={(e) => {
                          setTopic(e.target.value as Topic | "");
                          setVisible(20);
                        }}
                      >
                        <option value="">All topics</option>
                        {Object.keys(topics).map((t) => (
                          <option key={t}>{t}</option>
                        ))}
                      </select>
                      <select
                        aria-label="Filter by source"
                        value={source}
                        onChange={(e) => {
                          setSource(e.target.value);
                          setVisible(20);
                        }}
                      >
                        <option value="">All sources</option>
                        {availableSources.map((j) => (
                          <option key={j}>{j}</option>
                        ))}
                      </select>
                      {category === "paper" && (
                        <select
                          aria-label="Paper format"
                          value={format}
                          onChange={(e) => {
                            setFormat(e.target.value);
                            setVisible(20);
                          }}
                        >
                          <option value="">All formats</option>
                          {Array.from(new Set(byCategory.map((e) => e.format))).map((f) => (
                            <option key={f}>{f}</option>
                          ))}
                        </select>
                      )}
                      <button onClick={clear}>Reset</button>
                    </div>
                  )}
                  {page !== "discover" && (
                    <p className="hint">
                      {page === "saved"
                        ? "Saved in this browser. Your separate reading list is in Reader."
                        : "Conference dates and deadlines. Confirm closing times and time zones with each organiser."}
                    </p>
                  )}
                  {shown.slice(0, visible).map((e) => (
                    <article key={e.id}>
                      {page === "calendar" && <Stamp iso={dateKey(e)} />}
                      <div className="story">
                        <div className="meta">
                          <Chip entry={e} />
                          <b>·</b>
                          {page === "calendar" && e.deadline ? "Due " + pretty(e.deadline) : feedDate(e)}
                        </div>
                        <h3>
                          <button onClick={() => setSelected(e)}>{e.title}</button>
                        </h3>
                        <div className="attribution">
                          {e.authors && (
                            <>
                              <span className="authors">{e.authors}</span>
                              <b>·</b>
                            </>
                          )}
                          <span>{e.source}</span>
                          {e.place && (
                            <span className="place">
                              <MapPin size={14} />
                              {e.place}
                            </span>
                          )}
                          {page !== "calendar" && e.deadline && (
                            <span className="due">
                              <CalendarDays size={14} />
                              Due {pretty(e.deadline, false)}
                            </span>
                          )}
                          {page === "saved" && expired(e, today) && <span>Past listing</span>}
                        </div>
                      </div>
                      {bookmark(e)}
                    </article>
                  ))}
                  {!shown.length && (
                    <div className="empty">
                      <h3>
                        {page === "saved" && !saved.length ? "No saved updates yet" : "No matching updates"}
                      </h3>
                      <p>
                        {page === "saved" && !saved.length
                          ? "Use the bookmark beside a title to save it here."
                          : "Try another search or clear your filters."}
                      </p>
                      <button onClick={() => navigate(page === "saved" && !saved.length ? "discover" : page)}>
                        {page === "saved" && !saved.length ? "Browse updates" : "Clear filters"}{" "}
                        <ArrowRight size={16} />
                      </button>
                    </div>
                  )}
                  {shown.length > visible && (
                    <button className="more" onClick={() => setVisible(visible + 20)}>
                      Show more <ChevronDown size={18} />
                    </button>
                  )}
                </section>
                <aside>
                  <div className="agenda">
                    <div className="agenda-title">
                      <CalendarDays size={21} />
                      <h2>{page === "calendar" ? "Next conferences" : "Upcoming deadlines"}</h2>
                    </div>
                    {(page === "calendar" ? eventList : deadlines).map((e) => (
                      <button className="date-row" key={e.id} onClick={() => setSelected(e)}>
                        <Stamp iso={dateKey(e)} />
                        <span className="what">
                          {e.title}
                          <small>{e.start ? e.place : label[e.kind]}</small>
                        </span>
                      </button>
                    ))}
                    {page !== "calendar" && !deadlines.length && (
                      <p className="hint">No dated deadlines for this selection.</p>
                    )}
                    <button
                      className="agenda-link"
                      onClick={() =>
                        page === "calendar" ? navigate("discover", "conference") : navigate("calendar")
                      }
                    >
                      {page === "calendar" ? "Browse conferences" : "View full calendar"}
                      <ArrowRight size={17} />
                    </button>
                  </div>
                  <button className="source-link" onClick={() => navigate("sources")}>
                    <LibraryBig size={20} />
                    <span>
                      Journals & venues
                      <small>
                        {summary.journals} journals and {summary.other} other sources
                      </small>
                    </span>
                    <ArrowRight size={17} />
                  </button>
                </aside>
              </div>
            </>
          ))}
      </main>
      <footer className="wrap">
        <span>Brilliant · Digital Humanities</span>
        <a href="#about">About Brilliant</a>
        <button onClick={() => setHelp(true)}>How updates work</button>
        <a href="?reader">
          Original reader <ArrowUpRight size={15} />
        </a>
      </footer>
      {help && (
        <Modal close={close}>
          <Globe2 />
          <h2 id="dialog-title">How highlights work</h2>
          <p>
            Brilliant checks journal metadata, conference programmes and public announcements daily. New
            records, imminent deadlines, specialist journals and digital research methods receive more weight.
            Recent tools and datasets also get a boost.
          </p>
          <p>
            The first 36 results alternate sources and categories when possible. This limits the impact of
            large proceedings releases. Select “Newest first” for dated posts in time order. Conferences with
            only an event date follow the dated posts.
          </p>
          <p>
            Dates for conference papers may reflect indexing or the publication of an abstract collection.
            Listings without a confirmed deadline stay out of the calendar. Coverage depends on the sources
            and their metadata.
          </p>
          <button
            className="primary"
            onClick={() => {
              close();
              navigate("sources");
            }}
          >
            Explore sources <ArrowRight size={17} />
          </button>
        </Modal>
      )}
      {active && (
        <Modal close={close}>
          <Chip entry={active} />
          <h2 id="dialog-title">{active.title}</h2>
          {active.authors && <p>{active.authors}</p>}
          <div className="details">
            <strong>{active.source}</strong>
            <span>
              {active.format && active.format + " · "}
              {feedDate(active)}
            </span>
            {active.place && <span>{active.place}</span>}
            {active.deadline && <strong>Deadline {pretty(active.deadline)}</strong>}
            {active.presented && <span>Programme starts {pretty(active.presented)}</span>}
            {active.signals?.length ? <span>{active.signals.join(" · ")}</span> : null}
          </div>
          {exampleQuestion(active) && <p>{exampleQuestion(active)}</p>}
          {active.note && <p>{active.note}</p>}
          {active.cached && (
            <p className="hint">
              The source was unavailable at the last check. This record comes from an earlier update.
            </p>
          )}
          {page === "discover" &&
            sort === "Highlights" &&
            shown.slice(0, 36).some((e) => e.id === active.id) && (
              <p className="hint">
                <strong>Why this appears</strong>
                <br />
                {reasonFor(active, today)}
              </p>
            )}
          {["call", "job", "prize"].includes(active.kind) && (
            <p className="hint">
              {active.deadline
                ? "Check eligibility, closing time and time zone at the source."
                : "No confirmed deadline. Check the original notice for availability."}
            </p>
          )}
          {related && (
            <button className="related" onClick={() => setSelected(related)}>
              See {related.kind === "call" ? "call for papers" : "conference"} <ArrowRight size={16} />
            </button>
          )}
          <div className="actions">
            <a className="primary" href={active.direct || active.url} target="_blank" rel="noreferrer">
              {active.direct?.endsWith(".pdf")
                ? "Read PDF"
                : active.kind === "article"
                  ? "View article"
                  : active.kind === "paper"
                    ? active.format?.includes("abstract")
                      ? "Book of abstracts"
                      : "View paper"
                    : active.kind === "conference" && active.direct
                      ? "Programme"
                      : "Visit source"}{" "}
              <ArrowUpRight size={17} />
            </a>
            {(active.kind === "paper" || active.kind === "article") && (
              <a
                href={
                  active.paperId
                    ? "?reader&paper=" + encodeURIComponent(active.paperId)
                    : "?reader&entry=" + active.id
                }
              >
                Open in Reader <BookOpen size={16} />
              </a>
            )}
            {active.direct && (
              <a href={active.url} target="_blank" rel="noreferrer">
                Original listing <ArrowUpRight size={15} />
              </a>
            )}
            {dateKey(active) && (
              <a
                href={"data:text/calendar;charset=utf-8," + encodeURIComponent(calendarFile(active))}
                download={"brilliant-" + active.id + ".ics"}
              >
                <CalendarPlus size={16} />
                Add to calendar
              </a>
            )}
            <button onClick={() => toggle(active)}>
              {isSaved(active) ? <Check size={16} /> : <Bookmark size={16} />}
              {isSaved(active) ? "Saved" : "Save"}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}

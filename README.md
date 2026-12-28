# Brilliant | Digital Humanities

[Discover](https://morarfs.github.io/brilliant-scholarship-reader/) brings together articles, conference papers and abstracts, events, calls for papers, jobs, prizes, research software and new collections. [Reader](https://morarfs.github.io/brilliant-scholarship-reader/?reader) retains the original research feeds, private reading list, annotations and PDF tools. Discover bookmarks stay in this browser, separate from the Reader list.

[About Brilliant](https://morarfs.github.io/brilliant-scholarship-reader/#about) shows the latest coverage and links to the [source directory](https://morarfs.github.io/brilliant-scholarship-reader/#sources). The [24 December 2026 release](https://github.com/MorarFS/brilliant-scholarship-reader/compare/c7c6acca2747e3e48ab093ddc461a6e54f4fdbfa...c8a93708b947ed553d13a6edffcf8ecb2c8b2da4) added Discover, conference collections, daily updates and a deadline calendar to the original Reader.

[Try a research example](https://morarfs.github.io/brilliant-scholarship-reader/#example) to open a paper in Reader, explore a related conference and bookmark its call. The examples in [discoveryGuide.ts](src/discoveryGuide.ts) pair an article with a call by hand. The index supplies the event link and current details. Each example retires on its deadline date or when a required record disappears. If all examples lapse, the page links to the live categories.

Brilliant is a project by [Florin-Stefan Morar](https://github.com/MorarFS). [Development history](https://github.com/MorarFS/brilliant-scholarship-reader/graphs/contributors) credits [@MorarFS](https://github.com/MorarFS) and [@FSmorar](https://github.com/FSmorar).

## How the homepage updates

GitHub Actions runs at 06:17 UTC daily. It scans ten days of journal metadata on most days and the full two-calendar-year archive on Mondays and manual runs. It checks the feeds and conference collections each day. A push to main publishes the committed snapshot. Open pages check for a newer index every 30 minutes.

- [The public index](https://morarfs.github.io/brilliant-scholarship-reader/data/world.json) supplies the dated counts on About. Each record ID counts once, including separate entries for a conference and its call. Several abstracts can share a single volume URL. The totals describe indexed records, and active results can change as deadlines pass.
- `config/journals.csv` lists specialist journals and adjacent fields. The homepage includes the core DH titles and the additional specialist venues regardless of historical focus. Adjacent fields use the existing Reader classifier. The six new specialist outlets have no assumed quartile.
- `config/world.json` lists RSS and Atom feeds, publisher indexes, conference sources, dated events and corrections keyed by distinctive source URL fragments. The directory counts each feed publisher once. Manually selected events supplement the automatic feed and expire after their final date. Check new editions and add their URLs as programmes become available.
- `scripts/fetch_world.py` builds `public/data/world.json`. It stores public metadata and link targets. It skips duplicate notices, filters expired events and retains prior records when a source fails. When an unambiguous deadline is unavailable the item remains searchable for a limited time and stays off the calendar. Always check times, eligibility and extensions with the organisers.
- The conference index reads the [CHR 2027 programme](https://2027.computational-humanities-research.org/programme_full/), [ACL Anthology LaTeCH-CLfL](https://aclanthology.org/venues/latechclfl/) and [DH2026 Book of Abstracts](https://doi.org/10.5281/zenodo.22656106) by the ADHO conference team, distributed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Abstract records link to the shared volume and keep distinct IDs in Reader. CHR and ACL dates in Discover refer to programme indexing and Anthology ingestion. The annual ACL lookup rolls forward. ADHO and CHR need a registry entry when a new collection appears.
- `src/world.ts` ranks results using recency, proximity to events and deadlines, specialist venue coverage and method signals. The first 36 results give different categories and sources a turn. This is a discovery aid. It does not measure research quality or citation impact. Choose Newest first to bypass ranking. Language rules and feed availability limit coverage.
- The decorative map uses [Natural Earth](https://www.naturalearthdata.com/) coastline data via world-atlas. Routes are illustrative. Typography and icons ship locally.

To rebuild the index from the current Reader archive and live feeds, run `python3 scripts/fetch_world.py`. To refresh both layers, run `python3 scripts/fetch_papers.py` first. Use Python 3.12 or newer.

## Original Brilliant Reader

Brilliant is a standalone, static tracker with three deliberately separated research feeds and an audit queue:

1. **Digital & Computational Humanities** (the default): computational methods applied to history, historical sources, archives, heritage, cultural memory, historical language, and historical data in leading specialist or closely adjacent venues.
2. **AI & LLMs in History** (secondary): AI, machine-learning, LLM, NLP, and other computational-method papers found in selected history journals, only when they are substantively tied to historical research or materials.
3. **Emotions in Digital & Computational Humanities** (tertiary): emotion, affect, sentiment, feeling, and affective-computing scholarship in the specialist DH/CH venue set. History is intentionally not required in this separate feed.

**Audit mode** keeps every available article record collected from the configured ISSNs that did not pass the history rule. It reports collection totals per venue and known volume/issue labels when metadata supplies them, so borderline work is reviewable rather than silently excluded.

**Canonical literature** is a separate, versioned library of verified books and articles for *The Pulse of History*. It preserves source-level provenance, analytical annotations, must-cite and closest-precedent flags, and browser-local review states/tags without changing the rolling feeds.

Generic history and generic AI papers are excluded. Chronicle uses open scholarly metadata, preserves the evidence behind every match, and links readers to the article. The collector never scrapes publisher full text or signs into a library. The browser Reading Room processes only a direct legal OA PDF that the source allows it to fetch, or a PDF the user attaches locally.

The site is designed for GitHub Pages. A GitHub Actions workflow refreshes the two-calendar-year archive weekly, commits the generated JSON, verifies the project, and republishes the static site.

## What it does

- iterates the configured journal ISSNs directly; there is no opaque broad web search;
- uses OpenAlex as the primary metadata source and Crossref as a complement/fallback;
- scans 1 January of the previous calendar year through the current UTC date;
- admits a history-feed paper only when metadata contains **both** a computational-method signal and a relevant historical/humanities signal;
- separately identifies emotion/affect work in the specialist DH/CH venues, without treating it as historical work by default;
- retains non-matching records in Audit mode with their reason and evidence signals;
- records its feed, score, sentence-length reason, method signals, humanities signals, and `classifier: rules-v2`;
- sorts each feed newest-first and exposes clear 2026/2025 counts and filters;
- displays readable abstracts when supplied by metadata;
- opens the DOI resolver first, or falls back to the specific article landing page when a DOI is absent;
- labels DOI, Article page, Journal, and legal Open-access copy links separately;
- publishes the complete monitored-journal list, ISSNs, feed membership, Q1 edition/note, result count, journal link, and last scan time on the site.
- exposes the canonical secondary-literature library with full-text search, review-layer/period/priority/status filters, source annotations, primary-record links, and private browser-local review tags;
- lets readers save or unsave papers in a private browser-local reading list, with JSON export/import for backup and transfer.
- opens a local-first Reading Room with selectable extracted PDF text, original-PDF view, passage highlights, attached notes, paper-level notes, citation copy, and RIS export;
- allows a legally obtained PDF to be attached to an existing tracked paper and processed only in the browser, without upload or library automation.
- includes a disabled-by-default, authenticated Vertex AI summary integration: the public frontend can call only a separate protected backend, never Vertex directly.

## Run locally

Prerequisites: Node.js 22+ and Python 3.12+. The collector itself uses only Python’s standard library.

```bash
npm install
npm install --prefix backend
npm run dev
```

Run deterministic collector tests, TypeScript checks, and the production build:

```bash
npm test
npm run lint
```

Refresh public metadata manually:

```bash
python scripts/fetch_papers.py
```

Optional environment settings:

- `OPENALEX_API_KEY`: the API key for OpenAlex. Crossref is used alone if OpenAlex is unavailable.
- `CROSSREF_MAILTO`: identifies the client to Crossref’s polite pool; it is not a password.

Neither value is requested by the browser app, written to files, or committed. No library or LibKey credentials are required. Vertex summaries remain off unless their two public build variables are deliberately configured.

## The pinned monitored-journal starter list

`config/journals.csv` is the collector’s complete venue universe. Each row has `Title`, `Issn`, `SJR Best Quartile`, `Year`, `Focus`, `Feed`, `Journal URL`, a plain-language `Qualification note`, and `Inclusion Basis`. The collector accepts reviewed Q1 and Q2 rows, plus explicitly marked `user-curated specialist` venues. “Field-significant” is never silently presented as a quartile: it is visibly labeled as a user-curated specialist choice.

### Primary: Digital & Computational Humanities

| Journal | ISSN(s) | Why it is monitored |
|---|---|---|
| [Digital Scholarship in the Humanities](https://academic.oup.com/dsh) | 2055-7671; 2055-768X | Specialist digital-humanities venue |
| [Digital Humanities Quarterly](https://www.digitalhumanities.org/dhq/) | 1938-4122 | Foundational field-significant specialist venue |
| [International Journal of Digital Humanities](https://link.springer.com/journal/42803) | 2524-7832 | Field-significant specialist venue |
| [Journal of Cultural Analytics](https://culturalanalytics.org/) | 2371-4549 | User-requested specialist venue; confirmed by the [ISSN International Centre](https://portal.issn.org/resource/ISSN/2371-4549) |
| [Computational Humanities Research](https://www.cambridge.org/core/journals/computational-humanities-research) | 2977-8158 | User-requested specialist venue launched in 2025; confirmed by [Cambridge University Press](https://www.cambridge.org/core/journals/computational-humanities-research) and the [ISSN International Centre](https://portal.issn.org/resource/ISSN/2977-8158) |
| [Journal of Computer Applications in Archaeology](https://journal.caa-international.org/) | 2514-8362 | Computational archaeology |
| [Digital Applications in Archaeology and Cultural Heritage](https://www.sciencedirect.com/journal/digital-applications-in-archaeology-and-cultural-heritage) | 2212-0548 | Digital archaeology and heritage |
| [ACM Journal on Computing and Cultural Heritage](https://dl.acm.org/journal/jocch) | 1556-4673; 1556-4711 | Computing and cultural heritage |
| [Journal of Cultural Heritage](https://www.sciencedirect.com/journal/journal-of-cultural-heritage) | 1296-2074; 1778-3674 | Adjacent heritage venue, strictly content-filtered |
| [Heritage Science](https://heritagesciencejournal.springeropen.com/) | 2050-7445 | Adjacent heritage-science venue, strictly content-filtered |
| [Virtual Archaeology Review](https://polipapers.upv.es/index.php/var) | 1989-9947 | Virtual archaeology and digital heritage |
| [Manuscript Studies](https://muse.jhu.edu/journal/754) | 2380-1190; 2381-5329 | 2024 SJR Q2; digital-age manuscript studies |

### Secondary: AI & LLMs in History

The American Historical Review, Past & Present, History Workshop Journal, The Historical Journal, History and Theory, Journal of Social History, The Journal of Modern History, and The Public Historian are monitored only for dual-evidence computational work. Membership in these journals never qualifies an ordinary history paper by itself. Their ISSNs, links, notes, and current result counts are visible on the live site and pinned in `config/journals.csv`.

### Maintaining Q1 status lawfully

The practical approach is an **annual, human-reviewed SCImago export**, not automated scraping:

1. Open [SCImago Journal Rankings](https://www.scimagojr.com/journalrank.php).
2. Select the latest completed year, publication type **Journals**, and the relevant categories. Review Arts and Humanities categories plus the categories in which specialist digital-heritage/computing venues are ranked.
3. Use SCImago’s browser **Download data** control and preserve the dated original, for example `config/sjr-reviewed-2025.csv`.
4. Verify journal title, ISSN, best quartile, and category against the journal’s own site and the SCImago journal page.
5. Review `config/journals.csv`, retaining the two feed labels and a transparent qualification note. Commit both the reviewed configuration and provenance date.
6. Repeat after the annual SJR update.

SCImago describes SJR as an annually updated portal based on Scopus data and provides ranking downloads. It does not offer a stable public journal-ranking API. See the [SJR product description](https://www.scimagolab.com/products/sjr-scimago-journal-country-rank/) and [SCImago FAQ](https://www.scimagolab.com/faqs-2/).

Important limitation: “Q1” is category- and year-specific, not a timeless or universal quality label. A journal can be Q1 in one category and lower in another. Most of the included list records the **2024 SJR best quartile**. Journal of Cultural Analytics and Computational Humanities Research are separately and visibly included as user-curated specialist venues at the user’s request; Q1 is neither claimed nor required for those two rows. The on-site monitored-journals section makes both inclusion paths auditable.

Suggested attribution:

> SCImago, (n.d.). SJR — SCImago Journal & Country Rank [Portal]. Retrieved [date], from https://www.scimagojr.com

## Collection window and source behavior

Each run queries from January 1 of the previous calendar year through the run date. On 10 August 2026 the window is **2025-01-01 through 2026-08-10**; in 2027 it advances to 2026–2027. Existing records inside the window are merged so temporarily missing API fields are retained. DOI is the preferred deduplication key, with stable source identifiers or normalized title/date fallbacks.

OpenAlex is queried by the configured ISSNs and date range. Crossref is then queried journal-by-journal over the same range, filling missing DOI, author, abstract, and landing-page fields. Re-querying the full window weekly helps recover delayed or corrected deposits while keeping the logic date-based and deterministic.

## Rules v2: strict dual evidence

The classifier searches title, available abstract, and OpenAlex/Crossref topics in two independent dimensions.

**Computational-method evidence** includes digital/computational humanities; AI, ML, neural networks, LLMs, and transformers; NLP, text mining, topic modeling, stylometry, named entities, corpus analysis, and distant reading; OCR/HTR; computer vision, photogrammetry, LiDAR, GIS, spatial/network analysis; and knowledge graphs, linked data, digital archives, or research databases.

**Historical/humanities evidence** includes historical research and sources; archives, manuscripts, palaeography, epigraphy, and primary sources; cultural heritage, museums, collections, memory, and material culture; archaeology and historical periods; and historical linguistics, philology, or diachronic language evidence.

A record must have at least one match in each dimension and must not look like an editorial, review, correction, or front-matter item. Venue membership adds a modest score but cannot pass the gate. Thus:

- “Trade and diplomacy in nineteenth-century Europe” is excluded without a computational method.
- “A faster LLM benchmark for code” is excluded without historical/humanities evidence.
- “Large language models for entity extraction from medieval manuscripts” qualifies.

The generated record preserves `methodSignals`, `humanitiesSignals`, `qualifies`, `reason`, and `score`. Tune rules and weights in `scripts/fetch_papers.py`; tune the numeric floor with `--min-score`. Any future LLM classifier should be optional, second-stage, and preserve these rule results for comparison.

## Article, DOI, OA, and library access

The primary **Open article** action follows this chain:

1. `https://doi.org/<doi>` when a DOI exists;
2. otherwise, the specific publisher/journal landing-page URL supplied by OpenAlex or Crossref;
3. otherwise, a clear “No article link in open metadata” message.

The DOI resolver should hand off normally to institutional browser tools such as LibKey. Chronicle does not integrate with LibKey, automate authenticated access, download articles, or bypass controls. A legal OA location is shown separately as **Open-access copy** when metadata provides one.

## Reading Room, annotations, and saved-paper portability

Every paper card has a Reading Room action. When OpenAlex supplies a direct legal OA PDF URL, **Read & annotate** asks the source for that PDF from the browser. If the source permits cross-origin access and returns a valid PDF, Chronicle extracts selectable text locally, preserves page boundaries, offers the original PDF in a second tab, and lets the user capture selected passages. A highlight may have an attached note; paper-level notes need no selection. Every annotation records the stable paper identity, readable citation, page when available, timestamp, and source indicator (`open-access PDF`, `user-uploaded PDF`, or `citation only`).

When a source blocks browser fetching through CORS, returns a landing page instead of a PDF, or supplies no PDF URL, Chronicle switches honestly to citation-and-notes mode. It links to the legal OA/source location and explains that the document must be read there. It does not proxy the source, bypass controls, scrape publisher pages, or attempt authenticated access.

### Uploading a legally obtained PDF

The Reading Room’s **Upload PDF** control is scoped to the currently selected tracked paper. A PDF obtained manually through a library, proxy, repository, or publisher can be attached to that paper’s stable citation. The file is parsed in the browser and is never sent to Chronicle, GitHub Pages, OpenAlex, Crossref, or another server.

Chronicle attempts to retain the file in that browser’s IndexedDB storage so it can reopen with the same paper. Browser quota, private-browsing rules, clearing site data, or a device/browser change can remove it; in those cases the user must reattach the file. **Forget local PDF** removes the retained local copy. Uploaded PDF bytes are deliberately excluded from JSON export.

### Privacy, persistence, and export

Every annotation automatically saves its paper. The **Saved papers** view keeps abstracts and DOI/article/journal/OA links, shows annotation counts, and supports the existing filters. Papers are stored in local storage; attached PDF files use IndexedDB. There is no Chronicle account, cloud sync, or server-side research profile.

**Export JSON** produces a versioned backup containing saved paper snapshots, citations, highlights, notes, page references, timestamps, and annotation source indicators. **Import JSON** merges those records on another browser or device. The JSON never contains PDF bytes; legally obtained PDFs must be reattached on the destination. Imported external URLs are restricted to HTTP/HTTPS.

The Reading Room can copy a readable author-date citation and download an RIS journal record for citation managers. Citation formatting is intentionally lightweight and should be checked against the user’s required style. Treat exported JSON as personal research data and store it accordingly.

## GitHub Pages and daily refresh

1. Push the project to a GitHub repository’s `main` branch.
2. In **Settings → Pages**, choose **GitHub Actions**.
3. In **Settings → Actions → General**, allow workflows **Read and write permissions** so the refresh job can commit generated JSON. Adjust branch protection if needed.
4. Run **Refresh papers and publish Pages** once from Actions, or wait for its daily schedule.

The workflow uses GitHub’s built-in `GITHUB_TOKEN`; no personal access token is stored in the repository. Optional OpenAlex/Crossref settings belong in GitHub repository secrets/variables, not source files.

The repository may be private on a GitHub plan that supports Pages from private repositories, but the deployed Pages site and every compiled frontend asset remain public. Repository privacy is never a place to hide frontend credentials.

## Metadata, licensing, and limitations

- [OpenAlex](https://developers.openalex.org/) supplies open work, author, source, topic, location, OA, and reconstructed abstract metadata. Abstract coverage is incomplete.
- [Crossref REST API](https://www.crossref.org/documentation/retrieve-metadata/rest-api/) supplies publisher-deposited bibliographic metadata. Most metadata is reusable, but deposited abstracts may carry publisher/author copyright.
- The collector stores metadata returned by these APIs; it does not fetch article HTML or PDFs. The optional browser Reading Room fetches only metadata-identified OA PDF URLs after a user opens it, with no credentials, and holds the resulting bytes locally.
- OA metadata can point to a landing page, a moved file, or a server that rejects CORS. In-app reading is therefore best-effort. The source-site link and citation/notes panel remain available when embedding fails.
- PDF text extraction can lose columns, footnotes, formulae, images, or reading order. The original-PDF tab is the authoritative visual copy; annotations are research aids rather than changes to the source file.
- Local browser storage is not a preservation service. Quota, private mode, site-data clearing, and device changes can remove notes or attached files unless the JSON research record is exported and PDFs are retained separately.
- Dates, author lists, journal assignments, abstracts, links, OA status, and topics can be incomplete or delayed. Rule matches are triage signals, not scholarly or quality judgments.
- Strict rules reduce noise but can miss relevant papers whose titles/abstracts do not name both dimensions. The visible journal list and preserved reasons make that tradeoff inspectable.

## Secure Vertex AI summaries scaffold

`backend/` contains an isolated Cloud Run API scaffold; the collector and rules-v2 classifier remain deterministic and do not call an LLM. The summary UI is compiled out of normal use unless both `VITE_SUMMARY_API_URL` and `VITE_GOOGLE_CLIENT_ID` are supplied as public build variables.

When enabled, the browser obtains a Google ID token through Google Identity Services and keeps it only in page memory. The backend verifies the token audience, verified email, explicit email allowlist, origin, request limit, and bounded metadata contract **before** calling Vertex AI. Only the paper title, authors, date, journal, DOI, and open abstract are sent. PDFs, annotations, highlights, library data, and saved-list contents are excluded. Summaries are visibly labeled as abstract-based and are not saved automatically.

Vertex access uses a dedicated Cloud Run service account with `roles/aiplatform.user` and Application Default Credentials. No service-account key, OAuth client secret, access token, or Vertex credential belongs in the frontend, repository, GitHub Actions, browser storage, or JSON export. The API refuses key-file configuration.

Backend deployment is deliberately separate from Pages publishing. It requires a confirmed billed project; deployer authorization; Cloud Run region and Vertex model/location choices; enabled Vertex AI/Cloud Run/Cloud Build/Artifact Registry APIs; an OAuth web client with `https://morarfs.github.io` as an authorized JavaScript origin; an explicit allowed-user email list; and selected quota/budget controls. Google OAuth web-client creation is completed in Google Auth Platform's Console; only the public client ID and Cloud Run endpoint go into GitHub repository variables. See [`backend/README.md`](backend/README.md) for commands, IAM boundaries, configuration, and verification.

## Project map

- `config/journals.csv` — complete two-feed venue configuration with Q1 and user-curated inclusion bases
- `scripts/fetch_papers.py` — OpenAlex/Crossref collector and rules-v2 classifier
- `public/data/` — generated two-year data, journal manifest, and scan state
- `src/` — static tracker, PDF Reading Room, browser-local annotations/files, citation utilities, reading list, and monitored-journals audit section
- `src/AiSummary.tsx` and `src/summaryApi.ts` — memory-only Google sign-in and metadata-only protected summary client
- `backend/` — separately deployable, authenticated Cloud Run/Vertex AI summary API scaffold and security tests
- `src/readingRoom.test.ts` — deterministic citation, stable-identity, annotation-import, and merge tests
- `tests/test_collector.py` — deterministic rules, feed, date, link, and CSV tests
- `.github/workflows/weekly-refresh-and-pages.yml` — daily refresh, verification, commit, and Pages deployment

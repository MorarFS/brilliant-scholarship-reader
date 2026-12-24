"""Build Brilliant's public discovery index from the reader, feeds and proceedings."""
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from hashlib import sha256
from pathlib import Path
import html
import json
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

if __package__:
    from .fetch_papers import read_journals
else:
    from fetch_papers import read_journals

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "public/data"
CONFIG = json.loads((ROOT / "config/world.json").read_text())
TODAY = datetime.now(timezone.utc).date()
CORE = {
    "Digital Scholarship in the Humanities", "Digital Humanities Quarterly",
    "Journal of Cultural Analytics", "International Journal of Digital Humanities",
    "Computational Humanities Research",
}


def download(url):
    request = urllib.request.Request(url, headers={
        "User-Agent": "Brilliant/1.0 (+https://github.com/MorarFS/brilliant-scholarship-reader)"
    })
    with urllib.request.urlopen(request, timeout=40) as response:
        data = response.read(24_000_001)
    if len(data) > 24_000_000 or b"<!ENTITY" in data:
        raise ValueError("Oversized or unsupported document")
    return data


def clean(value):
    return " ".join(html.unescape(re.sub("<[^>]*>", " ", value or "")).split())


def text(node):
    return " ".join("".join(node.itertext()).split()) if node is not None else ""


def web(value):
    try:
        url = urllib.parse.urlsplit(value or "")
        return bool(url.hostname) and url.scheme in ("https", "http")
    except ValueError:
        return False


def key(value):
    return sha256(value.encode()).hexdigest()[:20]


def day(value):
    try:
        return date.fromisoformat(value[:10])
    except ValueError:
        return parsedate_to_datetime(value).date()


MONTH = (r"(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|"
         r"Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)")
DAY = r"\d{1,2}(?:st|nd|rd|th)?"
DATE = rf"(?:{DAY} {MONTH},? 20\d\d|{MONTH} {DAY},? 20\d\d|20\d\d-\d\d-\d\d)"
DEADLINE = re.compile(
    r"(?:\bdeadline(?: for (?:submissions?|applications?|abstracts?))?|"
    r"\bdue|\bsubmit(?:ted)?|\bapply|\bnominations?|\bopen until)"
    r"(?:\s+(?:extended|is|are|to|on|by|until|before|the))*\s*[:\-–]?\s*(" + DATE + r")\b", re.I)


def parse_date(value):
    value = re.sub(r"(?<=\d)(?:st|nd|rd|th)\b", "", value, flags=re.I).replace(",", "")
    for fmt in ("%Y-%m-%d", "%d %B %Y", "%d %b %Y", "%B %d %Y", "%b %d %Y"):
        try:
            return datetime.strptime(value, fmt).date()
        except ValueError:
            pass
    return None


def deadline(body):
    found = {parse_date(match) for match in DEADLINE.findall(body)}
    return found.pop() if len(found) == 1 else None


def event_dates(body):
    # Require an explicit event cue. Submission dates must never become event dates.
    match = re.search(r"(?:conference dates?|will (?:be held|take place)|scheduled)"
                      r"(?: (?:from|on))?[: ]+(\d{1,2})\s*[–-]\s*(\d{1,2}) (" + MONTH + r" 20\d\d)", body, re.I)
    if match:
        a, b, suffix = match.groups()
        return parse_date(a + " " + suffix), parse_date(b + " " + suffix)
    match = re.search(r"(?:conference dates?|will (?:be held|take place)|scheduled)"
                      r"(?: (?:from|on))?[: ]+(" + MONTH + r") (\d{1,2})\s*[–-]\s*(\d{1,2}),? (20\d\d)", body, re.I)
    if match:
        month, a, b, year = match.groups()
        return parse_date(f"{a} {month} {year}"), parse_date(f"{b} {month} {year}")
    return None, None


def classify(title, source):
    t = title.casefold()
    if re.search(r"\[closed\]|call for (hosts?|reviewers?|evaluators?)|committee|elections?|"
                 r"conference report|conference 2026 and open forum|^re:|call for editors", t):
        return None
    if re.search(r"\b(?:awards?|prix|prizes?|premio|bursar(?:y|ies)|small grants|forschungspreis|competition)\b|獎", t):
        return "prize"
    if re.search(r"\b(?:jobs?|post[\s-]?doc\w*|open position|faculty position|fellowships?|professors?|"
                 r"research fellows?|tenure.track|stellen\w*|ausschreibung|vacancy|offre d.emploi|editor in chief)\b", t):
        return "job"
    if re.search(r"\bcfp\b|call for (?:\w+ ){0,2}(?:papers?|abstracts?|submissions?|contributions?|proposals?|posters?)|"
                 r"appel à (?:communications|contributions)|convocatoria|chamada para|征稿|徵稿|論文募集", t):
        return "call"
    if re.search(r"\b(?:conference|convegno|congreso|symposium|colloque|tagung|annual meeting)\b|研討會|学会大会", t):
        return "conference"
    if source in ("Zotero", "Programming Historian") or re.search(
        r"^(?:project|tool|resource|weekly highlight|editors’ choice|dataset):|"
        r"\b(?:launches|launched|release[ds]?|new (?:tool|collection|archive|database|dataset|edition)|"
        r"book of abstracts|digital edition|open data|digital archive|research software)\b|出刊", t):
        return "development"
    return None


def live(row, today):
    if row.get("end") or row.get("start"):
        return day(row.get("end") or row["start"]) >= today
    if row.get("deadline"):
        return day(row["deadline"]) >= today
    age = (today - day(row["date"])).days
    lifetime = {"job": 30, "call": 40, "conference": 30, "prize": 75, "development": 100}
    return 0 <= age <= lifetime.get(row["kind"], 730)


def notices(data, source, origin, today):
    root = ET.fromstring(data)
    items = root.findall(".//item") + root.findall(".//{*}entry")
    if not items:
        raise ValueError("No RSS/Atom items")
    for entry in items:
        link = entry.find("{*}link")
        if link is None:
            continue
        url = (link.get("href") or link.text or "").strip()
        if not web(url):
            continue
        try:
            when = day(entry.findtext("pubDate") or entry.findtext("{*}published") or entry.findtext("{*}updated") or "")
        except (ValueError, TypeError):
            continue
        if not 0 <= (today - when).days <= 365:
            continue
        title = clean(entry.findtext("{*}title"))
        title = re.sub(r"^\[(?:eadh-topics|dh[a-z]*asa)\]\s*", "", title, flags=re.I)
        patch = next((v for k, v in CONFIG["annotations"].items() if k in url), {})
        kind = patch.get("kind") or classify(title, source)
        if patch.get("skip") or not kind or not title:
            continue
        raw = entry.findtext("{*}encoded") or entry.findtext("description") or entry.findtext("{*}content") or ""
        body = clean(raw)
        row = dict(id=key(url), kind=kind, title=re.sub(r"^(?:\[CfP\]|CfP:|Job announcement:|Call for papers:|Open position:)\s*", "", title, flags=re.I),
                   date=str(when), source=source, url=url, origin=origin)
        if source == "Digital Humanities Now":
            direct = re.search(r'href="([^"]+)"[^>]*>\s*See full post', raw)
            if direct and web(direct[1]):
                row["direct"] = html.unescape(direct[1])
        if kind in ("call", "job", "prize"):
            due = deadline(title + " " + body)
            if due:
                row["deadline"] = str(due)
        row.update(patch)
        if kind in ("call", "conference") and not row.get("event"):
            start, end = event_dates(body)
            if start and end and start <= end and not any(url == event[5] for event in CONFIG["events"]):
                yield {**row, "id": key("event:" + url), "kind": "conference", "start": str(start),
                       "end": str(end), "deadline": None}
                if kind == "conference":
                    continue
                row["event"] = str(start)
                row["conferenceId"] = key("event:" + url)
        yield row


def parse_chr(data, venue, today):
    entries = re.findall(r'<p class="paper-entry">(.*?)</p>', data.decode("utf-8"), re.S)
    for entry in entries:
        match = re.search(r'href="(https://(?:doi.org|anthology.ach.org)/[^"]+)"[^>]*>(.*?)</a>.*?paper-type">\((short|long)\).*?paper-authors">(.*?)</span>', entry, re.S)
        if match:
            url, title, length, authors = match.groups()
            if url == "https://anthology.ach.org/volumes/vol0007/" and "From Book to Moral" in title:
                url += "from-book-to-moral-evaluating-the-stability-of-llm/"
            yield dict(id=key(url), kind="paper", source=venue["source"], url=url,
                       title=clean(title), authors=clean(authors), date=str(today),
                       format=length.title() + " paper", presented=venue["start"])


def parse_tei(data, venue, record):
    # A bibliographic index only. Never export author emails or the XML body.
    doc = ET.fromstring(data)
    for item in doc.findall(".//{*}TEI"):
        section = item.find("./{*}teiHeader/{*}fileDesc/{*}titleStmt")
        if section is None:
            continue
        title = text(section.find("{*}title"))
        category = text(item.find(".//{*}keywords[@n='subcategory']/{*}term"))
        if not title or category.casefold() not in ("long paper", "short paper"):
            continue
        authors = []
        for author in section.findall("{*}author/{*}persName"):
            name = " ".join(text(author.find("{*}" + tag)) for tag in ("forename", "surname")).strip()
            authors.append(name or text(author))
        yield dict(id=key(venue["source"] + title), kind="paper", source=venue["source"],
                   title=title, authors=", ".join(filter(None, authors)),
                   date=record["metadata"]["publication_date"], url=record["doi_url"],
                   format=category.capitalize() + " abstract", note="Find this title in the ADHO Book of Abstracts. Metadata from the DH2026 compilation (CC BY 4.0).")


def parse_acl(data, venue):
    doc = ET.fromstring(data)
    for volume in doc.findall("volume"):
        for paper in volume.findall("paper"):
            aid = f"{doc.get('id')}-{volume.get('id')}.{paper.get('id')}"
            authors = [" ".join(text(author.find(tag)) for tag in ("first", "last")).strip()
                       for author in paper.findall("author")]
            yield dict(id=key(aid), kind="paper", source=venue["source"],
                       date=volume.attrib["ingest-date"], title=text(paper.find("title")),
                       authors=", ".join(authors), format="Proceedings paper",
                       url=f"https://aclanthology.org/{aid}/", direct=f"https://aclanthology.org/{aid}.pdf")


def publisher_items(data, name):
    if name == "Journal of Open Humanities Data":
        for block in re.findall(r"<article>(.*?)</article>", data.decode(), re.S):
            article = re.search(r'href="/en/articles/(10\.5334/[^"]+)">([^<]+)</a>', block)
            when = re.search(r'<time dateTime="([0-9-]{10})', block)
            authors = re.search(r'<address[^>]*>([^<]+)', block)
            if article and when:
                yield clean(article[2]), "https://doi.org/" + article[1], when[1], clean(authors[1]) if authors else ""
    elif name == "DHNB Publications":
        page = data.decode()
        published = re.search(r'Published:\s*(?:</?\w+[^>]*>\s*)*(\d{4}-\d{2}-\d{2})', page)
        for block in re.findall(r'<h4 class="title">(.*?)</div>', page, re.S):
            article = re.search(r'<a id="article-\d+" href="([^"]+)">(.*?)</a>', block, re.S)
            authors = re.search(r'<div class="authors">(.*)', block, re.S)
            if article and published:
                yield clean(article[2]), article[1], published[1], clean(authors[1]) if authors else ""
    else:
        root = ET.fromstring(data)
        for entry in root.findall(".//item") + root.findall(".//{*}entry"):
            link = entry.find("{*}link")
            if link is None:
                continue
            url = link.get("href") or link.text
            when = entry.findtext("pubDate") or entry.findtext("{*}published") or entry.findtext("{*}updated")
            authors = ", ".join(text(node) for node in entry.findall("{*}author/{*}name"))
            if when and web(url):
                yield clean(entry.findtext("{*}title")), url, str(day(when)), authors


def collect(venue):
    name, url = venue["source"], venue["url"]
    parser = venue.get("parser")
    if parser == "journal":
        for title, link, when, authors in publisher_items(download(url), name):
            if title and web(link) and when <= str(TODAY):
                yield dict(id=key(link.lower()), kind="article", title=title, source=name, date=when,
                           authors=authors, core=True, url=link)
    elif parser == "acl":
        for year in range(TODAY.year - 1, TODAY.year + 1):
            try:
                data = download(f"https://raw.githubusercontent.com/acl-org/acl-anthology/master/data/xml/{year}.latechclfl.xml")
            except urllib.error.HTTPError as exc:
                if year == TODAY.year and exc.code == 404:
                    continue
                raise
            yield from parse_acl(data, venue)
    elif parser == "tei":
        record = json.loads(download(f"https://zenodo.org/api/records/{venue['record']}/versions/latest"))
        filename = next(f["key"] for f in record["files"] if f["key"].endswith(".xml"))
        path = urllib.parse.quote(filename, safe="")
        data = download(f"https://zenodo.org/records/{int(record['id'])}/files/{path}?download=1")
        yield from parse_tei(data, venue, record)
    elif parser == "chr":
        yield from parse_chr(download(url), venue, TODAY)
    else:
        yield from notices(download(url), name, url, TODAY)


def scan(venue):
    try:
        rows = list(collect(venue))
        if venue.get("parser") and not rows:
            raise ValueError("No proceedings records")
        return rows
    except (OSError, ValueError, ET.ParseError, KeyError, TypeError, StopIteration, RuntimeError) as error:
        print(f"::warning::{venue['source']} unavailable ({error}). Using prior records.", file=sys.stderr)
        return None


def scholarship(archive):
    journals = {item["title"]: item for item in archive["journals"]}
    for p in archive["papers"] + archive["auditPapers"]:
        journal = journals[p["journal"]]
        full = p["journal"] in CORE or journal["inclusionBasis"] == "specialist"
        if not full and not p["relevance"]["qualifies"]:
            continue
        title = clean(p["title"])
        url = p.get("doiUrl") or p.get("articleUrl")
        if not web(url) or not title or p["publicationDate"] > str(TODAY):
            continue
        if re.match(r"^(?:editorial board|front matter|back matter|contents|untitled work|cover image|corrigendum|correction(?: to)?:|erratum)", title, re.I):
            continue
        yield dict(id=key(url.lower()), kind="article", title=title, authors=", ".join(p["authors"]),
                   date=p["publicationDate"], source=p["journal"], url=url, paperId=p["id"],
                   core=full, signals=p["relevance"]["methodSignals"][:3])


def main():
    out = DATA / "world.json"
    old = json.loads(out.read_text()) if out.exists() else {"items": [], "venues": []}
    previous = {row["id"]: row for row in old["items"] if not row.get("paperId")}
    indexed = {row["id"]: row["date"] for row in old["items"]}
    archive = json.loads((DATA / "papers.json").read_text())
    venues = [dict(source=name, region=region, url=url) for name, region, url in CONFIG["feeds"]] + CONFIG["proceedings"] + CONFIG["publishers"]
    known = {v["url"]: v.get("success") for v in old["venues"]}
    for journal in old.get("journals", []):
        if journal.get("publisherChecked"):
            known[journal["title"]] = journal["publisherChecked"]
    current = {}
    with ThreadPoolExecutor(max_workers=5) as pool:
        for venue, rows in zip(venues, pool.map(scan, venues)):
            url = venue["url"]
            venue["success"] = str(TODAY) if rows is not None else known.get(url) or known.get(venue["source"])
            venue["error"] = rows is None
            if rows is None:
                continue
            if venue.get("parser") in ("chr", "tei", "acl"):
                previous = {k: v for k, v in previous.items() if v.get("origin") != url}
            for row in rows:
                row["origin"] = url
                if venue.get("parser") == "chr":
                    row["date"] = indexed.get(row["id"], str(TODAY))
                current[row["id"]] = row
    if all(v["error"] for v in venues):
        raise RuntimeError("All sources unavailable. Retaining prior index.")
    current.update({row["id"]:row for row in calendar_entries()})
    configured = {v["url"] for v in venues}
    combined = {k: r for k, r in previous.items() if r.get("origin") in configured}
    combined.update(current)
    entries = consolidate(combined, archive, venues)
    payload = dict(updated=str(TODAY), papersUpdated=archive["generatedAt"][:10],
                   venues=[v for v in venues if v.get("parser") != "journal"],
                   items=sorted(entries.values(), key=lambda item: item["id"]))
    payload["journals"] = [dict(title=j.title, url=j.journal_url, issns=j.issns,
                                focus=j.focus, quartile=j.quartile, year=j.year,
                                full=j.title in CORE or j.inclusion_basis == "specialist")
                           for j in read_journals(ROOT / "config/journals.csv")]
    for journal in payload["journals"]:
        check = next((v for v in venues if v["source"] == journal["title"]), None)
        if check:
            journal["publisherChecked"] = check.get("success")
            journal["publisherError"] = check["error"]
    write_index(out, payload)
    print(f"Indexed {len(entries)} entries. {sum(v['error'] for v in venues)} sources unavailable.")


def calendar_entries():
    for title, source, place, start, end, url, *extra in CONFIG["events"]:
        row = dict(id=key("event:" + url), kind="conference", title=title, source=source,
                   date=start, place=place, start=start, end=end, url=url, curated=True)
        if extra:
            row["direct"] = extra[0]
        if note := CONFIG.get("eventNotes", {}).get(url):
            row["note"] = note
        yield row
        if call := CONFIG.get("eventCalls", {}).get(url):
            yield dict(id=key("call:" + url), kind="call", title=title, source=source,
                       date=call["indexed"], indexed=True, place=place, deadline=call["deadline"],
                       event=start, conferenceId=row["id"], url=url, note=call["note"])


def consolidate(combined, archive, venues):
    unique = {}
    for r in sorted(combined.values(), key=lambda item: item["date"]):
        if not live(r, TODAY) or not web(r["url"]):
            continue
        title = r["title"].casefold()
        if r["kind"] == "conference":
            title = re.sub(r"^(?:call for (?:papers|proposals)|cfp)\W+", "", title)
        signature = re.sub(r"\W", "", title)
        edition = r["date"][:7] if r["kind"] == "development" else r.get("start", "")
        unique[(r["kind"], signature, edition)] = r
    for row in scholarship(archive):
        signature = re.sub(r"\W", "", row["title"].casefold())
        unique[("article", signature, "")] = row
    entries = {r["id"]: r for r in unique.values()}
    by_start = {}
    for row in entries.values():
        if row.get("start"):
            by_start.setdefault(row["start"], []).append(row)
    for row in entries.values():
        candidates = by_start.get(row.get("event"), [])
        if len(candidates) == 1:
            row["conferenceId"] = candidates[0]["id"]
        elif candidates:
            match = next((e for e in candidates if e["url"] in (row.get("direct"), row["url"])), None)
            if match:
                row["conferenceId"] = match["id"]
        if row.get("direct") and not web(row["direct"]):
            del row["direct"]
    failed = {v["url"] for v in venues if v["error"]}
    for row in entries.values():
        if row.get("origin") in failed:
            row["cached"] = True
        else:
            row.pop("cached", None)
    if not any(r.get("paperId") for r in entries.values()):
        raise RuntimeError("No journal records. Retaining prior index.")
    return entries


def write_index(out, payload):
    tmp = out.with_suffix(".tmp")
    tmp.write_text(json.dumps(payload, ensure_ascii=False, indent=1) + "\n")
    tmp.replace(out)



if __name__ == "__main__":
    main()

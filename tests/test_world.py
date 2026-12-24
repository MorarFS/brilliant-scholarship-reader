import datetime as dt
import json
from pathlib import Path
from unittest import TestCase
from scripts import fetch_world as world


class WorldIndexTests(TestCase):
    def test_deadlines_require_cues_and_explicit_years(self):
        self.assertEqual(world.deadline("Application deadline: 25th January 2027, 23:59 CET"), dt.date(2027, 1, 25))
        self.assertEqual(world.deadline("Apply by January 4, 2027"), dt.date(2027, 1, 4))
        self.assertIsNone(world.deadline("Conference dates: April 6, 2027"))
        self.assertIsNone(world.deadline("Deadline January 1"))
        self.assertIsNone(world.deadline("Apply by 29 February 2027"))
        self.assertIsNone(world.deadline("Deadline: 1 May 2027. Deadline: 3 July 2027"))

    def test_distinguishes_call_and_conference(self):
        data = b"""<rss><channel><item><title>CFP: DH conference</title>
        <link>https://example.org/conference</link><pubDate>Tue, 15 Dec 2026 00:00:00 +0000</pubDate>
        <description>Deadline: 3 January 2027. Conference dates: March 2-5, 2027</description>
        </item></channel></rss>"""
        today = dt.date(2026, 12, 26)
        rows = list(world.notices(data, "DH", "rss", today))
        self.assertEqual(len(rows), 2)
        event, call = rows
        self.assertEqual(event["start"], "2027-03-02")
        self.assertIsNone(event["deadline"])
        self.assertEqual(call["deadline"], "2027-01-03")
        self.assertTrue(world.live(call, dt.date(2027,1,3)))
        self.assertFalse(world.live(call, dt.date(2027,1,4)))
        self.assertTrue(world.live(event, dt.date(2027,3,5)))
        self.assertFalse(world.live(event, dt.date(2027,3,6)))

    def test_rejects_invalid_links_and_filters_committee_roles(self):
        self.assertFalse(world.web("javascript:alert(1)"))
        self.assertFalse(world.web("//example.org"))
        self.assertIsNone(world.classify("Awards committee election", "DH"))
        self.assertEqual(world.classify("CFP: DH Awards", "DH"), "prize")
        self.assertEqual(world.classify("Call for papers for conference", "DH"), "call")
        self.assertEqual(world.classify("Job: digital humanities scholar", "DH"), "job")
        self.assertEqual(world.classify("Project: an archive", "DH"), "development")

    def test_atom_with_publisher_author(self):
        data = b"""<feed xmlns="http://www.w3.org/2005/Atom">
        <entry><title>Study</title><author><name>A Scholar</name></author>
        <updated>2026-11-30T12:00:00Z</updated><link href="https://example.org/study"/>
        </entry></feed>"""
        row, = world.publisher_items(data, "Example")
        self.assertEqual(row, ("Study", "https://example.org/study", "2026-11-30", "A Scholar"))

    def test_tei_indexes_authors_without_private_details(self):
        data = b"""<TEI xmlns="http://www.tei-c.org/ns/1.0"><TEI><teiHeader><fileDesc><titleStmt>
        <title>Maps in <hi>Motion</hi></title><author><persName><surname>Lee</surname>
        <forename>A</forename></persName><email>private@example.org</email></author>
        </titleStmt></fileDesc><keywords n="subcategory"><term>Short Paper</term></keywords>
        </teiHeader></TEI></TEI>"""
        record = {"metadata":{"publication_date":"2026-06-05"}, "doi_url":"https://doi.org/example"}
        row, = world.parse_tei(data, {"source":"DH"}, record)
        self.assertEqual(row["format"], "Short paper abstract")
        self.assertEqual(row["authors"], "A Lee")
        self.assertEqual(row["title"], "Maps in Motion")
        self.assertNotIn("private", str(row))

    def test_calendar_entries_match_calls_and_do_not_extend_past_event(self):
        rows = {r["id"]: r for r in world.calendar_entries()}
        for row in rows.values():
            if row["kind"] == "call":
                event = rows[row["conferenceId"]]
                self.assertEqual(event["start"], row["event"])
                self.assertLess(row["deadline"], event["start"])
                self.assertLessEqual(row["date"], row["deadline"])

    def test_shipped_snapshot_has_unique_entries_and_links(self):
        snapshot = json.loads((Path("public/data") / "world.json").read_text())
        entries = snapshot["items"]
        self.assertEqual(len(entries),len({r["id"] for r in entries}))
        self.assertTrue({"article","paper"}.issubset({x["kind"] for x in entries}))
        for r in entries:
            self.assertTrue(world.web(r["url"]))
            self.assertTrue(r["title"])
            if "direct" in r:
                self.assertTrue(world.web(r["direct"]))
            for field in ("date", "deadline", "start", "end"):
                if r.get(field):
                    dt.date.fromisoformat(r[field])

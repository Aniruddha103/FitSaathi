"""Offline test doubles for paid services."""
import base64
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch, Mock

from fastapi.testclient import TestClient

import main


class Planner(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.enterContext(patch.object(main.breaks, "DB", Path(folder.name) / "budget.db"))
        self.enterContext(patch.dict(os.environ, FITSAATHI_PLANNER_LIMIT="3"))
        self.enterContext(patch.object(main, "refresh_key"))
        self.service = self.enterContext(patch.object(main, "client", Mock()))
        main.recent.clear()
        self.api = TestClient(main.app, headers={"X-FitSaathi": "1"})

    def test_review_only(self):
        result = self.api.get("/api/voice-break?start=09:00&end=09:07&minutes=5").json()
        self.assertEqual(result["review"], "#break/desk/3")
        self.assertEqual(result["start"], "09:02")
        self.assertFalse(self.api.get("/api/voice-break?start=09:00&end=09:04").json()["fits"])
        self.assertEqual(self.api.get("/api/voice-break?start=25:00&end=09:00").status_code, 422)

    def test_dictation_and_cap(self):
        speech = self.service.dictate.transcribe
        speech.return_value.text = "From 10 to 11."
        for n in range(4):
            r = self.api.post("/api/dictate", json={"audio": "YWJj", "mime": "audio/webm"})
            self.assertEqual(r.status_code, 200 if n < 3 else 429)
        self.assertEqual(speech.call_count, 3)
        self.assertEqual(self.api.post("/api/narrate", json={"text": "Hello"}).status_code, 429)
        self.service.text_to_speech.convert.assert_not_called()

    def test_normalizer_rejects_invented_formats_and_reversed_periods(self):
        complete = self.service.chat.completions_v2
        for answer, code in [('not json', 422), ('[["19:00","10:00"]]', 422), ('[["09:00","10:00"]]', 200)]:
            complete.return_value.choices = [Mock(message=Mock(content=answer))]
            r = self.api.post("/api/timetable", json={"text": "Class 9 to 10 am"})
            self.assertEqual(r.status_code, code)
        self.assertEqual(r.json()["text"], "09:00-10:00")
        self.assertEqual(complete.call_args.kwargs["model"], "gemma4")

    def test_one_page_scan(self):
        doc = self.service.doc_ai
        doc.parse.return_value.job_id = "demo"
        doc.get_status.return_value.status = "completed"
        doc.get_results.return_value.documents = [Mock(pages=[Mock(blocks=[Mock(text="10:00-11:00")])])]
        with patch.object(main.breaks.time, "sleep"):
            r = self.api.post("/api/scan", json={"image": base64.b64encode(b'\xff\xd8\xfftest\xff\xd9').decode()})
        self.assertEqual(r.json(), {"text": "10:00-11:00"})
        doc.parse.assert_called_once()

    def test_no_paid_call_when_disabled(self):
        with patch.dict(os.environ, FITSAATHI_PLANNER_LIMIT="0"):
            self.assertEqual(self.api.post("/api/timetable", json={"text": "demo"}).status_code, 429)
        self.service.chat.completions_v2.assert_not_called()

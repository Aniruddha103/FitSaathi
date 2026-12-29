"""Offline API contract tests. Never call a live account."""
import base64
import tempfile
from pathlib import Path
import unittest
from unittest.mock import Mock, patch

from fastapi.testclient import TestClient

import main


class TestSarvam(unittest.TestCase):
    def setUp(self):
        self.cloud = Mock()
        self.patch = patch.object(main, "client", self.cloud)
        self.patch.start()
        self.addCleanup(self.patch.stop)
        main.recent.clear()
        self.api = TestClient(main.app, headers={"X-FitSaathi": "1"})
        self.prompt = dict(text="फक्त पाच मिनिटे", minutes=10, mode="quiet", gentle=False)

    def answer(self, text):
        self.cloud.chat.completions_v2.return_value.choices = [Mock(message=Mock(content=text))]

    def test_intent(self):
        self.answer('{"minutes":5,"mode":"quiet","gentle":false,"pause":false}')
        response = self.api.post("/api/intent", json=self.prompt)
        self.assertEqual(response.json()["minutes"], 5)
        self.assertIn("पाच", self.cloud.chat.completions_v2.call_args.kwargs["messages"][1]["content"])

    def test_prevent_unbounded_model_plans(self):
        for reply in ['{"minutes":90,"mode":"quiet","gentle":true,"pause":false}', 'bad json',
                      '{"minutes":5,"mode":"other","gentle":true,"pause":false}']:
            self.answer(reply)
            self.assertEqual(self.api.post("/api/intent", json=self.prompt).status_code, 502)

    def test_coach(self):
        self.answer("नमस्कार")
        result = self.api.post("/api/coach", json=dict(question="हाय", language="Marathi",
                               goal="Fitness", level="Beginner", history=[dict(role="user", content="test")]))
        self.assertEqual(result.json()["reply"], "नमस्कार")
        messages = self.cloud.chat.completions_v2.call_args.kwargs["messages"]
        self.assertIn("Marathi", messages[0]["content"])
        self.assertEqual(messages[1]["content"], "test")

    def test_coach_continues_without_the_stock_intro(self):
        self.answer("Hey! I'm FitSaathi, your AI fitness coach.\n\nRest for 30 seconds.")
        body = dict(question="How long?", goal="Fitness", level="Beginner",
                    history=[dict(role="user", content="Can I rest?"),
                             dict(role="assistant", content="Hi! I’m FitSaathi. Yes.")])
        response = self.api.post("/api/coach", json=body)
        self.assertEqual(response.json()["reply"], "Rest for 30 seconds.")
        turns = self.cloud.chat.completions_v2.call_args.kwargs["messages"]
        self.assertEqual(turns[2]["content"], "Yes.")
        self.assertIn("How long?", turns[-1]["content"])
        self.assertEqual(self.cloud.chat.completions_v2.call_count, 1)
        self.assertEqual(main.coach_text("Open FitSaathi."), "Open FitSaathi.")

    def test_voice(self):
        raw = base64.b64encode(b"audio").decode()
        self.cloud.speech_to_text.transcribe.return_value.transcript = "chair"
        response = self.api.post("/api/listen", json=dict(audio=raw, mime="audio/webm"))
        self.assertEqual(response.json()["text"], "chair")
        self.cloud.text_to_speech.convert.return_value.audios = [raw]
        result = self.api.post("/api/speak", json=dict(text="हाय", language="Marathi"))
        self.assertEqual(result.content, b"audio")
        self.assertEqual(self.cloud.text_to_speech.convert.call_args.kwargs["language_code"], "mr-IN")
        self.cloud.text.translate.return_value.translated_text = "हाय"
        self.assertEqual(self.api.post("/api/translate", json=dict(text="Hi", language="Hindi")).json()["text"], "हाय")

    def test_limits(self):
        self.assertEqual(self.api.post("/api/listen", json=dict(audio="????", mime="audio/webm")).status_code, 422)
        self.assertEqual(self.api.post("/api/intent", content="a"*40000).status_code, 413)
        self.assertEqual(self.api.post("/api/intent", json={**self.prompt,"language":"other"}).status_code, 422)
        self.assertEqual(TestClient(main.app).post("/api/intent", json=self.prompt).status_code, 403)
        self.assertFalse(self.cloud.mock_calls)

    def test_detailed_reply_is_preserved(self):
        answer = "## Your plan\n" + ("Take a short break. " * 100) + "Done."
        self.answer(answer)
        response = self.api.post("/api/coach", json=dict(question="Make a plan", goal="Fitness", level="Beginner"))
        self.assertEqual(response.json()["reply"], answer)
        self.assertGreater(self.cloud.chat.completions_v2.call_args.kwargs["max_tokens"], 480)

    def test_detection_and_fallback(self):
        self.answer("नमस्कार")
        body = dict(question="मला व्यायाम हवा आहे", goal="Fitness", level="Beginner", auto_language=True)
        detect = self.cloud.text.identify_language
        detect.return_value.language_code = "mr-IN"
        result = self.api.post("/api/coach", json=body).json()
        self.assertEqual(result["language"], "Marathi")
        self.assertTrue(result["detected"])
        detect.side_effect = RuntimeError()
        self.assertEqual(self.api.post("/api/coach", json=body).json()["language"], "English")

    def test_roman_script(self):
        convert = self.cloud.text.transliterate
        convert.return_value.transliterated_text = "namaskar"
        r = self.api.post("/api/roman", json={"language":"Marathi","text":"नमस्कार " * 170})
        self.assertEqual(r.json()["text"], "namaskar namaskar")
        for call in convert.call_args_list:
            self.assertLessEqual(len(call.kwargs["input"]), 1000)
            self.assertEqual(call.kwargs["source_language_code"], "mr-IN")
            self.assertEqual(call.kwargs["target_language_code"], "en-IN")

    def test_prism_review_and_abstention(self):
        for choice, confidence, expected in [("desk", .93, "desk"), ("quiet", .34, None), ("skip", .99, None)]:
            self.cloud.decisions.create.return_value.answers = {"style":Mock(choice=choice, confidence=confidence)}
            r = self.api.post("/api/style", json={"text":"I need a seated break"})
            self.assertEqual(r.json()["mode"], expected)

    def test_rejected_key(self):
        error = RuntimeError("internal message")
        error.status_code = 403
        self.cloud.chat.completions_v2.side_effect = error
        response = self.api.post("/api/coach", json=dict(question="Hi", goal="Fitness", level="Beginner"))
        self.assertEqual(response.status_code, 401)
        self.assertNotIn("internal message", response.text)

    def test_reload_key_after_server_starts(self):
        with tempfile.TemporaryDirectory() as folder, patch.object(main, "key", ""), \
                patch.object(main, "CONFIG", Path(folder) / ".env"), \
                patch.dict(main.os.environ, SARVAM_API_KEY=""), patch.object(main, "SarvamAI") as sdk:
            main.client = None
            self.assertFalse(self.api.get("/api/status").json()["configured"])
            main.CONFIG.write_text("SARVAM_API_KEY=test-only")
            self.assertTrue(self.api.get("/api/status").json()["configured"])
            sdk.return_value.chat.completions_v2.return_value.choices = [Mock(message=Mock(content="Hello"))]
            r = self.api.post("/api/coach", json=dict(question="hi", level="Beginner", goal="Fitness"))
            self.assertEqual(r.json(), {"reply": "Hello", "language": "English", "detected": False})
            main.CONFIG.write_text("SARVAM_API_KEY=rotated")
            self.api.get("/api/status")
            self.assertEqual(sdk.call_args.kwargs["api_subscription_key"], "rotated")
            main.CONFIG.unlink()
            self.assertFalse(self.api.get("/api/status").json()["configured"])

    def test_offline(self):
        with patch.object(main, "client", None):
            self.assertFalse(self.api.get("/api/status").json()["configured"])
            self.assertEqual(self.api.post("/api/intent", json=self.prompt).status_code, 503)


if __name__ == "__main__":
    unittest.main()

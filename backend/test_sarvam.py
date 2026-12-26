"""Offline API contract tests. Never call a live account."""
import base64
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

    def test_rejected_key(self):
        error = RuntimeError("internal message")
        error.status_code = 403
        self.cloud.chat.completions_v2.side_effect = error
        response = self.api.post("/api/coach", json=dict(question="Hi", goal="Fitness", level="Beginner"))
        self.assertEqual(response.status_code, 401)
        self.assertNotIn("internal message", response.text)

    def test_offline(self):
        with patch.object(main, "client", None):
            self.assertFalse(self.api.get("/api/status").json()["configured"])
            self.assertEqual(self.api.post("/api/intent", json=self.prompt).status_code, 503)


if __name__ == "__main__":
    unittest.main()

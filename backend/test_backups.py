import base64
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
from fastapi.testclient import TestClient
import main


class BackupTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.path = Path(folder.name) / "test.sqlite3"
        for override in [patch.dict(os.environ, FITSAATHI_DB=str(self.path)), patch.object(main, "client", None)]:
            override.start()
            self.addCleanup(override.stop)
        main.recent.clear()
        self.api = TestClient(main.app, headers={"X-FitSaathi": "1"})
        self.token = "a" * 48
        self.data = base64.b64encode(b"test ciphertext" * 4).decode()

    def call(self, route, **kwargs):
        return self.api.post("/api/backups/" + route, json={"token":self.token, **kwargs})

    def test_persistence_and_isolation(self):
        self.assertEqual(self.call("save", data=self.data).status_code, 201)
        self.assertNotIn(self.token.encode(), self.path.read_bytes())
        self.assertEqual(self.call("save", data=self.data).status_code, 409)
        self.assertEqual(self.call("load", token="b"*48).status_code, 404)
        self.assertEqual(self.call("remove", token="b"*48).status_code, 404)
        response = self.call("load")
        self.assertEqual(response.json()["data"], self.data)
        self.assertEqual(response.headers["cache-control"], "no-store")
        self.assertTrue(self.call("remove").json()["removed"])
        self.assertEqual(self.call("load").status_code, 404)

    def test_versioned_update(self):
        old = self.call("save", data=self.data).json()["revision"]
        data = base64.b64encode(b"updated ciphertext" * 4).decode()
        new = self.call("update", revision=old, data=data).json()["revision"]
        self.assertNotEqual(new, old)
        self.assertEqual(self.call("update", revision=old, data=self.data).status_code, 409)
        self.assertEqual(self.call("load").json()["data"], data)
        self.assertEqual(self.call("update", token="c"*48, revision=new, data=data).status_code, 404)

    def test_validation(self):
        self.assertEqual(self.call("save", data="!"*80).status_code, 422)
        self.assertEqual(self.call("save", data="a"*930000).status_code, 413)
        self.assertEqual(self.call("load", token="bad").status_code, 422)
        self.assertFalse(self.path.exists())

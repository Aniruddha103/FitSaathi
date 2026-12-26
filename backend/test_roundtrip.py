"""Use the real frontend crypto, API routes and a disposable SQLite database."""
import json
from pathlib import Path
import os
import shutil
import subprocess
import tempfile
import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient
import main


@unittest.skipUnless(shutil.which("node"), "Requires Node 26")
class RoundTrip(unittest.TestCase):
    def browser(self, expression, payload):
        script = """
          import {encrypt, decrypt} from './src/backup.ts'
          import {readFileSync} from 'node:fs'
          const value = JSON.parse(readFileSync(0,'utf8'))
          console.log(JSON.stringify(await """ + expression + "))"
        output = subprocess.run(
            ["node", "--input-type=module", "-e", script],
            input=json.dumps(payload), text=True, capture_output=True, check=True,
            cwd=Path(__file__).resolve().parents[1] / "frontend",
        )
        return json.loads(output.stdout)

    def test_recovery_after_reopening(self):
        snapshot = {
            "profile": dict(name="Demo", days=4, level="Beginner", goal="Fitness",
                            equipment=[], language="Marathi", age="", height="", weight="", duration="5 minutes"),
            "log": [dict(day="2026-12-26", name="शांत व्यायाम", seconds=300, count=5, effort="right")],
        }
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "test.sqlite3"
            headers = {"X-FitSaathi": "1"}
            with patch.dict(os.environ, FITSAATHI_DB=str(path)), patch.object(main, "client", None):
                main.recent.clear()
                sealed = self.browser("encrypt(value)", snapshot)
                with TestClient(main.app, headers=headers) as writer:
                    self.assertEqual(writer.post("/api/backups/save", json=sealed["body"]).status_code, 201)
                self.assertNotIn("शांत व्यायाम".encode(), path.read_bytes())
                with TestClient(main.app, headers=headers) as reader:
                    result = reader.post("/api/backups/load", json={"token": sealed["body"]["token"]})
                restored = self.browser("decrypt(value.code, value.data)",
                                        {"code": sealed["code"], "data": result.json()["data"]})
                self.assertEqual(restored, snapshot)
                snapshot["log"].append(dict(day="2026-12-27", name="Chair reset", seconds=180, count=3))
                updated = self.browser("encrypt(value.snapshot, value.code)",
                                       {"snapshot":snapshot, "code":sealed["code"]})
                with TestClient(main.app, headers=headers) as updater:
                    change = updater.post("/api/backups/update", json={
                        **updated["body"], "revision":result.json()["revision"]})
                    self.assertEqual(change.status_code, 200)
                    current = updater.post("/api/backups/load", json={"token":sealed["body"]["token"]})
                restored = self.browser("decrypt(value.code, value.data)",
                                        {"code": sealed["code"], "data": current.json()["data"]})
                self.assertEqual(restored, snapshot)

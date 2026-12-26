"""Versioned browser-encrypted snapshots, retrieved by a random capability."""
import base64
import hashlib
import os
import sqlite3
from contextlib import closing, contextmanager
from pathlib import Path

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

router = APIRouter(prefix="/api/backups")


@contextmanager
def database():
    path = Path(os.getenv("FITSAATHI_DB") or Path(__file__).parent / "data" / "backups.sqlite3")
    path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    with closing(sqlite3.connect(path, timeout=5)) as db, db:
        db.execute("""CREATE TABLE IF NOT EXISTS snapshots (
            id BLOB PRIMARY KEY, payload BLOB NOT NULL,
            created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        )""")
        yield db


class Access(BaseModel):
    token: str = Field(pattern=r"^[a-f0-9]{48}$")

    def identifier(self):
        return hashlib.sha256(self.token.encode()).digest()


class Snapshot(Access):
    data: str = Field(min_length=40, max_length=900000)


@router.post("/save", status_code=201)
def save(snapshot: Snapshot):
    try:
        payload = base64.b64decode(snapshot.data, validate=True)
    except ValueError:
        raise HTTPException(422, "Invalid snapshot") from None
    with database() as db:
        try:
            db.execute("INSERT INTO snapshots (id,payload) VALUES (?,?)",
                       (snapshot.identifier(), payload))
        except sqlite3.IntegrityError:
            raise HTTPException(409, "Snapshot already exists") from None
    return {"saved": True, "revision": hashlib.sha256(payload).hexdigest()}


class Update(Snapshot):
    revision: str = Field(pattern=r"^[a-f0-9]{64}$")


@router.post("/update")
def update(snapshot: Update):
    try:
        payload = base64.b64decode(snapshot.data, validate=True)
    except ValueError:
        raise HTTPException(422, "Invalid snapshot") from None
    with database() as db:
        db.execute("BEGIN IMMEDIATE")
        row = db.execute("SELECT payload FROM snapshots WHERE id=?", (snapshot.identifier(),)).fetchone()
        if not row:
            raise HTTPException(404, "Backup unavailable")
        if hashlib.sha256(row[0]).hexdigest() != snapshot.revision:
            raise HTTPException(409, "A newer backup is available")
        db.execute("UPDATE snapshots SET payload=?, created=CURRENT_TIMESTAMP WHERE id=?",
                   (payload, snapshot.identifier()))
    return {"revision": hashlib.sha256(payload).hexdigest()}


@router.post("/load")
def load(access: Access):
    with database() as db:
        row = db.execute("SELECT payload,created FROM snapshots WHERE id=?",
                         (access.identifier(),)).fetchone()
    if not row:
        raise HTTPException(404, "Backup unavailable")
    return {"data": base64.b64encode(row[0]).decode(), "created": row[1],
            "revision": hashlib.sha256(row[0]).hexdigest()}


@router.post("/remove")
def remove(access: Access):
    with database() as db:
        if not db.execute("DELETE FROM snapshots WHERE id=?", (access.identifier(),)).rowcount:
            raise HTTPException(404, "Backup unavailable")
    return {"removed": True}

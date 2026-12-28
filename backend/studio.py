"""Dub a short FitSaathi preview without uploading a recording or cloning a voice."""
import base64
import io
import secrets
import time
from threading import Lock
from typing import Literal
from urllib.parse import urlsplit

from fastapi import HTTPException
from pydantic import BaseModel, Field

if __package__:
    from .breaks import OPTIONS, reserve
else:
    from breaks import OPTIONS, reserve


class Preview(BaseModel):
    text: str = Field(min_length=3, max_length=420)
    target: Literal["mr-IN", "hi-IN", "ta-IN", "kn-IN", "bn-IN", "te-IN"]


class Ticket(BaseModel):
    ticket: str = Field(pattern=r"^[A-Za-z0-9_-]{32}$")


# Never let a caller query arbitrary jobs on the shared Sarvam account.
jobs = {}
lock = Lock()


def create(client, preview):
    reserve()
    speech = client.text_to_speech.convert(
        text=preview.text, language_code="en-IN", speaker="shubh",
        model="bulbul:v3", output_audio_codec="wav", request_options=OPTIONS,
    )
    audio = base64.b64decode(speech.audios[0], validate=True)
    if not audio.startswith(b"RIFF") or len(audio) > 4_000_000:
        raise HTTPException(502, "Could not prepare audio.")
    dub = client.dubbing
    job = dub.create(
        source_language_code="en-IN", target_language_codes=[preview.target],
        export_options=["audio"], voice_cloning=False, voice_id="ishita",
        num_speakers=1, editor_flow=False, job_name="FitSaathi workout preview",
        request_options=OPTIONS,
    ).data
    dub.upload(job.upload_url, io.BytesIO(audio), content_type="audio/wav", timeout=12).raise_for_status()
    dub.start(job_id=job.job_id, request_options=OPTIONS)
    ticket = secrets.token_urlsafe(24)
    with lock:
        now = time.monotonic()
        for old in list(jobs):
            if jobs[old][2] <= now:
                del jobs[old]
        jobs[ticket] = (job.job_id, preview.target, now + 1800)
    return {"ticket": ticket}


def check(client, request):
    with lock:
        job = jobs.get(request.ticket)
    if not job or job[2] <= time.monotonic():
        raise HTTPException(404, "Preview expired.")
    job_id, target, _ = job
    dub = client.dubbing
    state = dub.get_live_status(job_id=job_id, request_options=OPTIONS).data
    if state.status in {"failed", "deleted", "partial_failure"}:
        return {"status": "failed"}
    if state.status == "completed":
        exports = dub.get_export_status(job_id=job_id, request_options=OPTIONS).data.exports
        for item in exports:
            if item.export_type not in {"audio", "mp3"} or item.target_language != target or item.is_stale:
                continue
            if item.status == "failed":
                return {"status": "failed"}
            if item.status == "completed" and item.download_url and urlsplit(item.download_url).scheme == "https":
                return {"status": "ready", "url": item.download_url}
    return {"status": "processing", "progress": max(0, min(100, state.progress))}

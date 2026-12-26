# FitSaathi

**A workout that fits a shared room, a study break and the language you speak.**

A student has five minutes between lectures. Their roommate is sleeping. FitSaathi turns “फक्त पाच मिनिटे आहेत. आवाज नको, उड्या नकोत.” into a quiet, five-minute workout, with each break already included in the clock.

## Try it in one minute

1. Open **Today**. No account or body measurements are required.
2. Choose मराठी and tap **Hostel** to apply the Marathi example. With a configured Sarvam key, you can instead tap the microphone, speak, tap stop and check your transcript before applying it.
3. Review the moves. Switch to **Gentle** for a 30-second recovery in every minute, or use the usual 40 seconds of movement and 20 seconds of recovery.
4. Start a workout. Listen to a cue, swap a move, or pause. For a quick test set the duration to one minute.
5. Rate your effort at the end. **Hard** gives you longer breaks next time. Progress counts distinct workout days and keeps the history in your browser.

Other examples include a seated study break in Hindi and an English low-energy request. The four routines are quiet cardio, chair reset, wall strength and energy boost. The planner chooses from a fixed movement library and supports 1–30 minutes. Check your surroundings and the movements before beginning. Stop if you experience pain. FitSaathi provides general fitness guidance.

## How Sarvam is used

| Product | Function | Code |
| --- | --- | --- |
| Saaras v4 | Transcribes up to 15 seconds of mic input for review | [Voice controls](frontend/src/components/Voice.tsx) |
| Sarvam 105B Conversations | Converts the request to a validated duration, routine, rest preference and pause flag. Also handles contextual follow-up questions. | [API](backend/main.py) |
| Sarvam Translate | Translates exercise cues for languages without built-in text | [Session](frontend/src/components/Session.tsx) |
| Bulbul v3 | Reads exercise cues and coach replies aloud | [Coach](frontend/src/components/AICoach.tsx) |

The coach language selector covers English, Marathi, Hindi, Tamil, Telugu, Bengali, Kannada, Malayalam, Gujarati, Punjabi and Odia. The interface is in English. Local mode supports simple keywords and built-in cues in English, Marathi and Hindi. It offers predefined answers to app questions. Voice, other translations and open-ended coaching require a server key and network access.

## Run locally

Use Python 3.12 and Node 26 with npm. On macOS run `zsh Start.command` from the repository root. The launcher builds the frontend and serves it with FastAPI on [localhost](http://127.0.0.1:8000).

For manual setup on macOS or Linux, run the following from the project root.

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r backend/requirements.txt
cd frontend
npm ci
npm run build
cd ..
python -m uvicorn main:app --app-dir backend --port 8000
```

For voice and AI, copy [backend/.env.example](backend/.env.example) to `backend/.env` if it does not exist. Set SARVAM_API_KEY there or in the server environment, then restart the server. Never put credentials in the frontend or commit them. To develop with hot reload, run `npm run dev` in frontend in another terminal. Vite proxies /api to port 8000.

## Checks

```sh
python -m unittest discover -s backend
cd frontend
node --test tests/*.mjs
npm run lint
npm run build
```

The API tests mock the Sarvam client and spend no credits. Test real speech in a browser on localhost or HTTPS with microphone permission. Local mode remains available when the server has no key.

## Data and hosting

The browser stores profile and session history on the current origin. Submitted voice clips go to Sarvam for transcription. Plan requests, cue text, and coach questions with goal, experience, current session summary and up to six prior chat messages go through the backend as needed. Body measurements and stored workout history stay local. The app does not save audio on the server.

This is a local hackathon build. The server includes payload limits and a shared per-process rate limit. Before sharing a hosted instance with a live key, use HTTPS, access controls and provider spending limits.

# FitSaathi

**A workout that fits a shared room, a study break and the language you speak.**

A student has five minutes between lectures. Their roommate is sleeping. FitSaathi turns “फक्त पाच मिनिटे आहेत. आवाज नको, उड्या नकोत.” into a quiet, five-minute workout, with each break already included in the clock.

[Open FitSaathi](https://fitsaathi101.netlify.app) · [Watch the demo](https://drive.google.com/file/d/16rTqKlX-gVp2o5efrKl3kVJfr5-e0Tk1/view?usp=share_link)

## Try it in one minute

1. Sign in or create an account and complete your profile. Open **Today**.
2. Choose मराठी and tap **Hostel** to apply the Marathi example. With a configured Sarvam key, you can instead tap the microphone, speak, tap stop and check your transcript before applying it.
3. Review the moves. Switch to **Gentle** for a 30-second recovery in every minute, or use the usual 40 seconds of movement and 20 seconds of recovery.
4. Start a workout. Listen to a cue, swap a move, or pause. For a quick test set the duration to one minute.
5. Rate your effort at the end. **Hard** gives you longer breaks next time. Progress counts distinct workout days and syncs your history with your account.

Other examples include a seated study break in Hindi and an English low-energy request. The four routines are quiet cardio, chair reset, wall strength and energy boost. The planner chooses from a fixed movement library and supports 1–30 minutes. Check your surroundings and the movements before beginning. Stop if you experience pain. FitSaathi provides general fitness guidance.

## Between classes · a 30-second demo

On **Today**, choose **10m**, expand **Between classes** and tap **Try a sample**. A 10:00–10:12 gap becomes an eight-minute workout from 10:02 to 10:10. The planner leaves time to walk between rooms. Overlapping classes count as one busy period.

1. Choose **Chair reset** or **Quiet cardio**. Try a different duration above to see how the windows change.
2. Choose a future date and use the calendar icon to download a local-time reminder. The file leaves out the timetable. Import it into your calendar to activate the alert.
3. Tap **Use plan**, review the exercises and start the timer. Every minute includes 30 seconds of rest.

Manual planning, reminders and script export work without an API key. For an import, crop a timetable to one day and remove personal details. Choose **one** source at a time. Photo and microphone results replace the text. Use **Format text** only when the imported times need it. Check every interval against the original before confirming. A model can misread or omit a class.

| Capability | How it works |
|---|---|
| Document AI | Sends a resized JPEG to Parse and reads text blocks from one completed job. |
| Dictate | Turns up to 15 seconds of spoken busy times into editable text. |
| Token Factory | Gemma 4 converts multilingual text to 24-hour ranges. The server rejects malformed output. Only local code computes gaps. |
| Audio preview | Bulbul v3 reads each distinct move once. Save the WAV again without generating it twice. English, Marathi and Hindi have local cue scripts. |
| Content Studio | [Dubbing API](backend/studio.py) turns an English cue preview into downloadable audio using a preset voice. |
| Cowork | [Timetable import](backend/cowork.py) sends a single day of text to a configured Cowork agent, validates the reply and asks for review. |
| Voice Agents | [Live Python microphone client](backend/voice_session.py) connects to a configured agent with a [break finder tool](VOICE_AGENT.md). |

### How to try the new integrations

**Content Studio** · Under **Between classes**, open **Dub a workout preview**, review the English cues and choose one of six languages. Choose **Create dub**, then **Check audio** after a minute. Bulbul generates the source WAV. Sarvam Dubbing translates it with the Ishita preset and voice cloning disabled. The job consumes provider credits. Audio becomes available after export. Check the translated instructions before using them. The private preview ticket expires after 30 minutes or a backend restart. Use one backend worker for this demo.

**Cowork** · Set the server environment variable FITSAATHI_COWORK_AGENT_ID to a dedicated Cowork agent accessible to the configured Sarvam key. Give it no connectors or tools. Instruct it to return only a JSON array of 24-hour busy intervals, such as `[["09:00","10:00"],["10:12","11:15"]]`. Use **Import with Sarvam → Read times with Cowork**. Review each result against the original. Each import creates a new [agent session](https://docs.sarvam.ai/managed-agents/features/send-messages). Omit identifying details. Without an agent ID the button stays hidden and the [manual instructions](frontend/public/fitsaathi-cowork.md) remain available.

**Voice Agents** · Follow the [desktop client guide](VOICE_AGENT.md). Use the time between two lectures as a test. The voice agent can call the public read-only tool, then return a link for you to review. This requires an externally configured agent and runs separately from browser dictation.

These integrations have offline tests. Live calls depend on account access, credits and configuration. The demo video predates these additions.

**Planner budget.** Timetable imports, WAV previews and dubbing jobs share three attempts per IST day per server database, including failures. Set the server environment variable `FITSAATHI_PLANNER_LIMIT=0` before launch to disable them, or choose 1–3. This cap counts jobs, including a scan with bounded status polls. It is separate from the existing coach, workout voice and translation calls. The budget database stores just a date and count. Keep the data directory persistent. External providers apply their own retention and billing rules.

## How Sarvam is used

| Product | Function | Code |
| --- | --- | --- |
| Saaras v4 | Transcribes up to 15 seconds of mic input for review | [Voice controls](frontend/src/components/Voice.tsx) |
| Sarvam 105B Conversations | Converts the request to a validated duration, routine, rest preference and pause flag. Also handles contextual follow-up questions. | [API](backend/main.py) |
| Sarvam Translate | Translates exercise cues for languages without built-in text | [Session](frontend/src/components/Session.tsx) |
| Bulbul v3 | Reads exercise cues and coach replies aloud | [Coach](frontend/src/components/AICoach.tsx) |
| Language Identification | Matches a reply to the detected message language, with a preference fallback | [Coach](frontend/src/components/AICoach.tsx) |
| Transliteration | Shows the pronunciation of an Indic reply in Roman script on demand | [Coach](frontend/src/components/AICoach.tsx) |
| Decisions API · Sarvam Prism | Suggests a workout style from the latest question. Low-confidence matches are withheld. | [API](backend/main.py) |

### Voice demo

In AI Coach, leave **Match my message language** enabled. Speak or type “मला खुर्चीवर बसून तीन मिनिटे व्यायाम करायचा आहे.” Send the reviewed text. Check the detected language under the reply, then try **Listen** and **Roman script**. Tap **Find a workout with Prism** to submit that question for a style suggestion. Review duration and movements on Today before starting. Style matching is optional and uses a 0.75 confidence threshold. The app reads durations locally for this shortcut.

The coach language selector covers English, Marathi, Hindi, Tamil, Telugu, Bengali, Kannada, Malayalam, Gujarati, Punjabi and Odia. The interface is in English. Local mode supports simple keywords and built-in cues in English, Marathi and Hindi. The local text coach uses rules to suggest a plan, change rest intervals and explain progress. Select **Review this plan** to apply a suggestion. Voice, other translations and open-ended coaching require a server key and network access.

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

For voice and AI on macOS, paste a fresh key into the hidden Terminal prompt when launching Start.command. That key lasts for one launch. For persistent setup, copy [backend/.env.example](backend/.env.example) to `backend/.env` if it does not exist. Set SARVAM_API_KEY there or in the server environment, then restart the server. Never put credentials in the frontend or commit them. To develop with hot reload, run `npm run dev` in frontend in another terminal. Vite proxies /api to port 8000.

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

The signed-in app uses Supabase Auth and syncs profiles, measurements, sessions and coach conversations to the account. Optional encrypted backups are described below. Submitted voice clips go to Sarvam for transcription. Plan requests, cue text, and coach questions with goal, experience, current session summary and up to six prior chat messages go through the backend as needed. The app does not save audio on the server.

This is a local hackathon build. The server includes payload limits and a shared per-process rate limit. Before sharing a hosted instance with a live key, use HTTPS, access controls and provider spending limits.

## Optional SQLite backups for legacy guest data

These controls are for guest mode in earlier builds. The current sign-in flow uses account sync. From **Progress → Backup and restore**, choose **Create encrypted backup**. Save the recovery code privately before leaving the screen. On a second browser connected to the same backend, paste it into **Recovery code**, preview the snapshot, then confirm replacement of the local profile and workout history. To remove a snapshot, preview it and choose **Delete server copy**. Manual backups remain separate from subsequent changes.

For ongoing saves on a private device, choose **Progress → Enable automatic saves** instead. Copy the recovery code and keep it private. While enabled, the app remembers it on that browser and updates one encrypted SQLite record after a profile change or workout. Check the last saved time in Progress. If the connection fails, use **Save now** to retry. A stale update cannot overwrite a newer server revision.

To restore or delete the server copy on the original browser, keep the recovery code, turn off automatic saves and paste the code into Backup and restore. Turning off automatic saves forgets the local code and preserves the server copy. Restoring on another device is manual.

The browser encrypts each snapshot with Web Crypto AES-GCM. The recovery code includes a lookup token and a separate decryption key. Only the lookup token and ciphertext are submitted. Losing the code prevents recovery. Anyone who has the code can access the snapshot. Use HTTPS or localhost. Backups work independently of Sarvam.

The SQLite file defaults to `backend/data/backups.sqlite3`. Use `FITSAATHI_DB` to select a persistent volume before starting FastAPI. A server with an ephemeral filesystem will lose backups on redeploy. Keep the database outside the public frontend. Snapshots have a size limit of approximately 675 KB before encryption.

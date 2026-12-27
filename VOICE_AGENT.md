# FitSaathi break finder for Sarvam Voice Agents

The [HTTP tool](https://docs.sarvam.ai/voice-agents/build/tools/https-tool) connects an existing voice agent to a single read-only calculation. It works without a FitSaathi profile, calendar access or a Sarvam API key on this route. Hosting and a committed voice agent are separate setup steps.

## Agent configuration

Create an API tool called `find_break`. Use GET with the deployed HTTPS origin followed by `/api/voice-break`. Map the query fields below. Keep the origin fixed in the tool configuration.

| Field | Value |
|---|---|
| start | End of the first class, HH:MM (24-hour local time) |
| end | Start of the next class, HH:MM on the same day |
| style | Either desk or quiet |
| minutes | Integer from 1 to 30 |

## Agent instructions

Ask when the current class ends and the next class begins. Clarify ambiguous AM/PM times. Ask whether the user prefers a seated or quiet routine and how many minutes they want. Only pass the four fields above. If the user reports feeling unwell, do not offer a workout. Never send medical details, names or audio to the tool.

Read the returned start time and duration in the caller's language. If `fits` is false, ask for another gap. On an error, ask the caller to check the times. Do not claim a calendar entry was created. On a text-capable channel, append the returned review fragment to the fixed FitSaathi app origin and offer that link. The user reviews and starts the workout themselves.

## Offline acceptance check

Open `/api/voice-break?start=10:00&end=10:12&minutes=10&style=desk` on the running app. Expect 10:02, eight minutes and `#break/desk/8`. Open that fragment on the app to check the proposed routine. For a four-minute gap expect no workout. These checks exercise the tool without placing a call.

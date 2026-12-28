"""Local, opt-in live voice companion for the FitSaathi break finder."""
import asyncio
import os
import re
import uuid

from dotenv import load_dotenv
from pydantic import SecretStr

BASE = "https://fitsaathi101.netlify.app/"


def review_link(reply):
    # Only the two local forms are accepted. Never follow a model-provided URL.
    match = re.search(r"#break/(desk|quiet)/([1-9]|[12][0-9]|30)(?![\w/])", reply)
    return BASE + match.group() if match else None


async def run():
    from sarvam_conv_ai_sdk import (AsyncDefaultAudioInterface, AsyncSamvaadAgent,
                                   InteractionConfig, InteractionType, Role)
    from sarvam_conv_ai_sdk.messages.types import UserIdentifierType

    async def on_text(message):
        if message.role == Role.BOT:
            print("FitSaathi", message.content)
            link = review_link(message.content)
            if link:
                print("Review this plan in your browser", link)

    config = InteractionConfig(
        user_identifier_type=UserIdentifierType.CUSTOM, user_identifier=str(uuid.uuid4()),
        org_id=os.environ["SARVAM_ORG_ID"], workspace_id=os.environ["SARVAM_WORKSPACE_ID"],
        app_id=os.environ["SARVAM_VOICE_APP_ID"], interaction_type=InteractionType.CALL,
        sample_rate=16000,
    )
    agent = AsyncSamvaadAgent(
        api_key=SecretStr(os.environ["SARVAM_API_KEY"]), config=config,
        audio_interface=AsyncDefaultAudioInterface(input_sample_rate=16000),
        transcript_callback=on_text,
    )
    try:
        await agent.start()
        await agent.wait_for_connect(timeout=10)
        await asyncio.wait_for(agent.wait_for_disconnect(), timeout=90)
    finally:
        await agent.stop()


if __name__ == "__main__":
    load_dotenv()
    missing = [name for name in ("SARVAM_API_KEY", "SARVAM_ORG_ID", "SARVAM_WORKSPACE_ID",
                                 "SARVAM_VOICE_APP_ID") if not os.getenv(name)]
    if missing:
        raise SystemExit("Set " + ", ".join(missing))
    if input("Start a live Sarvam microphone session for up to 90 seconds? [y/N] ").lower() == "y":
        try:
            asyncio.run(run())
        except (TimeoutError, KeyboardInterrupt):
            print("Voice session ended.")

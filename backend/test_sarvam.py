
import os
from dotenv import load_dotenv
from sarvamai import SarvamAI

# Load API key
load_dotenv()

api_key = os.getenv("SARVAM_API_KEY")

if not api_key:
    raise ValueError("SARVAM_API_KEY not found in .env")

# Initialize Sarvam client
client = SarvamAI(
    api_subscription_key=api_key
)

# Make ONE API call
response = client.chat.completions_v2(
    model="sarvam-105b-conversations",
    messages=[
        {
            "role": "system",
            "content": (
                "You are FitSaathi, a helpful multilingual fitness coach. "
                "Give practical, beginner-friendly fitness guidance."
            )
        },
        {
            "role": "user",
            "content": "Suggest a simple 3-step morning fitness routine for a beginner."
        }
    ],
    max_tokens=300
)

# Display AI response
print("\n========== FITSAATHI AI ==========\n")
print(response.choices[0].message.content)
print("\n=================================\n")

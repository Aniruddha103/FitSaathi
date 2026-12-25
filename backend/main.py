
import os
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sarvamai import SarvamAI

load_dotenv()

app = FastAPI(title="FitSaathi API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

api_key = os.getenv("SARVAM_API_KEY")

if not api_key:
    raise RuntimeError("SARVAM_API_KEY missing")

client = SarvamAI(api_subscription_key=api_key)


class CoachRequest(BaseModel):
    name: str
    goal: str
    level: str
    question: str


@app.get("/")
def home():
    return {"message": "FitSaathi API is running"}


@app.post("/api/coach")
def fitness_coach(request: CoachRequest):

    try:
        response = client.chat.completions_v2(
            model="sarvam-105b-conversations",
            messages=[
                {
                    "role": "system",
                    "content": (
                        "You are FitSaathi, a responsible fitness coach. "
                        "Give practical, beginner-friendly and safe advice. "
                        "Never recommend extreme diets or unsafe exercises. "
                        "Ask users to stop if they experience pain."
                    )
                },
                {
                    "role": "user",
                    "content": (
                        f"Name: {request.name}\n"
                        f"Fitness goal: {request.goal}\n"
                        f"Experience: {request.level}\n"
                        f"Question: {request.question}"
                    )
                }
            ],
            max_tokens=400
        )

        answer = response.choices[0].message.content

        return {"reply": answer}

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail="AI coach request failed"
        ) from error

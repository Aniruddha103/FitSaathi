
# FitSaathi — Fitness in Your Language

**Your Fitness. Your Routine. Your Language.**

FitSaathi is a multilingual AI-powered fitness companion that makes personalised fitness accessible to everyone through intelligent coaching, adaptive workouts and native-language interactions.

Built for the **Sarvam AI Year-End Hackathon 2026**.

[![Live Application](https://img.shields.io/badge/Live-Application-success)](https://fitsaathi101.netlify.app/)
![Sarvam AI](https://img.shields.io/badge/Powered%20by-Sarvam%20AI-orange)
![Languages](https://img.shields.io/badge/Languages-11-blue)
![React](https://img.shields.io/badge/Frontend-React-61DAFB)
![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688)

## Live Application

**Try FitSaathi:** https://fitsaathi101.netlify.app/

Sign in using your Google account. No separate credentials are required.

## Problem Statement

Existing digital fitness platforms often follow a one-size-fits-all approach and primarily cater to English-speaking users.

Millions of people face challenges such as:

- Language barriers in fitness guidance.
- Lack of personalised workout recommendations.
- Inconsistent daily schedules.
- Limited access to professional fitness coaching.
- Difficulty understanding exercise instructions.
- Fitness plans that overlook age, experience and individual capabilities.

FitSaathi addresses these challenges by combining artificial intelligence, multilingual accessibility and personalised fitness planning.

## Our Solution

FitSaathi transforms traditional fitness applications into an interactive, personalised and multilingual fitness experience.

Instead of expecting users to adapt to predefined fitness routines, FitSaathi adapts to the user's lifestyle, preferences, fitness goals and preferred language.

## Key Features

### 1. Personalised Fitness Profile

- Age and fitness experience.
- Individual fitness goals.
- Preferred workout duration.
- Daily routine and lifestyle preferences.
- Workout intensity and recovery preferences.
- Preferred language.
- Persistent and editable user profiles.

### 2. AI-Powered Workout Generation

- Personalised workout recommendations.
- Goal-oriented exercise planning.
- Flexible workout durations.
- Recommendations based on fitness experience.
- Lifestyle-aware workout generation.

### 3. Intelligent AI Fitness Coach

- Context-aware fitness conversations.
- Personalised exercise recommendations.
- Multilingual interactions.
- Fitness and general nutrition guidance.
- Persistent conversation history.

### 4. Voice-Guided Fitness Experience

- Voice-based interaction.
- Multilingual spoken responses.
- Guided exercise instructions.
- Accessible fitness coaching beyond text-based interfaces.

### 5. Complete Multilingual Interface

FitSaathi goes beyond translating AI responses.

The application interface is localised across 11 supported languages, allowing users to interact with navigation, controls and fitness features in their preferred language.

### 6. Interactive Workout Sessions

- Guided exercise sessions.
- Exercise timers.
- Pause and resume functionality.
- Workout progress tracking.
- Flexible workout execution.

### 7. Lifestyle-Aware Fitness

Designed for different lifestyles, including:

- Students.
- Working professionals.
- Homemakers.
- Older adults.
- Individuals with busy or irregular schedules.

### 8. Secure Authentication

- Google OAuth authentication.
- Supabase authentication and user management.
- Persistent user profiles.
- Personalised dashboard.
- Secure sign-out functionality.

## Sarvam AI Integration

FitSaathi leverages Sarvam AI's multilingual capabilities to deliver an accessible, India-first fitness experience.

| Capability | Application |
|---|---|
| Large Language Models | Personalised coaching, workout generation and contextual recommendations |
| Speech-to-Text | Voice-based fitness queries |
| Text-to-Speech | Spoken coaching and exercise guidance |
| Translation | Multilingual fitness communication |
| Language Identification | Understanding the language of user inputs |

Interface localisation is handled using predefined translations to reduce unnecessary API requests and improve responsiveness.

## Supported Languages

| Language | Native Name |
|---|---|
| English | English |
| Hindi | हिन्दी |
| Marathi | मराठी |
| Bengali | বাংলা |
| Gujarati | ગુજરાતી |
| Tamil | தமிழ் |
| Telugu | తెలుగు |
| Kannada | ಕನ್ನಡ |
| Malayalam | മലയാളം |
| Punjabi | ਪੰਜਾਬੀ |
| Odia | ଓଡ଼ିଆ |

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript |
| Styling | Tailwind CSS |
| Icons | Lucide React |
| Backend | Python, FastAPI |
| Artificial Intelligence | Sarvam AI |
| Authentication | Supabase, Google OAuth |
| Frontend Deployment | Netlify |
| Version Control | Git, GitHub |

## System Architecture

```mermaid
flowchart TD
    A[User] --> B[Multilingual React Interface]
    B --> C[Supabase Authentication]
    B --> D[User Profile and Preferences]
    B --> E[FastAPI Backend]

    D --> E

    E --> F[Sarvam AI Services]

    F --> G[AI Fitness Coaching]
    F --> H[Personalised Workout Generation]
    F --> I[Multilingual Voice Interaction]

    G --> J[Personalised Fitness Experience]
    H --> J
    I --> J

    J --> B
```

## How It Works

1. Sign in using your Google account.
2. Select your preferred language.
3. Complete your personalised fitness profile.
4. Explore your fitness dashboard.
5. Generate a personalised workout.
6. Interact with the AI fitness coach.
7. Follow guided workout sessions.
8. Track progress and update your preferences.

## Getting Started

### Prerequisites

- Node.js and npm.
- Python 3.10 or later.
- Sarvam AI API credentials.
- Supabase project credentials.

### Clone the Repository

```bash
git clone https://github.com/Aniruddha103/FitSaathi.git
cd FitSaathi
```

### Frontend Setup

Navigate to the frontend application directory.

```bash
npm install
npm run dev
```

### Backend Setup

Navigate to the backend application directory.

```bash
python -m venv .venv
```

Activate the virtual environment on macOS or Linux:

```bash
source .venv/bin/activate
```

On Windows:

```bash
.venv\Scripts\activate
```

Install the required backend dependencies and start the server:

```bash
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### Environment Configuration

Configure the required environment variables for:

- Sarvam AI API key.
- Supabase project URL.
- Supabase public client key.
- Backend API URL.

Never commit private API keys or credentials to the repository.

## Testing and Quality Assurance

FitSaathi has undergone automated testing and functional improvements covering:

- Authentication and profile persistence.
- Multilingual interface localisation.
- AI coach interactions.
- Workout generation.
- Application navigation.
- Backend functionality.

Latest development validation:

| Validation | Result |
|---|---|
| Frontend tests | 33 passed |
| Backend tests | 26 passed |
| Total automated tests | 59 passed |
| Production build | Passed |
| Lint checks | Passed |

## What Makes FitSaathi Different?

| Conventional Fitness Apps | FitSaathi |
|---|---|
| Primarily English-centric | 11 supported languages |
| Generic workout plans | Personalised AI-generated workouts |
| Fixed fitness schedules | Lifestyle-aware recommendations |
| Limited interaction | Conversational AI coaching |
| Text-heavy guidance | Multilingual voice guidance |
| Standardised experience | Individual fitness preferences |

## Responsible AI and Safety

FitSaathi is designed to support general fitness and wellness.

- It is not a replacement for professional medical advice.
- Users should consult qualified professionals regarding medical conditions or injuries.
- AI-generated recommendations should be evaluated according to individual physical capabilities.
- Users should stop exercising if they experience pain, dizziness or discomfort.

## Future Scope

- Real-time exercise posture detection.
- Wearable device integration.
- Advanced fitness progress analytics.
- Adaptive long-term fitness programmes.
- Personalised nutrition planning.
- Community fitness challenges.
- Offline multilingual workout assistance.
- Dedicated mobile applications.

## Vision

Fitness should not be limited by language, age, lifestyle or access to expensive personal coaching.

FitSaathi aims to make intelligent, personalised and accessible fitness guidance available to every Indian, in the language they are most comfortable with.

## Hackathon

**Event:** Sarvam AI Year-End Hackathon 2026

**Project:** FitSaathi

**Domain:** AI, Fitness, Wellness and Multilingual Accessibility

## Developer

**Aniruddha Sandesh Chorghe**

B.Tech Computer Science and Engineering  
COEP Technological University, Pune

GitHub: https://github.com/Aniruddha103

## Acknowledgements

- Sarvam AI
- Supabase
- Netlify
- React
- FastAPI
- Open-source developer community

---

**FitSaathi — Making fitness accessible, personalised and multilingual.**

Built in India. Built for India.



# Phonix

**An AI-powered mobile app for practising clear English pronunciation.**

Say a word, get instant sound-level feedback, fix it, repeat.

![React Native](https://img.shields.io/badge/React_Native-Expo-6A51FF?style=flat-square)
![FastAPI](https://img.shields.io/badge/Backend-FastAPI-6A51FF?style=flat-square)
![Whisper](https://img.shields.io/badge/AI-Whisper_+_wav2vec2-6A51FF?style=flat-square)
![Firebase](https://img.shields.io/badge/Auth_&_DB-Firebase-6A51FF?style=flat-square)
![Platform](https://img.shields.io/badge/Platform-Android-6A51FF?style=flat-square)
![Cost](https://img.shields.io/badge/Cost-100%25_free_tools-6A51FF?style=flat-square)

</div>

---

## Table of Contents

1. [About](#about)
2. [Features](#features)
3. [How It Works](#how-it-works)
4. [Tech Stack](#tech-stack)
5. [Project Structure](#project-structure)
6. [Getting Started](#getting-started)
7. [Environment Variables](#environment-variables)
8. [API Reference](#api-reference)
9. [Scoring Logic](#scoring-logic)
10. [Data Format](#data-format)
11. [Firebase Setup](#firebase-setup)
12. [Design System](#design-system)
13. [Testing and Evaluation](#testing-and-evaluation)
14. [Building the APK](#building-the-apk)
15. [Deploying the Backend](#deploying-the-backend)
16. [Troubleshooting](#troubleshooting)
17. [Roadmap](#roadmap)
18. [Privacy and Ethics](#privacy-and-ethics)
19. [Limitations](#limitations)
20. [Acknowledgements](#acknowledgements)
21. [License](#license)

---

## About

Many learners, especially in Pakistan, find certain English sounds hard, such as the **"th"** in *think* and *this*, the **v/w** contrast, and some consonant clusters. Speech therapists and pronunciation coaches are scarce and expensive, and most apps only give a vague overall score.

**Phonix** is a closed-set pronunciation coach. The app picks the word, so the system already knows what the learner should say. The learner records their attempt, a small Python backend analyses it with open-source speech models, and the app shows:

- a simple result: **Correct**, **Close** or **Try again**
- the exact sound that went wrong (for example, *TH was pronounced as T*)
- a short tip on how to fix it

Phonix was built as a university project (Mobile Application Development) using **only free tools, models and hosting**.

> **Disclaimer:** Phonix is a practice and learning tool. It is not a medical device and does not replace a qualified speech-language therapist.

---

## Features

| Area | What you get |
|---|---|
| **Accounts** | Email sign-up and login, with roles: Learner and Parent/Therapist |
| **Practice mode** | See a word, hear the correct audio, record, get a score within seconds |
| **AI feedback** | Correct / Close / Try again, a 0 to 100 score, wrong sounds and tips |
| **Sound lessons** | Groups for th, r, s/sh, ch, v/w and k/g with tongue and lip tips |
| **Listen and compare** | Play the correct pronunciation, then your own recording |
| **Adaptive difficulty** | Weak sounds appear more often; level rises as accuracy improves |
| **Game mode** | Points, daily streaks, levels, badges and a mascot |
| **Progress tracking** | Accuracy over time, strongest and weakest sounds |
| **Dashboard (2 screens)** | Overview and sound-by-sound breakdown for parents or therapists |
| **Reminders** | Local daily practice notifications |
| **Offline support** | Lessons and history work offline; only scoring needs internet |
| **Animations** | React Native Reanimated |

---

## How It Works

```
┌───────────────┐   1. record (≤5 s, 16 kHz mono)   ┌──────────────────────┐
│  Phonix app   │ ────────────────────────────────▶ │   FastAPI backend    │
│ (React Native)│     audio + target word (HTTPS)   │                      │
│               │                                   │ 2. Whisper → text    │
│               │                                   │ 3. wav2vec2 → sounds │
│               │                                   │ 4. CMU dict → target │
│               │ ◀──────────────────────────────── │ 5. align + score     │
└──────┬────────┘   6. score, label, mistakes, tip  └──────────────────────┘
       │
       │ 7. save attempt
       ▼
┌───────────────┐
│   Firebase    │  Auth + Firestore (users, attempts, progress, links)
└───────────────┘
```

Because the target word is known, the task is a **match check**, not open speech recognition. That is what keeps accuracy high with free models.

---

## Tech Stack

### Mobile app
| Purpose | Tool |
|---|---|
| Framework | React Native with Expo, TypeScript |
| Styling | NativeWind (Tailwind CSS for React Native) |
| Navigation | Expo Router |
| Audio | `expo-audio`, `expo-speech` (text-to-speech) |
| Animation | React Native Reanimated |
| Charts | `react-native-chart-kit` |
| State | Zustand |
| Local storage | AsyncStorage, `expo-sqlite` |
| Notifications | `expo-notifications` |
| Icons and fonts | `lucide-react-native`, Garet, Poppins, Dafora |

### Backend
| Purpose | Tool |
|---|---|
| API | Python 3, FastAPI, Uvicorn |
| Speech to text | Whisper (via `faster-whisper`) |
| Phoneme recognition | wav2vec2 phoneme model from Hugging Face |
| Expected phonemes | CMU Pronouncing Dictionary (`nltk`, `g2p_en`), `phonemizer` + eSpeak NG |
| Comparison | Edit distance (`rapidfuzz`) |
| Audio processing | `librosa`, `soundfile`, FFmpeg |

### Cloud
| Purpose | Tool |
|---|---|
| Auth and database | Firebase Authentication and Firestore (Spark plan) |
| Hosting | Hugging Face Spaces or Render (free tier) |

> Free-tier limits change over time. Check each provider's pricing page before relying on them.

---

## Project Structure

```
phonix/
├── mobile/                      # React Native (Expo) app
│   ├── app/                     # Expo Router screens
│   │   ├── _layout.tsx
│   │   ├── index.tsx
│   │   ├── (auth)/              # onboarding, login, signup
│   │   ├── (tabs)/              # home, lessons, progress, rewards, profile
│   │   ├── lesson/[soundId].tsx
│   │   ├── practice/[wordId].tsx
│   │   ├── result/[attemptId].tsx
│   │   ├── dashboard/           # index.tsx (overview), sounds.tsx (breakdown)
│   │   └── settings.tsx
│   ├── src/
│   │   ├── components/          # ui, practice, charts, game
│   │   ├── constants/           # colors.ts, config.ts
│   │   ├── data/                # words.json, sounds.json, tips.json
│   │   ├── hooks/               # useRecorder, useScore
│   │   ├── services/            # api, firebase, audio, notifications, storage
│   │   ├── store/               # Zustand stores
│   │   ├── types/
│   │   └── utils/
│   ├── assets/                  # images, fonts, audio
│   ├── global.css
│   ├── tailwind.config.js
│   ├── babel.config.js
│   ├── metro.config.js
│   ├── app.json
│   ├── eas.json
│   └── .env
│
├── server/                      # FastAPI backend
│   ├── app/
│   │   ├── main.py
│   │   ├── config.py
│   │   ├── api/routes/          # health.py, score.py
│   │   ├── core/model_loader.py
│   │   ├── services/            # audio, transcribe, phonemes, scoring, tips
│   │   ├── models/schemas.py
│   │   └── data/words.json
│   ├── tests/
│   ├── scripts/                 # build_words.py, evaluate.py
│   ├── test_recordings/         # audio + labels.csv (not committed)
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env.example
│
├── firebase/firestore.rules
├── docs/
├── .gitignore
└── README.md
```

---

## Getting Started

### Prerequisites

- **Node.js** (LTS), **Git**, **Python 3.10+**, **VS Code**
- **Expo Go** on your Android phone
- **FFmpeg** and **eSpeak NG** (for the backend)

```bash
# Windows (PowerShell)
winget install Gyan.FFmpeg
winget install eSpeak-NG.eSpeak-NG

# Ubuntu / Linux
sudo apt install ffmpeg espeak-ng

# macOS
brew install ffmpeg espeak-ng
```

Close and reopen your terminal after installing so PATH updates. Verify with `ffmpeg -version`.

### 1. Clone

```bash
git clone https://github.com/<your-username>/phonix.git
cd phonix
```

### 2. Mobile app

```bash
cd mobile
npm install
npx expo install expo-audio expo-speech expo-notifications expo-device expo-constants
npx expo install expo-sqlite expo-file-system expo-haptics expo-font expo-linear-gradient
npx expo install @react-native-async-storage/async-storage
npx expo install react-native-reanimated react-native-worklets react-native-gesture-handler
npx expo install react-native-svg react-native-safe-area-context
npm install firebase zustand axios react-native-chart-kit lucide-react-native
npm install @expo-google-fonts/poppins nativewind
npm install -D tailwindcss@^3.4.17 prettier-plugin-tailwindcss
```

If you cloned a repo that already lists these in `package.json`, `npm install` alone is enough.

Create `mobile/.env` (see [Environment Variables](#environment-variables)), then:

```bash
npx expo start -c
```

Scan the QR code with Expo Go. Your phone and computer must be on the **same Wi-Fi**.

### 3. Backend

```bash
cd server
python -m venv venv

# Windows
venv\Scripts\activate
# Linux / macOS
source venv/bin/activate

pip install torch --index-url https://download.pytorch.org/whl/cpu
pip install -r requirements.txt
python -c "import nltk; nltk.download('cmudict')"
```

Run the server:

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

- Interactive API docs: http://localhost:8000/docs
- Health check: http://localhost:8000/health

The first run downloads the Whisper and wav2vec2 models from Hugging Face. The phoneme model can be around 1 GB, so the first start is slow.

### 4. Connect the app to the backend

Find your computer's local IP (`ipconfig` on Windows, `ifconfig` or `ip a` on Linux/macOS) and set it in `mobile/.env`:

```
EXPO_PUBLIC_API_URL=http://192.168.x.x:8000
```

`localhost` will not work from a physical phone.

---

## Environment Variables

### `mobile/.env`

```env
EXPO_PUBLIC_API_URL=http://192.168.x.x:8000
EXPO_PUBLIC_FIREBASE_API_KEY=your_key
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
EXPO_PUBLIC_FIREBASE_APP_ID=your_app_id
```

Variables prefixed with `EXPO_PUBLIC_` are bundled into the app. Never put secrets there. Firebase web config values are identifiers, not secrets, and are protected by security rules.

### `server/.env`

```env
WHISPER_MODEL=small.en
PHONEME_MODEL=facebook/wav2vec2-lv-60-espeak-cv-ft
MAX_AUDIO_SECONDS=6
ALLOWED_ORIGINS=*

# Windows only, if phonemizer cannot find eSpeak:
# PHONEMIZER_ESPEAK_LIBRARY=C:\Program Files\eSpeak NG\libespeak-ng.dll
```

Any optional LLM API keys (for example, for friendly tips) belong **only** in the server `.env`.

---

## API Reference

### `GET /health`

Used to check that the server is awake (free hosts sleep when idle).

```json
{ "status": "ok", "models_loaded": true }
```

### `POST /score`

`multipart/form-data`

| Field | Type | Description |
|---|---|---|
| `audio` | file | Recording (WAV, M4A or similar, max about 5 seconds) |
| `word_id` | string | ID of the target word, for example `think_01` |

**Response**

```json
{
  "word": "think",
  "transcript": "think",
  "target_phonemes": ["TH", "IH", "NG", "K"],
  "spoken_phonemes": ["T", "IH", "NG", "K"],
  "score": 72,
  "label": "close",
  "mistakes": [
    {
      "expected": "TH",
      "spoken": "T",
      "type": "substitution",
      "tip": "Place the tip of your tongue lightly between your teeth and blow air."
    }
  ],
  "processing_ms": 3100
}
```

`label` is one of `correct`, `close` or `try_again`.

**Errors**

| Code | Meaning |
|---|---|
| 400 | Missing audio, audio too long, or unreadable format |
| 404 | Unknown `word_id` |
| 500 | Model or processing error |

---

## Scoring Logic

1. **Preprocess:** convert to 16 kHz mono and trim silence.
2. **Transcribe:** Whisper converts speech to text. A match with the target word is a strong positive signal.
3. **Recognise sounds:** a wav2vec2 phoneme model outputs the phonemes the learner actually produced.
4. **Expected sounds:** phonemes of the target word come from the CMU Pronouncing Dictionary.
5. **Align:** edit distance finds substitutions, deletions and insertions between expected and spoken phonemes.
6. **Score:** a weighted mix of text match and phoneme similarity, scaled to 0 to 100.
7. **Label:**

| Score | Label | Colour |
|---|---|---|
| 85 to 100 | Correct | Green |
| 60 to 84 | Close | Amber |
| below 60 | Try again | Red |

These thresholds are starting values. They are tuned using the labelled recordings in `server/test_recordings/` (see below).

---

## Data Format

### `words.json`

```json
[
  {
    "id": "think_01",
    "word": "think",
    "sound": "th",
    "level": "easy",
    "phonemes": ["TH", "IH", "NG", "K"],
    "commonMistake": "T or S instead of TH"
  },
  {
    "id": "very_01",
    "word": "very",
    "sound": "v",
    "level": "easy",
    "phonemes": ["V", "EH", "R", "IY"],
    "commonMistake": "W instead of V"
  }
]
```

Generate or refresh phonemes from the CMU dictionary with:

```bash
cd server
python scripts/build_words.py
```

### Firestore collections

| Collection | Main fields |
|---|---|
| `users` | uid, name, email, role, level, points, streak, lastPracticeDate |
| `attempts` | uid, wordId, targetSound, score, label, mistakenPhonemes, timestamp |
| `progress` | uid, soundStats (attempts, correct, accuracy per sound), weeklySummary |
| `links` | parentUid, learnerUid, status (pending / approved) |

---

## Firebase Setup

1. Create a project in the [Firebase console](https://console.firebase.google.com/).
2. Enable **Authentication → Email/Password**.
3. Create a **Firestore** database.
4. Add a **Web app** and copy its config into `mobile/.env`.
5. Deploy rules:

```bash
npm install -g firebase-tools
firebase login
firebase init firestore
firebase deploy --only firestore:rules
```

Example `firebase/firestore.rules` (starting point, review before deploying):

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    function signedIn() { return request.auth != null; }
    function isOwner(uid) { return signedIn() && request.auth.uid == uid; }

    function isLinkedParent(learnerUid) {
      return signedIn() &&
        exists(/databases/$(database)/documents/links/$(request.auth.uid + "_" + learnerUid)) &&
        get(/databases/$(database)/documents/links/$(request.auth.uid + "_" + learnerUid)).data.status == "approved";
    }

    match /users/{uid} {
      allow read: if isOwner(uid) || isLinkedParent(uid);
      allow write: if isOwner(uid);
    }

    match /attempts/{attemptId} {
      allow create: if signedIn() && request.resource.data.uid == request.auth.uid;
      allow read: if signedIn() &&
        (resource.data.uid == request.auth.uid || isLinkedParent(resource.data.uid));
    }

    match /progress/{uid} {
      allow read: if isOwner(uid) || isLinkedParent(uid);
      allow write: if isOwner(uid);
    }

    match /links/{linkId} {
      allow read, write: if signedIn();   // tighten before release
    }
  }
}
```

---

## Design System

The current palette supersedes earlier Part B or phase instructions that mention teal.

| Token | Hex / value | Use |
|---|---|---|
| `bg` | `#E6FDED` | Screen, splash, status and root backgrounds |
| `primary` | `#6A51FF` | Primary actions, links, charts and progress |
| `ink` | `#000000` | Essential text and icons |
| `soft` | `#6A51FF` at 40% opacity | Decorative borders, dividers, inactive states and tracks |
| `onPrimary` | `#FFFFFF` | Text/icons on primary fills; change this token to update them together |
| `correct` | `#15803D` | Correct result and its icon |
| `close` | `#B45309` | Close result and its icon |
| `error` | `#B91C1C` | Try again result and its icon |

`soft` is `primary` with Tailwind opacity modifiers (for example `border-soft/40`). Where alpha is unavailable, the flat equivalent is `#B4B8F4`. Result colours have at least 4.5:1 contrast on `bg`; each result always has an icon and text.

| Font | Use |
|---|---|
| Garet Book (`Garet`) | Default for body, titles, buttons, inputs, navigation, charts and status/error text. One weight only; do not set `fontWeight`. |
| Poppins SemiBold (`Poppins_600SemiBold`) | Subheadings only: section, card and list-item titles. |
| Dafora (`Dafora`) | Display text only, 32 px or larger: active onboarding headline, session-summary headline and one friendly empty-state headline. |

Body text is at least 15 px, captions at least 14 px, with comfortable line height. `DAFORA_FAUX_BOLD` in `AppText.tsx` is `false`; set it to `true` only to compare faux-bold Dafora on-device. There is at most one Dafora display on each screen.

Cards use a transparent fill, a 1.5 px `soft/40` border and a 20–24 px radius without shadows. Primary buttons use `primary` / `onPrimary`; secondary buttons use a transparent fill and `primary/40` border. Inputs use a soft border and primary focus border. Touch targets are at least 48 px. Dark mode is disabled.

No eyebrows, pagination/status/bullet dots, bullet separators, Lottie animations, gradients or shadows. Use icons plus text for status and result states. Existing Reanimated animations and reduce-motion handling remain.

Fonts are loaded from `mobile/assets/fonts/`; the font directory is ignored by Git pending redistribution rights. The supplied Garet Book files had no licence text or source URL, so confirm permission with the original Garet vendor before use or redistribution; install the appropriately licensed file as `mobile/assets/fonts/Garet-Book.ttf`. Dafora's included demo licence is personal-use only; obtain an appropriate license from [Slideshootype's Dafora page](https://slideshootype.com/dafora-sans-serif-font/) before redistribution or commercial use, then place `Dafora.ttf` at `mobile/assets/fonts/Dafora.ttf`.

Font credits: Garet (Garet Book) and Dafora by Slideshootype. Check both font licences before distribution or commercial use.

---

## Testing and Evaluation

### Automated tests

```bash
# Backend
cd server
pytest

# Mobile
cd mobile
npx tsc --noEmit
npx expo-doctor
```

### Accuracy evaluation

1. Record 20 to 30 or more samples from several speakers, including **correct** and **deliberately wrong** attempts.
2. Put audio files in `server/test_recordings/` and list the human labels in `labels.csv`:

```csv
file,word_id,human_label
ali_think_correct.wav,think_01,correct
ali_think_wrong.wav,think_01,try_again
```

3. Run:

```bash
python scripts/evaluate.py
```

4. Report accuracy, false accepts and false rejects, and tune thresholds in `scoring.py`.

| Metric | Target |
|---|---|
| Agreement with human labels | 80% or higher |
| Response time | about 3 to 5 seconds |
| App cold start | under 3 seconds |
| First practice by a new user | under 1 minute |

> Do **not** commit `test_recordings/`. It contains people's voices.

---

## Building the APK

```bash
npm install -g eas-cli
eas login
eas build:configure
```

In `mobile/eas.json`, make the preview profile build an APK:

```json
{
  "build": {
    "preview": {
      "distribution": "internal",
      "android": { "buildType": "apk" }
    },
    "development": {
      "developmentClient": true,
      "distribution": "internal"
    }
  }
}
```

```bash
eas build -p android --profile preview
```

Some native features (notably notifications) are limited in Expo Go. For those, use a development build:

```bash
npx expo install expo-dev-client
eas build -p android --profile development
```

Before building, set `EXPO_PUBLIC_API_URL` to your **deployed** backend URL, not a local IP.

---

## Deploying the Backend

### Hugging Face Spaces (Docker)

1. Create a new Space and choose **Docker**.
2. Push the contents of `server/` (including the `Dockerfile`).
3. Make the app listen on port **7860**, which Spaces expects.

Example `Dockerfile`:

```dockerfile
FROM python:3.10-slim

RUN apt-get update && apt-get install -y ffmpeg espeak-ng && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir torch --index-url https://download.pytorch.org/whl/cpu \
 && pip install --no-cache-dir -r requirements.txt \
 && python -c "import nltk; nltk.download('cmudict')"

COPY . .
EXPOSE 7860
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "7860"]
```

### Notes for free hosting

- Free servers **sleep when idle**. Call `/health` a minute before a demo to wake it, and show a loading state in the app.
- Use small models (`small.en` or `base.en`) to stay within free CPU and memory.
- Keep a local copy of the server on a laptop as a demo backup.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `ffmpeg` is not recognised | Close and reopen the terminal after installing; check PATH |
| Phone cannot reach the server | Same Wi-Fi? Server started with `--host 0.0.0.0`? Use the laptop IP, not `localhost`; allow Python through Windows Firewall |
| Tailwind classes do nothing | Check `babel.config.js`, `metro.config.js`, `global.css` import in `app/_layout.tsx`, then run `npx expo start -c` |
| NativeWind and Tailwind version errors | Use Tailwind v3 (`tailwindcss@^3.4.17`) with NativeWind v4; confirm on the NativeWind docs |
| `phonemizer` cannot find eSpeak (Windows) | Set `PHONEMIZER_ESPEAK_LIBRARY` to the path of `libespeak-ng.dll` |
| Reanimated errors | Make sure `react-native-worklets` is installed and restart with `-c` |
| First request is very slow | Models are loading or downloading; wait, then retry |
| Notifications do not work in Expo Go | Use a development build (`expo-dev-client`) |
| Package version warnings | Install with `npx expo install` so versions match your Expo SDK |
| Out of memory on server | Use a smaller Whisper model or shorter audio |

---

## Roadmap

- [x] Project plan, proposal and design document
- [ ] Expo project, NativeWind, navigation
- [ ] Firebase login and sign-up
- [ ] Record and play audio
- [ ] FastAPI `/health` and `/score` with Whisper
- [ ] Phoneme scoring (wav2vec2 + CMU dictionary)
- [ ] Lessons, tips and adaptive difficulty
- [ ] Game mode (points, streaks, badges)
- [ ] Progress charts and offline cache
- [ ] Parent/Therapist dashboard (2 screens)
- [ ] Animations and UI polish
- [ ] Accuracy evaluation and threshold tuning
- [ ] APK build, report and demo

**Future ideas:** Urdu and other languages, sentence-level scoring, on-device models, therapist web panel, iOS release, mouth-position animations.

---

## Privacy and Ethics

- Voice data, especially from children, is sensitive. Audio is **deleted after scoring** unless the user chooses to keep it.
- Test recordings are collected with consent and used only for evaluation.
- Parent or therapist access requires approval.
- Phonix gives practice feedback only. It does not diagnose speech disorders.
- Open-source models and datasets are used under their licences and credited below.

---

## Limitations

- Accuracy can drop with background noise, very young children's voices or strong accents the models rarely saw.
- Scoring covers a **closed set of English words**, not free speech.
- Scoring needs an internet connection.
- Free hosting is slow after idle periods and has resource limits.
- Results are a practice aid and can be wrong.

---

## Acknowledgements

- [OpenAI Whisper](https://github.com/openai/whisper) and [faster-whisper](https://github.com/SYSTRAN/faster-whisper)
- [wav2vec 2.0](https://arxiv.org/abs/2006.11477) and the Hugging Face phoneme recognition models
- [CMU Pronouncing Dictionary](http://www.speech.cs.cmu.edu/cgi-bin/cmudict)
- [Expo](https://expo.dev/), [React Native](https://reactnative.dev/), [NativeWind](https://www.nativewind.dev/), [Firebase](https://firebase.google.com/), [FastAPI](https://fastapi.tiangolo.com/)

Please check each model's and dataset's licence before redistributing or using it commercially.

---

## License

This project is for educational purposes. Add your preferred licence (for example, MIT) as a `LICENSE` file before making the repository public.

---

<div align="center">

Made with care for learners who just want to be understood.

**Phonix** · Practice. Speak. Improve.

</div>

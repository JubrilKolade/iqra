# Iqra 🕌

> Shazam for the Quran — Audio fingerprint-based recitation identification with word-by-word breakdown.

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                   React Native App (Expo)                │
│                                                          │
│  [Mic] → record 8s PCM audio → FFT → Constellation      │
│       → fingerprint hashes → POST /identify              │
└──────────────────────┬──────────────────────────────────┘
                       │ HTTPS
┌──────────────────────▼──────────────────────────────────┐
│              Python FastAPI Backend                      │
│                                                          │
│  /identify  →  hash lookup in PostgreSQL                 │
│             →  return surah + ayah + offset              │
│  /verse/:key → quran.com proxy (words, translation)      │
└──────────────────────┬──────────────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────────────┐
│                PostgreSQL Database                       │
│                                                          │
│  fingerprints(hash, surah, ayah, time_offset)           │
│  verses(key, arabic, transliteration, translation)      │
│  words(verse_key, position, arabic, trans, meaning)     │
└─────────────────────────────────────────────────────────┘
```

---

## How Audio Fingerprinting Works

This uses the **Shazam algorithm** (Wang 2003) adapted for Quran audio:

1. **Record** 8 seconds of audio (16kHz mono PCM)
2. **FFT** into time-frequency spectrogram (512 window, 50% overlap)  
3. **Peak extraction** — find local maxima in each frequency band
4. **Constellation map** — sparse set of (time, frequency) peaks
5. **Pair peaks** → combinatorial hashing: `hash = (f1, f2, Δt)`
6. **Lookup** hashes in DB → find surah/ayah with most hash matches
7. **Return** matched verse with confidence score

---

## Project Structure

```
quran-listen/
├── app/                        # React Native (Expo)
│   ├── screens/
│   │   ├── HomeScreen.tsx
│   │   ├── ListeningScreen.tsx
│   │   └── ResultScreen.tsx
│   ├── components/
│   │   ├── MicButton.tsx
│   │   ├── WaveformVisualizer.tsx
│   │   ├── AyahCard.tsx
│   │   ├── WordByWord.tsx
│   │   └── SurahHeader.tsx
│   ├── services/
│   │   ├── audioFingerprint.ts   # FFT + peak extraction (client-side)
│   │   └── api.ts                # Backend API calls
│   ├── hooks/
│   │   ├── useAudioRecorder.ts
│   │   └── useFingerprint.ts
│   └── utils/
│       └── fft.ts                # Pure JS FFT implementation
│
├── backend/                     # Python FastAPI
│   ├── api/
│   │   ├── main.py
│   │   ├── routes/
│   │   │   ├── identify.py
│   │   │   └── verses.py
│   │   └── models.py
│   ├── scripts/
│   │   ├── ingest_audio.py      # Download + fingerprint all Quran audio
│   │   └── build_database.py
│   ├── db/
│   │   └── schema.sql
│   └── requirements.txt
│
└── README.md
```

---

## Setup Guide

### Backend

```bash
cd backend
pip install -r requirements.txt

# Set up PostgreSQL
createdb quran_listen
psql quran_listen < db/schema.sql

# Ingest Quran audio (downloads ~3GB of recitations)
python scripts/ingest_audio.py --reciter mishary --surahs all

# Start API
uvicorn api.main:app --reload --port 8000
```

### App

```bash
cd app
npm install
npx expo start
```

Set `API_BASE_URL` in `services/api.ts` to your backend URL.

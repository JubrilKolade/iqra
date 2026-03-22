# Iqrā Backend (FastAPI)

This is the backend service for the **Iqrā** mobile application. It provides an audio fingerprint-based search engine for the Quran, enabling "Shazam-like" identification of recited verses.

## 🚀 Features

- **Audio Fingerprinting**: Core matching algorithm for identifying Quranic recitations from short audio clips.
- **FastAPI Core**: High-performance asynchronous API powered by Python.
- **PostgreSQL Persistence**: Efficient storage and retrieval of fingerprints, verses, and word-by-word translations.
- **Quranic Data Proxy**: Provides verse translations, transliterations, and audio URLs.
- **Containerized**: Fully Docker-ready for development and production.

---

## 🛠️ Technology Stack

- **Framework**: [FastAPI](https://fastapi.tiangolo.com/)
- **Database**: [PostgreSQL](https://www.postgresql.org/) (via `asyncpg` and `databases`)
- **Audio Processing**: `numpy`, `scipy` (for fingerprinting)
- **Deployment**: `Docker`, `Uvicorn`

---

## ⚙️ Setup & Installation

### 1. Prerequisites
- Python 3.10+
- PostgreSQL (or Docker)
- FFmpeg (for audio ingestion)

### 2. Local Setup
1. Create a virtual environment:
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```
2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Set environment variables:
   ```bash
   # Create a .env file or export directly
   export DATABASE_URL="postgresql://user:password@localhost/quran_listen"
   ```

### 3. Docker (Recommended)
Launch the API and Database together:
```bash
docker-compose up -d --build
```

---

## 🗄️ Database Setup

The database requires a schema and initial data (verses, reciters, and fingerprints).

1. **Initialize Schema**:
   Apply [schema.sql](db/schema.sql) to your PostgreSQL database.
   ```bash
   psql $DATABASE_URL -f db/schema.sql
   ```

2. **Fetch Quranic Data**:
   Populate the `verses` and `words` tables using the quran.com API.
   ```bash
   python scripts/build_database.py
   ```

3. **Ingest Audio Fingerprints**:
   Use the ingestion scripts to process MP3 files and populate the `fingerprints` table.
   ```bash
   python scripts/ingest_audio.py --dir /path/to/mp3s --reciter 1
   ```

---

## 📡 API Endpoints

### 🔍 Identification
- **`POST /api/v1/identify`**
  - **Body**: `{ "hashes": [[hash_int, time_offset_sec], ...], "reciter_id": optional_int }`
  - **Returns**: Best matching surah/ayah with confidence score and verse metadata.
  - **Algorithm**: Uses a combinatorial hashing approach (similar to Shazam) to find the best alignment between the query clip and the database fingerprints.

### 📖 Quranic Content
- **`GET /api/v1/surah/{surah_number}`**: Get all verses for a specific Surah (1–114). Returns Uthmani text, translation, and transliteration.
- **`GET /api/v1/verse/{surah}/{ayah}`**: Get details for a specific Ayah, including word-by-word Arabic, transliteration, and English meanings.
- **`GET /api/v1/verse/{surah}/{ayah}/context`**: Get the matched Ayah plus surrounding verses (useful for the "Continue Reading" feature).
  - Query Params: `before` (default 1), `after` (default 2).

### 🏥 Health Check
- **`GET /health`**: Simple status check for the API.

---

## 🏗️ Project Structure

```text
backend/
├── api/                # FastAPI application core
│   ├── routes/         # API endpoint definitions
│   ├── config.py       # Configuration and env variables
│   └── main.py         # Entry point
├── db/                 # Database schema and migrations
├── scripts/            # Data ingestion and fingerprinting scripts
├── Dockerfile          # Production container build
└── docker-compose.yml  # Local dev environment orchestration
```

---

## 📝 License
This project is licensed under the MIT License.

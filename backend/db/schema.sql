-- Iqra Database Schema
-- PostgreSQL 14+

-- ─────────────────────────────────────────
-- FINGERPRINTS TABLE (core of the system)
-- Each row = one combinatorial hash from a known audio segment
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS fingerprints (
    id            BIGSERIAL PRIMARY KEY,
    hash          BIGINT        NOT NULL,   -- 32-bit combinatorial hash
    surah         SMALLINT      NOT NULL,   -- 1–114
    ayah          SMALLINT      NOT NULL,   -- 1–N
    time_offset   REAL          NOT NULL,   -- seconds into the ayah where this hash appears
    reciter_id    SMALLINT      NOT NULL DEFAULT 1
);

-- Hash lookups need to be lightning fast
CREATE INDEX idx_fingerprints_hash ON fingerprints(hash);
CREATE INDEX idx_fingerprints_surah_ayah ON fingerprints(surah, ayah);

-- ─────────────────────────────────────────
-- RECITERS
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS reciters (
    id            SERIAL PRIMARY KEY,
    name_english  TEXT NOT NULL,
    name_arabic   TEXT,
    audio_base_url TEXT NOT NULL  -- e.g. https://cdn.islamic.network/quran/audio/128/ar.alafasy/
);

INSERT INTO reciters (name_english, name_arabic, audio_base_url) VALUES
  ('Mishary Al-Afasy',   'مشاري العفاسي',   'https://cdn.islamic.network/quran/audio/128/ar.alafasy/'),
  ('Abdul Basit',        'عبد الباسط',       'https://cdn.islamic.network/quran/audio/128/ar.abdulbasitmurattal/'),
  ('Saad Al-Ghamdi',     'سعد الغامدي',      'https://cdn.islamic.network/quran/audio/128/ar.saoodshuraym/'),
  ('Mahmoud Khalil',     'محمود خليل الحصري','https://cdn.islamic.network/quran/audio/128/ar.husary/');

-- ─────────────────────────────────────────
-- VERSES (cached from quran.com API)
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS verses (
    surah             SMALLINT NOT NULL,
    ayah              SMALLINT NOT NULL,
    verse_key         TEXT     NOT NULL,   -- e.g. "1:1"
    text_uthmani      TEXT     NOT NULL,   -- Arabic (Uthmani script)
    text_transliteration TEXT,
    translation_en    TEXT,                -- Saheeh International
    surah_name_arabic TEXT,
    surah_name_english TEXT,
    surah_name_meaning TEXT,
    juz               SMALLINT,
    page              SMALLINT,
    PRIMARY KEY (surah, ayah)
);

CREATE INDEX idx_verses_key ON verses(verse_key);

-- ─────────────────────────────────────────
-- WORDS (word-by-word, cached from quran.com)
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS words (
    surah         SMALLINT NOT NULL,
    ayah          SMALLINT NOT NULL,
    position      SMALLINT NOT NULL,       -- word order within ayah
    text_uthmani  TEXT     NOT NULL,       -- Arabic word
    transliteration TEXT,
    translation   TEXT,                    -- word meaning in English
    char_type     TEXT DEFAULT 'word',     -- 'word' | 'end' (ayah marker)
    PRIMARY KEY (surah, ayah, position)
);

-- ─────────────────────────────────────────
-- MATCH LOG (analytics / debugging)
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS match_log (
    id            BIGSERIAL PRIMARY KEY,
    matched_surah SMALLINT,
    matched_ayah  SMALLINT,
    confidence    REAL,
    hash_count    INTEGER,
    query_hashes  INTEGER,
    created_at    TIMESTAMPTZ DEFAULT now()
);

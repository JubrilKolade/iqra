#!/usr/bin/env python3
"""
build_database.py
─────────────────
Fetches all verse text, transliteration, translation, and word-by-word
data from the quran.com v4 API and populates the database.

Run this BEFORE ingest_audio.py so verse metadata exists.

Usage:
    python build_database.py
"""

import os
import time
import logging
import urllib.request
import json
import psycopg2

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
log = logging.getLogger(__name__)

DB_URL = os.getenv("DATABASE_URL", "postgresql://localhost/quran_listen")
QURAN_API = "https://api.quran.com/api/v4"
TRANSLATION_ID = 131  # Saheeh International (English)

SURAH_INFO = {
    1: ("الفاتحة", "Al-Fatiha", "The Opening"),
    2: ("البقرة", "Al-Baqarah", "The Cow"),
    3: ("آل عمران", "Ali 'Imran", "Family of Imran"),
    # ... add all 114 — they'll be fetched from the API
}


def fetch_json(url: str, retries=3) -> dict:
    headers = {"User-Agent": "Iqra/1.0", "Accept": "application/json"}
    req = urllib.request.Request(url, headers=headers)
    for attempt in range(retries):
        try:
            with urllib.request.urlopen(req, timeout=15) as resp:
                return json.loads(resp.read())
        except Exception as e:
            if attempt == retries - 1:
                raise
            log.warning(f"Retry {attempt+1} for {url}: {e}")
            time.sleep(2 ** attempt)


def fetch_surah_list() -> list[dict]:
    """Fetch all 114 surah metadata."""
    data = fetch_json(f"{QURAN_API}/chapters?language=en")
    return data["chapters"]


def fetch_verses_page(surah: int, page: int = 1) -> dict:
    """Fetch one page of verses with words and translations."""
    url = (
        f"{QURAN_API}/verses/by_chapter/{surah}"
        f"?language=en"
        f"&words=true"
        f"&word_fields=text_uthmani,transliteration,translation"
        f"&translations={TRANSLATION_ID}"
        f"&per_page=50"
        f"&page={page}"
    )
    return fetch_json(url)


def populate_surahs(conn, surahs: list[dict]):
    """Cache surah metadata — used when rendering results."""
    with conn.cursor() as cur:
        for s in surahs:
            cur.execute("""
                INSERT INTO verses (surah, ayah, verse_key, text_uthmani, surah_name_arabic,
                                    surah_name_english, surah_name_meaning, juz)
                SELECT %s, 0, %s, '', %s, %s, %s, 0
                WHERE NOT EXISTS (
                    SELECT 1 FROM verses WHERE surah=%s AND ayah=0
                )
            """, (
                s["id"], f"{s['id']}:0",
                s["name_arabic"], s["name_simple"],
                s.get("translated_name", {}).get("name", ""),
                s["id"],
            ))
    conn.commit()


def populate_verses_and_words(conn, surah: int, surah_meta: dict):
    page = 1
    total_verses = 0
    total_words = 0

    while True:
        data = fetch_verses_page(surah, page)
        verses = data.get("verses", [])
        if not verses:
            break

        for v in verses:
            verse_key = v["verse_key"]
            ayah_num = v["verse_number"]
            arabic = v.get("text_uthmani", "")

            # Get translation
            translation_en = ""
            for t in v.get("translations", []):
                translation_en = t.get("text", "")
                # Strip HTML tags if any
                import re
                translation_en = re.sub(r'<[^>]+>', '', translation_en)
                break

            # Get transliteration from words
            words = v.get("words", [])
            transliteration_parts = []
            for w in words:
                trans = w.get("transliteration", {})
                if isinstance(trans, dict):
                    t = trans.get("text", "")
                else:
                    t = str(trans) if trans else ""
                if t and w.get("char_type_name") == "word":
                    transliteration_parts.append(t)
            transliteration = " ".join(transliteration_parts)

            with conn.cursor() as cur:
                cur.execute("""
                    INSERT INTO verses (
                        surah, ayah, verse_key, text_uthmani,
                        text_transliteration, translation_en,
                        surah_name_arabic, surah_name_english, surah_name_meaning,
                        juz, page
                    ) VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
                    ON CONFLICT (surah, ayah) DO UPDATE SET
                        text_uthmani = EXCLUDED.text_uthmani,
                        text_transliteration = EXCLUDED.text_transliteration,
                        translation_en = EXCLUDED.translation_en
                """, (
                    surah, ayah_num, verse_key, arabic,
                    transliteration, translation_en,
                    surah_meta.get("name_arabic", ""),
                    surah_meta.get("name_simple", ""),
                    surah_meta.get("translated_name", {}).get("name", ""),
                    v.get("juz_number", 0),
                    v.get("page_number", 0),
                ))
                total_verses += 1

                # Insert words
                for pos, w in enumerate(words, start=1):
                    char_type = w.get("char_type_name", "word")
                    if char_type == "end":
                        continue
                    w_arabic = w.get("text_uthmani", "")
                    w_trans_obj = w.get("transliteration", {})
                    w_trans = w_trans_obj.get("text", "") if isinstance(w_trans_obj, dict) else ""
                    w_meaning = w.get("translation", {}).get("text", "") if isinstance(w.get("translation"), dict) else ""

                    cur.execute("""
                        INSERT INTO words (surah, ayah, position, text_uthmani, transliteration, translation, char_type)
                        VALUES (%s,%s,%s,%s,%s,%s,%s)
                        ON CONFLICT (surah, ayah, position) DO NOTHING
                    """, (surah, ayah_num, pos, w_arabic, w_trans, w_meaning, char_type))
                    total_words += 1

        conn.commit()
        log.info(f"  Surah {surah} page {page}: {len(verses)} verses")

        pagination = data.get("pagination", {})
        if page >= pagination.get("total_pages", 1):
            break
        page += 1
        time.sleep(0.3)  # rate limit respect

    return total_verses, total_words


def main():
    conn = psycopg2.connect(DB_URL)
    log.info("Fetching surah list...")
    surahs = fetch_surah_list()
    surah_map = {s["id"]: s for s in surahs}

    log.info(f"Found {len(surahs)} surahs. Populating verses and words...")

    total_v = 0
    total_w = 0

    for s in surahs:
        sid = s["id"]
        log.info(f"Processing Surah {sid}: {s['name_simple']}")
        v, w = populate_verses_and_words(conn, sid, s)
        total_v += v
        total_w += w
        time.sleep(0.5)

    conn.close()
    log.info(f"\n✅ Done. {total_v} verses, {total_w} words populated.")


if __name__ == "__main__":
    main()

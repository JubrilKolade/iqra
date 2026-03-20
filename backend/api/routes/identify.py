"""
identify.py — Core fingerprint matching route

POST /api/v1/identify
Body: { "hashes": [[hash_int, time_offset_sec], ...] }
Returns: best matching surah:ayah with confidence score
"""

from fastapi import APIRouter, Request, HTTPException
from pydantic import BaseModel
from typing import Optional
from collections import defaultdict

router = APIRouter()


class FingerprintRequest(BaseModel):
    hashes: list[tuple[int, float]]   # list of [hash, time_offset]
    reciter_id: Optional[int] = None  # None = search all reciters


class MatchResult(BaseModel):
    surah: int
    ayah: int
    verse_key: str
    confidence: float            # 0–100
    matched_hashes: int
    query_hashes: int
    time_offset: float           # estimated position in the ayah (seconds)
    surah_name_english: str
    surah_name_arabic: str
    surah_name_meaning: str
    text_uthmani: str
    text_transliteration: str
    translation_en: str
    juz: int
    words: list[dict]


class IdentifyResponse(BaseModel):
    matched: bool
    result: Optional[MatchResult] = None
    message: str = ""


# ─── Matching algorithm ───────────────────────────────────────────────────────

async def match_fingerprints(db, query_hashes: list[tuple[int, float]], reciter_id: Optional[int]) -> Optional[dict]:
    """
    Core Shazam matching algorithm.
    
    For each query hash:
      1. Look up all DB entries with that hash value
      2. Compute Δt = db_time_offset - query_time_offset  (alignment offset)
      3. Bin by (surah, ayah, Δt)
      4. The bin with the most votes = best match
    
    Returns the best matching (surah, ayah, confidence) or None.
    """
    if not query_hashes:
        return None

    hash_values = [int(h) for h, _ in query_hashes]
    query_time_map = {int(h): t for h, t in query_hashes}

    # Build parameterized query
    placeholders = ",".join([f":{i}" for i in range(len(hash_values))])
    
    if reciter_id:
        sql = f"""
            SELECT hash, surah, ayah, time_offset, reciter_id
            FROM fingerprints
            WHERE hash = ANY(:hashes) AND reciter_id = :reciter_id
            LIMIT 50000
        """
        rows = await db.fetch_all(
            sql,
            values={"hashes": hash_values, "reciter_id": reciter_id}
        )
    else:
        sql = """
            SELECT hash, surah, ayah, time_offset, reciter_id
            FROM fingerprints
            WHERE hash = ANY(:hashes)
            LIMIT 50000
        """
        rows = await db.fetch_all(sql, values={"hashes": hash_values})

    if not rows:
        return None

    # Vote accumulator: (surah, ayah) -> {delta_t_bin -> count}
    # delta_t binned to 0.5s resolution
    votes: dict[tuple, defaultdict] = defaultdict(lambda: defaultdict(int))

    for row in rows:
        h = row["hash"]
        surah = row["surah"]
        ayah = row["ayah"]
        db_time = row["time_offset"]
        query_time = query_time_map.get(h, 0)

        # Alignment offset — how much query is shifted relative to DB recording
        delta_t = round((db_time - query_time) / 0.5) * 0.5
        votes[(surah, ayah)][delta_t] += 1

    # Find peak vote bin per (surah, ayah)
    best_match = None
    best_count = 0
    best_delta = 0.0

    for (surah, ayah), delta_bins in votes.items():
        peak_delta = max(delta_bins, key=delta_bins.get)
        peak_count = delta_bins[peak_delta]
        if peak_count > best_count:
            best_count = peak_count
            best_match = (surah, ayah)
            best_delta = peak_delta

    if best_match is None or best_count < 5:
        return None

    surah, ayah = best_match
    # Confidence: ratio of matched hashes to query hashes, scaled
    confidence = min(100.0, (best_count / max(len(query_hashes), 1)) * 300)

    return {
        "surah": surah,
        "ayah": ayah,
        "matched_hashes": best_count,
        "confidence": round(confidence, 1),
        "time_offset": max(0.0, best_delta),
    }


async def fetch_verse_detail(db, surah: int, ayah: int) -> Optional[dict]:
    verse = await db.fetch_one(
        "SELECT * FROM verses WHERE surah=:s AND ayah=:a",
        values={"s": surah, "a": ayah}
    )
    if not verse:
        return None

    words = await db.fetch_all(
        "SELECT * FROM words WHERE surah=:s AND ayah=:a ORDER BY position",
        values={"s": surah, "a": ayah}
    )

    return {
        **dict(verse),
        "words": [dict(w) for w in words],
    }


# ─── Route ────────────────────────────────────────────────────────────────────

@router.post("/identify", response_model=IdentifyResponse)
async def identify_recitation(request: Request, body: FingerprintRequest):
    db = request.app.state.database

    if len(body.hashes) < 10:
        raise HTTPException(status_code=400, detail="Too few fingerprint hashes (min 10)")

    match = await match_fingerprints(db, body.hashes, body.reciter_id)

    if not match:
        # Log failed match for analysis
        await db.execute(
            "INSERT INTO match_log (confidence, hash_count, query_hashes) VALUES (0, 0, :qh)",
            values={"qh": len(body.hashes)}
        )
        return IdentifyResponse(matched=False, message="No match found. Try holding device closer to speaker.")

    # Fetch full verse details
    detail = await fetch_verse_detail(db, match["surah"], match["ayah"])

    if not detail:
        return IdentifyResponse(matched=False, message="Match found but verse data unavailable.")

    # Log match
    await db.execute(
        "INSERT INTO match_log (matched_surah, matched_ayah, confidence, hash_count, query_hashes) "
        "VALUES (:s, :a, :c, :h, :qh)",
        values={
            "s": match["surah"], "a": match["ayah"],
            "c": match["confidence"], "h": match["matched_hashes"],
            "qh": len(body.hashes)
        }
    )

    return IdentifyResponse(
        matched=True,
        result=MatchResult(
            surah=match["surah"],
            ayah=match["ayah"],
            verse_key=detail["verse_key"],
            confidence=match["confidence"],
            matched_hashes=match["matched_hashes"],
            query_hashes=len(body.hashes),
            time_offset=match["time_offset"],
            surah_name_english=detail["surah_name_english"] or "",
            surah_name_arabic=detail["surah_name_arabic"] or "",
            surah_name_meaning=detail["surah_name_meaning"] or "",
            text_uthmani=detail["text_uthmani"] or "",
            text_transliteration=detail["text_transliteration"] or "",
            translation_en=detail["translation_en"] or "",
            juz=detail["juz"] or 0,
            words=detail["words"],
        )
    )

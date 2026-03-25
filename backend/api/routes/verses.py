"""
verses.py — Verse lookup routes
"""

from fastapi import APIRouter, Request, HTTPException

router = APIRouter()


@router.get("/verse/{surah}/{ayah}")
async def get_verse(request: Request, surah: int, ayah: int):
    db = request.app.state.database
    verse = await db.fetch_one(
        "SELECT * FROM verses WHERE surah=:s AND ayah=:a",
        values={"s": surah, "a": ayah}
    )
    if not verse:
        raise HTTPException(status_code=404, detail="Verse not found")
    words = await db.fetch_all(
        "SELECT * FROM words WHERE surah=:s AND ayah=:a ORDER BY position",
        values={"s": surah, "a": ayah}
    )
    return {**dict(verse), "words": [dict(w) for w in words]}


@router.get("/surah/{surah}")
async def get_surah(request: Request, surah: int):
    db = request.app.state.database
    verses = await db.fetch_all(
        "SELECT surah, ayah, verse_key, text_uthmani, text_transliteration, translation_en "
        "FROM verses WHERE surah=:s AND ayah > 0 ORDER BY ayah",
        values={"s": surah}
    )
    if not verses:
        raise HTTPException(status_code=404, detail="Surah not found")
    return {"surah": surah, "verses": [dict(v) for v in verses]}


@router.get("/verse/{surah}/{ayah}/context")
async def get_verse_context(request: Request, surah: int, ayah: int, before: int = 1, after: int = 2):
    """Return the matched ayah plus surrounding context."""
    db = request.app.state.database
    ayah_from = max(1, ayah - before)
    ayah_to = ayah + after
    verses = await db.fetch_all(
        "SELECT * FROM verses WHERE surah=:s AND ayah BETWEEN :a1 AND :a2 ORDER BY ayah",
        values={"s": surah, "a1": ayah_from, "a2": ayah_to}
    )
    result = []
    for v in verses:
        words = await db.fetch_all(
            "SELECT * FROM words WHERE surah=:s AND ayah=:a ORDER BY position",
            values={"s": surah, "a": v["ayah"]}
        )
        result.append({**dict(v), "words": [dict(w) for w in words], "is_match": v["ayah"] == ayah})
    return {"context": result}


@router.get("/search")
async def search_verses(request: Request, q: str, limit: int = 20):
    """Deep search across Arabic text and English translations."""
    db = request.app.state.database
    # Simple ILIKE search for both Arabic and English
    # In production, you'd use PostgreSQL Full Text Search (tsvector)
    query = f"%{q}%"
    verses = await db.fetch_all(
        "SELECT surah, ayah, verse_key, text_uthmani, text_transliteration, translation_en, "
        "surah_name_english as surah_name "
        "FROM verses "
        "WHERE text_uthmani LIKE :q OR translation_en ILIKE :q "
        "AND ayah > 0 "
        "ORDER BY surah, ayah "
        "LIMIT :limit",
        values={"q": query, "limit": limit}
    )
    return {"query": q, "results": [dict(v) for v in verses]}


@router.get("/daily")
async def get_daily_ayah(request: Request):
    """Return a 'Daily Ayah' — randomized but consistent for the same day."""
    db = request.app.state.database
    import datetime
    
    # Use today's date as a seed for consistent randomness per day
    today = datetime.date.today()
    seed = today.year * 1000 + today.month * 100 + today.day
    
    # Fetch a random ayah (using the seed if possible, otherwise simple random)
    # For PostgreSQL, we can use setseed() or a custom order
    sql = """
        SELECT surah, ayah, verse_key, text_uthmani, translation_en, 
               surah_name_english as surah_name
        FROM verses 
        WHERE ayah > 0 
        ORDER BY MD5(verse_key || :seed)
        LIMIT 1
    """
    row = await db.fetch_one(sql, values={"seed": str(seed)})
    if not row:
        raise HTTPException(status_code=404, detail="No verses found")
    return dict(row)

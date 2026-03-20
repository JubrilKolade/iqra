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

#!/usr/bin/env python3
"""
ingest_audio.py
───────────────
Downloads Quran audio files and builds the fingerprint database.

Usage:
    python ingest_audio.py --reciter mishary --surahs all
    python ingest_audio.py --reciter mishary --surahs 1-10
    python ingest_audio.py --reciter mishary --surahs 1,2,3

This script:
1. Downloads MP3 files from cdn.islamic.network
2. Converts to 16kHz mono PCM via ffmpeg
3. Runs the Shazam-style fingerprinting algorithm
4. Inserts hashes into PostgreSQL
"""

import os
import sys
import argparse
import hashlib
import struct
import time
import logging
import urllib.request
from pathlib import Path
from typing import Generator

import numpy as np
import psycopg2
from scipy.io import wavfile
from scipy.ndimage import maximum_filter
from scipy.signal import spectrogram

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
log = logging.getLogger(__name__)

# ── Config ────────────────────────────────────────────────────────────────────

DB_URL = os.getenv("DATABASE_URL", "postgresql://localhost/quran_listen")
AUDIO_CACHE_DIR = Path("./audio_cache")
AUDIO_CACHE_DIR.mkdir(exist_ok=True)

# Fingerprinting constants (tuned for speech/recitation)
SAMPLE_RATE       = 16000   # 16 kHz mono
FFT_WINDOW        = 2048    # ~128ms window
FFT_OVERLAP       = 1024    # 50% overlap
FREQ_BINS         = 1025    # FFT_WINDOW // 2 + 1
PEAK_NEIGHBORHOOD = 20      # pixels in freq/time for local max filter
FAN_VALUE         = 15      # how many pairs per anchor peak
MAX_HASH_TIME_DELTA = 200   # max time delta in frames between paired peaks
MIN_HASH_TIME_DELTA = 1

# Frequency bands to focus on (Hz) — human voice / Quran recitation range
FREQ_MIN_HZ = 100
FREQ_MAX_HZ = 5000

RECITERS = {
    "mishary":     {"id": 1, "url": "https://cdn.islamic.network/quran/audio/128/ar.alafasy/{number}.mp3"},
    "abdulbasit":  {"id": 2, "url": "https://cdn.islamic.network/quran/audio/128/ar.abdulbasitmurattal/{number}.mp3"},
    "saad":        {"id": 3, "url": "https://cdn.islamic.network/quran/audio/128/ar.saoodshuraym/{number}.mp3"},
    "husary":      {"id": 4, "url": "https://cdn.islamic.network/quran/audio/128/ar.husary/{number}.mp3"},
}

# Surah -> ayah counts (complete list)
SURAH_AYAH_COUNT = [
    0,  # placeholder (1-indexed)
    7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,
    112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,
    59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,
    52,52,44,28,28,20,56,40,31,50,45,33,27,26,30,20,15,21,11,8,8,19,5,8,8,11,
    11,8,3,9,5,4,7,3,6,3,5,4,5,6
]

# ── Audio fingerprinting ───────────────────────────────────────────────────────

def download_audio(surah_number: int, reciter: str) -> Path:
    """Download MP3 for a surah from cdn.islamic.network."""
    url_template = RECITERS[reciter]["url"]
    # The CDN uses a sequential numbering of all ayat (1–6236)
    # But some CDNs use per-surah numbering. This CDN uses global ayah numbers.
    # We'll download per-surah files (some CDNs offer them)
    # For cdn.islamic.network, the path is /{global_ayah_number}.mp3
    url = url_template.format(number=surah_number)
    dest = AUDIO_CACHE_DIR / f"{reciter}_{surah_number:03d}.mp3"
    if dest.exists():
        log.debug(f"Cache hit: {dest}")
        return dest
    log.info(f"Downloading surah {surah_number} from {url}")
    try:
        urllib.request.urlretrieve(url, dest)
    except Exception as e:
        log.error(f"Failed to download {url}: {e}")
        raise
    return dest


def mp3_to_pcm(mp3_path: Path) -> np.ndarray:
    """
    Convert MP3 to 16kHz mono PCM using ffmpeg.
    Returns float32 array normalized to [-1, 1].
    """
    wav_path = mp3_path.with_suffix(".wav")
    cmd = (
        f"ffmpeg -y -i {mp3_path} -ar {SAMPLE_RATE} -ac 1 "
        f"-acodec pcm_s16le {wav_path} -loglevel error"
    )
    ret = os.system(cmd)
    if ret != 0:
        raise RuntimeError(f"ffmpeg failed for {mp3_path}")
    rate, data = wavfile.read(wav_path)
    assert rate == SAMPLE_RATE
    wav_path.unlink()  # cleanup
    return data.astype(np.float32) / 32768.0


def compute_spectrogram(audio: np.ndarray):
    """
    Compute magnitude spectrogram, restricted to voice frequency range.
    Returns (freqs, times, mag_db) where mag_db is log-magnitude.
    """
    freqs, times, Sxx = spectrogram(
        audio,
        fs=SAMPLE_RATE,
        nperseg=FFT_WINDOW,
        noverlap=FFT_OVERLAP,
        window='hann',
    )
    # Restrict to voice range
    freq_mask = (freqs >= FREQ_MIN_HZ) & (freqs <= FREQ_MAX_HZ)
    freqs = freqs[freq_mask]
    Sxx = Sxx[freq_mask, :]

    # Log magnitude (dB), floor at -80
    mag_db = 10 * np.log10(Sxx + 1e-10)
    mag_db = np.maximum(mag_db, -80)
    return freqs, times, mag_db


def extract_peaks(mag_db: np.ndarray) -> list[tuple[int, int]]:
    """
    Find local maxima (constellation map).
    Returns list of (freq_bin, time_frame) tuples.
    """
    # Apply 2D maximum filter to find local peaks
    struct = np.ones((PEAK_NEIGHBORHOOD, PEAK_NEIGHBORHOOD))
    local_max = maximum_filter(mag_db, footprint=struct) == mag_db

    # Threshold: only keep peaks above mean + 1 std
    threshold = mag_db.mean() + mag_db.std()
    above_threshold = mag_db > threshold

    peak_mask = local_max & above_threshold
    freq_idxs, time_idxs = np.where(peak_mask)
    peaks = list(zip(freq_idxs.tolist(), time_idxs.tolist()))
    return peaks


def generate_hashes(peaks: list[tuple[int, int]]) -> Generator[tuple[int, float], None, None]:
    """
    Generate combinatorial hashes from peak pairs.
    Each hash encodes: (anchor_freq, point_freq, time_delta)
    Yields (hash_int, time_offset_seconds)
    """
    # Sort peaks by time
    peaks_sorted = sorted(peaks, key=lambda x: x[1])

    for i, (f1, t1) in enumerate(peaks_sorted):
        for j in range(1, FAN_VALUE + 1):
            if i + j >= len(peaks_sorted):
                break
            f2, t2 = peaks_sorted[i + j]
            dt = t2 - t1
            if dt < MIN_HASH_TIME_DELTA:
                continue
            if dt > MAX_HASH_TIME_DELTA:
                break

            # Pack into 32-bit hash: 10 bits f1, 10 bits f2, 12 bits dt
            h = ((f1 & 0x3FF) << 22) | ((f2 & 0x3FF) << 12) | (dt & 0xFFF)
            # Convert frame index to seconds
            time_sec = t1 * (FFT_WINDOW - FFT_OVERLAP) / SAMPLE_RATE
            yield h, time_sec


def fingerprint_audio(audio: np.ndarray) -> list[tuple[int, float]]:
    """Full pipeline: audio → list of (hash, time_offset)"""
    _, _, mag_db = compute_spectrogram(audio)
    peaks = extract_peaks(mag_db)
    hashes = list(generate_hashes(peaks))
    return hashes


# ── Database ──────────────────────────────────────────────────────────────────

def get_db():
    return psycopg2.connect(DB_URL)


def insert_fingerprints(conn, surah: int, ayah: int, reciter_id: int, hashes: list):
    """Bulk insert fingerprint hashes for one ayah."""
    if not hashes:
        return
    with conn.cursor() as cur:
        args = [
            (h, surah, ayah, t, reciter_id)
            for h, t in hashes
        ]
        cur.executemany(
            "INSERT INTO fingerprints(hash, surah, ayah, time_offset, reciter_id) "
            "VALUES (%s, %s, %s, %s, %s)",
            args
        )
    conn.commit()
    log.debug(f"Inserted {len(hashes)} hashes for {surah}:{ayah}")


# ── Per-ayah audio splitting ──────────────────────────────────────────────────
# Some CDNs provide per-ayah files (alquran.cloud does).
# cdn.islamic.network provides per-surah. We need to split by ayah.
# We'll use a silence-based VAD approach via ffmpeg.

def split_surah_to_ayat(mp3_path: Path, surah: int) -> list[np.ndarray]:
    """
    Split surah audio into per-ayah segments.
    
    Strategy: Use alquran.cloud per-ayah audio directly — this is more reliable
    than trying to split a surah file by silence detection.
    """
    n_ayat = SURAH_AYAH_COUNT[surah]
    ayat_audio = []
    
    for ayah in range(1, n_ayat + 1):
        # Use alquran.cloud per-ayah audio (Mishary Alafasy)
        # Global ayah number = sum of all ayat before this surah + ayah
        global_ayah = sum(SURAH_AYAH_COUNT[1:surah]) + ayah
        url = f"https://cdn.islamic.network/quran/audio/128/ar.alafasy/{global_ayah}.mp3"
        cache_path = AUDIO_CACHE_DIR / f"ayah_{global_ayah:05d}.mp3"
        
        if not cache_path.exists():
            try:
                log.info(f"  Downloading ayah {surah}:{ayah} (global #{global_ayah})")
                urllib.request.urlretrieve(url, cache_path)
                time.sleep(0.1)  # be polite to the CDN
            except Exception as e:
                log.warning(f"  Failed {surah}:{ayah}: {e}")
                ayat_audio.append((ayah, None))
                continue
        
        try:
            audio = mp3_to_pcm(cache_path)
            ayat_audio.append((ayah, audio))
        except Exception as e:
            log.warning(f"  PCM conversion failed {surah}:{ayah}: {e}")
            ayat_audio.append((ayah, None))
    
    return ayat_audio


# ── Main ─────────────────────────────────────────────────────────────────────

def parse_surah_range(s: str) -> list[int]:
    if s == "all":
        return list(range(1, 115))
    if "-" in s:
        a, b = s.split("-")
        return list(range(int(a), int(b) + 1))
    return [int(x) for x in s.split(",")]


def main():
    parser = argparse.ArgumentParser(description="Ingest Quran audio into fingerprint DB")
    parser.add_argument("--reciter", default="mishary", choices=RECITERS.keys())
    parser.add_argument("--surahs", default="1", help="'all', '1-10', or '1,2,3'")
    parser.add_argument("--skip-existing", action="store_true")
    args = parser.parse_args()

    surah_list = parse_surah_range(args.surahs)
    reciter_id = RECITERS[args.reciter]["id"]
    conn = get_db()

    log.info(f"Starting ingestion: {len(surah_list)} surahs, reciter={args.reciter}")

    total_hashes = 0
    total_ayat = 0

    for surah in surah_list:
        n_ayat = SURAH_AYAH_COUNT[surah]
        log.info(f"\n▶ Surah {surah} ({n_ayat} ayat)")

        if args.skip_existing:
            with conn.cursor() as cur:
                cur.execute(
                    "SELECT COUNT(*) FROM fingerprints WHERE surah=%s AND reciter_id=%s",
                    (surah, reciter_id)
                )
                existing = cur.fetchone()[0]
            if existing > 0:
                log.info(f"  Skipping surah {surah} (already has {existing} hashes)")
                continue

        ayat_audio = split_surah_to_ayat(None, surah)

        for ayah, audio in ayat_audio:
            if audio is None:
                log.warning(f"  No audio for {surah}:{ayah}, skipping")
                continue

            try:
                hashes = fingerprint_audio(audio)
                insert_fingerprints(conn, surah, ayah, reciter_id, hashes)
                total_hashes += len(hashes)
                total_ayat += 1
                log.info(f"  ✓ {surah}:{ayah} → {len(hashes)} hashes")
            except Exception as e:
                log.error(f"  ✗ {surah}:{ayah} failed: {e}")

    conn.close()
    log.info(f"\n✅ Done. Ingested {total_ayat} ayat, {total_hashes:,} fingerprint hashes.")


if __name__ == "__main__":
    main()

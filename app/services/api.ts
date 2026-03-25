import { FingerprintHash } from "@/utils/audioFingerprint";
import { Platform } from "react-native";

// On Android emulators, localhost is 10.0.2.2
const DEFAULT_URL = Platform.select({
  android: "http://10.0.2.2:8000",
  ios: "http://localhost:8000",
  default: "http://localhost:8000",
});

export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? DEFAULT_URL;

// ── Types ─────────────────────────────────────────────────────────────────────

export interface WordData {
  surah: number;
  ayah: number;
  position: number;
  text_uthmani: string;
  transliteration: string;
  translation: string;
  char_type: string;
}

export interface MatchResult {
  surah: number;
  ayah: number;
  verse_key: string;
  confidence: number;
  matched_hashes: number;
  query_hashes: number;
  time_offset: number;
  surah_name_english: string;
  surah_name_arabic: string;
  surah_name_meaning: string;
  text_uthmani: string;
  text_transliteration: string;
  translation_en: string;
  juz: number;
  words: WordData[];
}

export interface IdentifyResponse {
  matched: boolean;
  result?: MatchResult;
  message?: string;
}

export interface VerseContext {
  context: Array<{
    surah: number;
    ayah: number;
    verse_key: string;
    text_uthmani: string;
    text_transliteration: string;
    translation_en: string;
    words: WordData[];
    is_match: boolean;
  }>;
}

// ── API calls ─────────────────────────────────────────────────────────────────

async function post<T>(path: string, body: unknown): Promise<T> {
  const resp = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!resp.ok) {
    const err = await resp.text();
    throw new Error(`API error ${resp.status}: ${err}`);
  }
  return resp.json();
}

async function get<T>(path: string): Promise<T> {
  const resp = await fetch(`${API_BASE_URL}${path}`);
  if (!resp.ok) throw new Error(`API error ${resp.status}`);
  return resp.json();
}

/**
 * Send fingerprint hashes to the backend for matching.
 */
export async function identifyRecitation(
  hashes: FingerprintHash[],
  reciterId?: number
): Promise<IdentifyResponse> {
  return post<IdentifyResponse>("/api/v1/identify", {
    hashes,
    reciter_id: reciterId ?? null,
  });
}

/**
 * Fetch a single verse with its words.
 */
export async function fetchVerse(surah: number, ayah: number) {
  return get(`/api/v1/verse/${surah}/${ayah}`);
}

/**
 * Search all verses for specific keywords (Arabic or English).
 */
export async function searchVerses(query: string, limit: number = 20) {
  return get<{ query: string; results: any[] }>(`/api/v1/search?q=${encodeURIComponent(query)}&limit=${limit}`);
}

/**
 * Fetch the daily ayah.
 */
export async function fetchDailyAyah() {
  return get<any>("/api/v1/daily");
}

/**
 * Fetch the matched verse plus surrounding context.
 */
export async function fetchVerseContext(
  surah: number,
  ayah: number,
  before = 1,
  after = 2
): Promise<VerseContext> {
  return get(`/api/v1/verse/${surah}/${ayah}/context?before=${before}&after=${after}`);
}

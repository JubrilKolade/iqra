import { useState, useEffect, useCallback } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { MatchResult } from "@/services/api";

const STORAGE_KEY = "quran_listen_history_v1";
const MAX_HISTORY = 50;

export interface HistoryEntry {
  id: string;
  timestamp: number;
  result: MatchResult;
  isFavorite?: boolean;
}

// Module-level cache so all hook instances share state
let _entries: HistoryEntry[] = [];
let _loaded = false;
const _listeners = new Set<() => void>();

function notify() {
  _listeners.forEach((fn) => fn());
}

async function loadFromStorage() {
  if (_loaded) return;
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw) _entries = JSON.parse(raw);
  } catch {
    _entries = [];
  }
  _loaded = true;
  notify();
}

async function saveToStorage() {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(_entries));
  } catch {}
}

export async function addHistoryEntry(result: MatchResult) {
  // Check if this verse already exists in history within the last 5 minutes
  const recentDuplicate = _entries.find(e => 
    e.result.verse_key === result.verse_key && 
    (Date.now() - e.timestamp) < 5 * 60 * 1000
  );
  if (recentDuplicate) return;

  const entry: HistoryEntry = {
    id: `${Date.now()}_${Math.random().toString(36).slice(2)}`,
    timestamp: Date.now(),
    result,
  };
  _entries = [entry, ..._entries].slice(0, MAX_HISTORY);
  notify();
  await saveToStorage();
}

export async function toggleFavorite(id: string) {
  _entries = _entries.map(e => e.id === id ? { ...e, isFavorite: !e.isFavorite } : e);
  notify();
  await saveToStorage();
}

export async function clearHistory() {
  _entries = [];
  notify();
  await AsyncStorage.removeItem(STORAGE_KEY);
}

export function useHistory() {
  const [entries, setEntries] = useState<HistoryEntry[]>(_entries);

  useEffect(() => {
    loadFromStorage();
    const update = () => setEntries([..._entries]);
    _listeners.add(update);
    return () => { _listeners.delete(update); };
  }, []);

  const add = useCallback((result: MatchResult) => addHistoryEntry(result), []);
  const toggle = useCallback((id: string) => toggleFavorite(id), []);
  const clear = useCallback(() => clearHistory(), []);

  return { entries, add, toggle, clear };
}

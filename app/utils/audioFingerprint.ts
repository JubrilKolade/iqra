/**
 * audioFingerprint.ts
 * ────────────────────
 * Client-side audio fingerprinting — mirrors the Python backend algorithm.
 * 
 * Pipeline:
 *   PCM float32 array
 *     → STFT spectrogram (magnitude)
 *     → Local peak extraction (constellation map)
 *     → Combinatorial hash pairs
 *     → POST to /api/v1/identify
 */

// ── Constants (must match backend ingest_audio.py) ────────────────────────────
const SAMPLE_RATE       = 16000;
const FFT_WINDOW        = 2048;
const FFT_OVERLAP       = 1024;
const HOP_SIZE          = FFT_WINDOW - FFT_OVERLAP; // 1024 samples = 64ms
const FREQ_BINS         = FFT_WINDOW / 2 + 1;       // 1025
const PEAK_NEIGHBORHOOD = 20;  // time/freq radius for local max
const FAN_VALUE         = 15;  // pairs per anchor peak
const MAX_DELTA_T       = 200; // max time frames between pair
const MIN_DELTA_T       = 1;
const FREQ_MIN_HZ       = 100;
const FREQ_MAX_HZ       = 5000;

// ── Pure JS FFT (Cooley-Tukey) ────────────────────────────────────────────────

function fft(re: Float32Array, im: Float32Array): void {
  const n = re.length;
  // Bit-reverse permutation
  let j = 0;
  for (let i = 1; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  // Butterfly stages
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wRe = Math.cos(ang);
    const wIm = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let curRe = 1, curIm = 0;
      for (let k = 0; k < len / 2; k++) {
        const uRe = re[i + k], uIm = im[i + k];
        const vRe = re[i + k + len/2] * curRe - im[i + k + len/2] * curIm;
        const vIm = re[i + k + len/2] * curIm + im[i + k + len/2] * curRe;
        re[i + k]         = uRe + vRe;
        im[i + k]         = uIm + vIm;
        re[i + k + len/2] = uRe - vRe;
        im[i + k + len/2] = uIm - vIm;
        const newRe = curRe * wRe - curIm * wIm;
        curIm = curRe * wIm + curIm * wRe;
        curRe = newRe;
      }
    }
  }
}

function hannWindow(n: number): Float32Array {
  const w = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    w[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (n - 1)));
  }
  return w;
}

// ── Spectrogram ───────────────────────────────────────────────────────────────

type Spectrogram = {
  magDb: number[][];   // [freq_bin][time_frame], log-magnitude in dB
  numFreqs: number;
  numFrames: number;
  freqResolution: number;  // Hz per bin
};

function computeSpectrogram(samples: Float32Array): Spectrogram {
  const hann = hannWindow(FFT_WINDOW);
  const numFrames = Math.floor((samples.length - FFT_WINDOW) / HOP_SIZE) + 1;
  
  // freq bins we care about
  const freqResolution = SAMPLE_RATE / FFT_WINDOW;
  const minBin = Math.floor(FREQ_MIN_HZ / freqResolution);
  const maxBin = Math.ceil(FREQ_MAX_HZ / freqResolution);
  const numFreqs = maxBin - minBin + 1;

  // Initialize output: [freq][time]
  const magDb: number[][] = Array.from({ length: numFreqs }, () => new Array(numFrames).fill(-80));

  const re = new Float32Array(FFT_WINDOW);
  const im = new Float32Array(FFT_WINDOW);

  for (let frame = 0; frame < numFrames; frame++) {
    const start = frame * HOP_SIZE;
    // Fill + window
    re.fill(0); im.fill(0);
    for (let i = 0; i < FFT_WINDOW; i++) {
      re[i] = (samples[start + i] ?? 0) * hann[i];
    }
    fft(re, im);
    // Magnitude in dB for each freq bin
    for (let b = minBin; b <= maxBin; b++) {
      const mag = Math.sqrt(re[b] * re[b] + im[b] * im[b]);
      const db = Math.max(-80, 10 * Math.log10(mag * mag + 1e-10));
      magDb[b - minBin][frame] = db;
    }
  }

  return { magDb, numFreqs, numFrames, freqResolution };
}

// ── Peak extraction ───────────────────────────────────────────────────────────

type Peak = { freqBin: number; timeFrame: number; magnitude: number };

function extractPeaks(spec: Spectrogram): Peak[] {
  const { magDb, numFreqs, numFrames } = spec;
  const peaks: Peak[] = [];

  // Compute mean + std for threshold
  let sum = 0, count = 0;
  for (let f = 0; f < numFreqs; f++) {
    for (let t = 0; t < numFrames; t++) {
      sum += magDb[f][t];
      count++;
    }
  }
  const mean = sum / count;
  let variance = 0;
  for (let f = 0; f < numFreqs; f++) {
    for (let t = 0; t < numFrames; t++) {
      variance += (magDb[f][t] - mean) ** 2;
    }
  }
  const std = Math.sqrt(variance / count);
  const threshold = mean + std;

  // Local maximum filter
  const R = PEAK_NEIGHBORHOOD;
  for (let f = R; f < numFreqs - R; f++) {
    for (let t = R; t < numFrames - R; t++) {
      const val = magDb[f][t];
      if (val < threshold) continue;
      // Check if local max in neighborhood
      let isMax = true;
      outer: for (let df = -R; df <= R; df++) {
        for (let dt = -R; dt <= R; dt++) {
          if (df === 0 && dt === 0) continue;
          if (magDb[f + df][t + dt] >= val) {
            isMax = false;
            break outer;
          }
        }
      }
      if (isMax) {
        peaks.push({ freqBin: f, timeFrame: t, magnitude: val });
      }
    }
  }

  return peaks;
}

// ── Hash generation ───────────────────────────────────────────────────────────

export type FingerprintHash = [number, number]; // [hash, time_offset_seconds]

function generateHashes(peaks: Peak[]): FingerprintHash[] {
  // Sort by time
  const sorted = [...peaks].sort((a, b) => a.timeFrame - b.timeFrame);
  const hashes: FingerprintHash[] = [];

  for (let i = 0; i < sorted.length; i++) {
    const { freqBin: f1, timeFrame: t1 } = sorted[i];
    let paired = 0;

    for (let j = i + 1; j < sorted.length && paired < FAN_VALUE; j++) {
      const { freqBin: f2, timeFrame: t2 } = sorted[j];
      const dt = t2 - t1;
      if (dt < MIN_DELTA_T) continue;
      if (dt > MAX_DELTA_T) break;

      // 32-bit hash: 10 bits f1 | 10 bits f2 | 12 bits dt
      const hash = ((f1 & 0x3FF) * (1 << 22)) + ((f2 & 0x3FF) * (1 << 12)) + (dt & 0xFFF);
      const timeOffsetSec = (t1 * HOP_SIZE) / SAMPLE_RATE;
      hashes.push([hash, timeOffsetSec]);
      paired++;
    }
  }

  return hashes;
}

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * Full pipeline: raw PCM float32 → fingerprint hashes ready to POST.
 * @param samples  Float32Array of 16kHz mono PCM, normalized [-1, 1]
 * @returns        Array of [hash, timeOffset] pairs
 */
export function fingerprintAudio(samples: Float32Array): FingerprintHash[] {
  const spec = computeSpectrogram(samples);
  const peaks = extractPeaks(spec);
  const hashes = generateHashes(peaks);
  return hashes;
}

/**
 * Downsample audio from any sample rate to 16kHz.
 * Simple linear interpolation (good enough for fingerprinting).
 */
export function resampleTo16k(samples: Float32Array, fromRate: number): Float32Array {
  if (fromRate === SAMPLE_RATE) return samples;
  const ratio = fromRate / SAMPLE_RATE;
  const outLen = Math.floor(samples.length / ratio);
  const out = new Float32Array(outLen);
  for (let i = 0; i < outLen; i++) {
    const srcIdx = i * ratio;
    const lo = Math.floor(srcIdx);
    const hi = Math.min(lo + 1, samples.length - 1);
    const frac = srcIdx - lo;
    out[i] = samples[lo] * (1 - frac) + samples[hi] * frac;
  }
  return out;
}

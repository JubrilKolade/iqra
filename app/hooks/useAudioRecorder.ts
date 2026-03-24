import { useState, useRef, useCallback } from "react";
import { useAudioRecorder as useExpoAudioRecorder, RecordingPresets, AudioModule } from "expo-audio";
import * as FileSystem from "expo-file-system";
import { decode } from "base-64";
import { fingerprintAudio, resampleTo16k } from "@/utils/audioFingerprint";
import { identifyRecitation, MatchResult } from "@/services/api";

export type RecordingState = "idle" | "recording" | "processing" | "done" | "error";

export interface UseAudioRecorderReturn {
  state: RecordingState;
  result: MatchResult | null;
  error: string | null;
  startListening: () => Promise<void>;
  cancel: () => void;
  reset: () => void;
  progress: number; // 0–1, recording progress
  metering: number; // Current decibel level (0-1 approx)
}

const RECORD_DURATION_MS = 8000;

export function useAudioRecorder(): UseAudioRecorderReturn {
  const [state, setState] = useState<RecordingState>("idle");
  const [result, setResult] = useState<MatchResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [metering, setMetering] = useState(0);

  const recordingOptions: any = {
    isMeteringEnabled: true,
    extension: ".wav",
    sampleRate: 16000,
    numberOfChannels: 1,
    bitRate: 256000,
    android: {
      outputFormat: 'default',
      audioEncoder: 'default',
    },
    ios: {
      outputFormat: 'lpcm',
      audioQuality: 96, // High
      linearPCMBitDepth: 16,
      linearPCMIsBigEndian: false,
      linearPCMIsFloat: false,
    },
  };

  const recorder = useExpoAudioRecorder(recordingOptions);
  const progressIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const cancelledRef = useRef(false);

  const cancel = useCallback(async () => {
    cancelledRef.current = true;
    if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
    if (recorder.isRecording) {
      await recorder.stop();
    }
    setState("idle");
    setProgress(0);
  }, [recorder]);

  const reset = useCallback(() => {
    cancelledRef.current = false;
    setState("idle");
    setResult(null);
    setError(null);
    setProgress(0);
  }, []);

  /**
   * Parse a WAV file buffer and return Float32 PCM + sample rate.
   * We only handle 16-bit PCM WAV (what expo-audio produces).
   */
  function parseWav(buffer: ArrayBuffer): { samples: Float32Array; sampleRate: number } {
    const view = new DataView(buffer);
    // WAV header parsing
    const sampleRate = view.getUint32(24, true);
    const bitsPerSample = view.getUint16(34, true);
    // Find data chunk
    let dataOffset = 44;
    // Sometimes there are extra chunks before data
    for (let i = 12; i < buffer.byteLength - 8; i += 2) {
      const tag = String.fromCharCode(
        view.getUint8(i), view.getUint8(i+1), view.getUint8(i+2), view.getUint8(i+3)
      );
      if (tag === "data") { dataOffset = i + 8; break; }
    }

    const numSamples = (buffer.byteLength - dataOffset) / (bitsPerSample / 8);
    const samples = new Float32Array(numSamples);

    if (bitsPerSample === 16) {
      for (let i = 0; i < numSamples; i++) {
        const s = view.getInt16(dataOffset + i * 2, true);
        samples[i] = s / 32768.0;
      }
    } else if (bitsPerSample === 32) {
      for (let i = 0; i < numSamples; i++) {
        samples[i] = view.getFloat32(dataOffset + i * 4, true);
      }
    }

    return { samples, sampleRate };
  }

  const startListening = useCallback(async () => {
    cancelledRef.current = false;
    setError(null);
    setResult(null);
    setProgress(0);

    // 1. Request permissions
    const { status } = await AudioModule.requestRecordingPermissionsAsync();
    if (status !== "granted") {
      setError("Microphone permission denied.");
      setState("error");
      return;
    }

    try {
      // 2. Configure audio mode
      await AudioModule.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      // 3. Start recording (16kHz mono WAV)
      await recorder.prepareToRecordAsync();
      recorder.record();
      
      setState("recording");

      // 4. Progress ticker
      const startTime = Date.now();
      progressIntervalRef.current = setInterval(() => {
        const elapsed = Date.now() - startTime;
        setProgress(Math.min(elapsed / RECORD_DURATION_MS, 1));
        
        // Update metering for visualizer
        if (recorder.isRecording) {
          const m = recorder.getStatus().metering;
          if (m !== undefined) {
            // Convert dB (-160 to 0) to a 0-1 range for the visualizer
            // -60dB is typically a good floor for "silence" in mobile mics
            const normalized = Math.max(0, (m + 60) / 60);
            setMetering(normalized);
          }
        }
      }, 100);

      // 5. Auto-stop after 8 seconds
      await new Promise<void>((resolve) => setTimeout(resolve, RECORD_DURATION_MS));

      if (cancelledRef.current) return;

      clearInterval(progressIntervalRef.current!);
      setProgress(1);
      setState("processing");

      await recorder.stop();
      await AudioModule.setAudioModeAsync({ allowsRecordingIOS: false });

      const uri = recorder.uri;
      if (!uri) throw new Error("No recording URI");

      // 6. Read file as base64 → ArrayBuffer
      const base64 = await FileSystem.readAsStringAsync(uri, {
        encoding: FileSystem.EncodingType.Base64,
      });
      // Decode base64 to binary
      const binaryStr = decode(base64);
      const bytes = new Uint8Array(binaryStr.length);
      for (let i = 0; i < binaryStr.length; i++) bytes[i] = binaryStr.charCodeAt(i);

      if (cancelledRef.current) return;

      // 7. Parse WAV → PCM
      const { samples, sampleRate } = parseWav(bytes.buffer);
      
      // 8. Resample to 16kHz if needed
      const pcm16k = resampleTo16k(samples, sampleRate);

      // 9. Fingerprint
      const hashes = fingerprintAudio(pcm16k);

      if (cancelledRef.current) return;

      if (hashes.length < 10) {
        throw new Error("Audio too quiet or too short. Please try again.");
      }

      // 10. Send to backend
      const response = await identifyRecitation(hashes);

      if (cancelledRef.current) return;

      if (response.matched && response.result) {
        setResult(response.result);
        setState("done");
      } else {
        setError(response.message ?? "No match found. Try again.");
        setState("error");
      }
    } catch (e: any) {
      if (!cancelledRef.current) {
        setError(e.message ?? "An unexpected error occurred.");
        setState("error");
      }
    }
  }, [recorder]);

  return { state, result, error, startListening, cancel, reset, progress, metering };
}

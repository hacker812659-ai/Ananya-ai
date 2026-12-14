import type { AmbientTrackId, CompanionTone } from "../types";

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === "suspended") {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

// Soft romantic two-note harp chime when wake word triggers
export function playWakeChime(volumePercent = 75): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const gainLevel = Math.max(0.05, (volumePercent / 100) * 0.22);
  const now = ctx.currentTime;
  const freqs = [523.25, 659.25, 783.99]; // C5 - E5 - G5 warm chord arpeggio

  freqs.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now + idx * 0.08);

    gain.gain.setValueAtTime(0.0001, now + idx * 0.08);
    gain.gain.exponentialRampToValueAtTime(gainLevel, now + idx * 0.08 + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 0.55);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + idx * 0.08);
    osc.stop(now + idx * 0.08 + 0.6);
  });
}

// Gentle melodic alarm chime when a timer or alarm finishes
export function playAlarmChime(volumePercent = 80): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const gainLevel = Math.max(0.08, (volumePercent / 100) * 0.25);
  const now = ctx.currentTime;
  const notes = [587.33, 739.99, 880, 1174.66, 880, 1174.66];

  notes.forEach((freq, idx) => {
    const start = now + idx * 0.16;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainLevel, start + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.45);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.5);
  });
}

// Generative Ambient Romantic Music Engine (Web Audio API)
class AmbientMusicPlayer {
  private masterGain: GainNode | null = null;
  private noiseNode: AudioBufferSourceNode | null = null;
  private intervalId: number | null = null;
  private activeOscillators: OscillatorNode[] = [];
  private playing = false;
  private currentTrack: AmbientTrackId = "midnight_rain";

  public play(track: AmbientTrackId, volumePercent: number): void {
    this.stop();
    const ctx = getAudioContext();
    if (!ctx) return;

    this.currentTrack = track;
    this.playing = true;

    const master = ctx.createGain();
    master.gain.setValueAtTime(Math.max(0.01, (volumePercent / 100) * 0.24), ctx.currentTime);
    master.connect(ctx.destination);
    this.masterGain = master;

    // Gentle warm rain noise for midnight_rain
    if (track === "midnight_rain") {
      const bufferSize = ctx.sampleRate * 3;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = buffer.getChannelData(0);
      let b0 = 0,
        b1 = 0,
        b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        output[i] = (b0 + b1 + b2) * 0.16;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(950, ctx.currentTime);

      const rainGain = ctx.createGain();
      rainGain.gain.setValueAtTime(0.38, ctx.currentTime);

      noise.connect(filter);
      filter.connect(rainGain);
      rainGain.connect(master);
      noise.start();
      this.noiseNode = noise;
    }

    const chordMap: Record<AmbientTrackId, number[][]> = {
      midnight_rain: [
        [220.0, 261.63, 329.63, 392.0], // Am7
        [174.61, 220.0, 261.63, 329.63], // Fmaj7
        [196.0, 246.94, 293.66, 392.0], // G6
        [164.81, 196.0, 246.94, 329.63], // Em7
      ],
      velvet_lofi: [
        [261.63, 329.63, 392.0, 493.88], // Cmaj7
        [220.0, 261.63, 329.63, 440.0], // Am9
        [174.61, 220.0, 261.63, 329.63], // Fmaj7
        [196.0, 246.94, 329.63, 392.0], // Gadd9
      ],
      starlight_chimes: [
        [293.66, 369.99, 440.0, 554.37], // Dmaj7
        [246.94, 293.66, 369.99, 440.0], // Bm7
        [196.0, 246.94, 293.66, 369.99], // Gmaj7
        [220.0, 277.18, 329.63, 440.0], // A
      ],
    };

    const chords = chordMap[track];
    let step = 0;

    const triggerChord = () => {
      if (!this.playing || !this.masterGain) return;
      const now = ctx.currentTime;
      const chord = chords[step % chords.length];
      step += 1;

      chord.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const noteGain = ctx.createGain();
        const filter = ctx.createBiquadFilter();

        osc.type = track === "starlight_chimes" ? "sine" : "triangle";
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);

        filter.type = "lowpass";
        filter.frequency.setValueAtTime(
          track === "velvet_lofi" ? 680 : 1200,
          now
        );

        const duration = 3.8;
        noteGain.gain.setValueAtTime(0.0001, now + idx * 0.08);
        noteGain.gain.linearRampToValueAtTime(0.16, now + idx * 0.08 + 0.65);
        noteGain.gain.exponentialRampToValueAtTime(
          0.0001,
          now + idx * 0.08 + duration
        );

        osc.connect(filter);
        filter.connect(noteGain);
        noteGain.connect(this.masterGain!);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + duration + 0.1);
        this.activeOscillators.push(osc);
      });

      // Keep tracked oscillators trimmed
      if (this.activeOscillators.length > 24) {
        this.activeOscillators = this.activeOscillators.slice(-12);
      }
    };

    triggerChord();
    this.intervalId = window.setInterval(triggerChord, 4000);
  }

  public setVolume(volumePercent: number): void {
    const ctx = getAudioContext();
    if (this.masterGain && ctx) {
      this.masterGain.gain.setTargetAtTime(
        Math.max(0.001, (volumePercent / 100) * 0.24),
        ctx.currentTime,
        0.08
      );
    }
  }

  public stop(): void {
    this.playing = false;
    if (this.intervalId !== null) {
      window.clearInterval(this.intervalId);
      this.intervalId = null;
    }
    if (this.noiseNode) {
      try {
        this.noiseNode.stop();
      } catch {
        // already stopped
      }
      this.noiseNode = null;
    }
    this.activeOscillators.forEach((osc) => {
      try {
        osc.stop();
      } catch {
        // ignore
      }
    });
    this.activeOscillators = [];
    if (this.masterGain) {
      try {
        this.masterGain.disconnect();
      } catch {
        // ignore
      }
      this.masterGain = null;
    }
  }

  public isPlaying(): boolean {
    return this.playing;
  }

  public getTrack(): AmbientTrackId {
    return this.currentTrack;
  }
}

export const ambientPlayer = new AmbientMusicPlayer();

// Voice Output Manager (Server-side Gemini TTS with graceful browser speechSynthesis fallback)
let currentAudioEl: HTMLAudioElement | null = null;
let currentSpeechAbort: AbortController | null = null;

export function stopAanyaSpeech(): void {
  if (currentSpeechAbort) {
    currentSpeechAbort.abort();
    currentSpeechAbort = null;
  }
  if (currentAudioEl) {
    currentAudioEl.pause();
    currentAudioEl.src = "";
    currentAudioEl = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

export function speakQuickBrowserGreeting(
  text: string,
  volumePercent: number,
  onEnd?: () => void
): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    onEnd?.();
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.volume = Math.max(0.1, Math.min(1, volumePercent / 100));
  utterance.rate = 0.96;
  utterance.pitch = 1.12;

  const voices = window.speechSynthesis.getVoices();
  const preferredVoice =
    voices.find((v) => /hi-IN|en-IN/i.test(v.lang) && /female|heera|neerja|priya|aditi|google/i.test(v.name)) ||
    voices.find((v) => /hi-IN|en-IN/i.test(v.lang)) ||
    voices.find((v) => /female|samantha|victoria|zira|google uk english female/i.test(v.name));

  if (preferredVoice) {
    utterance.voice = preferredVoice;
  }
  utterance.onend = () => onEnd?.();
  utterance.onerror = () => onEnd?.();
  window.speechSynthesis.speak(utterance);
}

export async function speakAsAanya(params: {
  text: string;
  tone: CompanionTone;
  volumePercent: number;
  onStart?: () => void;
  onEnd?: () => void;
}): Promise<void> {
  const { text, tone, volumePercent, onStart, onEnd } = params;
  stopAanyaSpeech();

  const abortController = new AbortController();
  currentSpeechAbort = abortController;

  try {
    const res = await fetch("/api/aanya/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, tone }),
      signal: abortController.signal,
    });

    if (!res.ok) {
      throw new Error("TTS endpoint unavailable");
    }

    const data = (await res.json()) as { audioBase64?: string };
    if (!data.audioBase64 || abortController.signal.aborted) {
      throw new Error("No audio data returned");
    }

    const audio = new Audio(`data:audio/wav;base64,${data.audioBase64}`);
    audio.volume = Math.max(0.05, Math.min(1, volumePercent / 100));
    currentAudioEl = audio;

    audio.onplay = () => onStart?.();
    audio.onended = () => {
      currentAudioEl = null;
      onEnd?.();
    };
    audio.onerror = () => {
      currentAudioEl = null;
      speakQuickBrowserGreeting(text, volumePercent, onEnd);
    };

    await audio.play();
  } catch (err) {
    if ((err as Error)?.name === "AbortError") {
      onEnd?.();
      return;
    }
    onStart?.();
    speakQuickBrowserGreeting(text, volumePercent, onEnd);
  }
}
